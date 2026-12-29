/* export.js — records the timeline in real time into an MP4/WebM file. window.ReelExport */
(function () {

  /* Android encoders may give chunk.duration = null; mp4-muxer needs a number */
  function nbAddV(mx, c, m, d) { var b = new Uint8Array(c.byteLength); c.copyTo(b); mx.addVideoChunkRaw(b, c.type, Math.max(0, c.timestamp), (c.duration != null && isFinite(c.duration) && c.duration >= 0) ? c.duration : d, m); }
  function nbAddA(mx, c, m, d) { var b = new Uint8Array(c.byteLength); c.copyTo(b); mx.addAudioChunkRaw(b, c.type, Math.max(0, c.timestamp), (c.duration != null && isFinite(c.duration) && c.duration >= 0) ? c.duration : d, m); }
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var goBtn = $("e-go"), cancelBtn = $("e-cancel"), progress = $("e-progress"), label = $("e-label");
  var bar = $("e-bar"), fill = $("e-fill"), result = $("e-result"), again = $("e-again");
  var shareBtn = $("e-share"), status = $("e-status"), quality = $("e-quality"), panel = $("x-export-panel");
  var src = $("reel"), mp4Tag = $("e-mp4");

  var SIZES = { "720": [720, 1280, 6e6], "1080": [1080, 1920, 10e6] };
  var DIGITS = "۰۱۲۳۴۵۶۷۸۹";
  var job = null, lastUrl = null, lastFile = null, wakeLock = null;

  function fa(n) { return String(n).replace(/\d/g, function (d) { return DIGITS[d]; }); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function stamp() {
    var d = new Date();
    return "" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "-" + pad(d.getHours()) + pad(d.getMinutes());
  }

  function pickType() {
    if (!window.MediaRecorder) return null;
    var list = ["video/mp4;codecs=avc1,mp4a", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"];
    for (var i = 0; i < list.length; i++) {
      try { if (MediaRecorder.isTypeSupported(list[i])) return list[i]; } catch (e) {}
    }
    return "";
  }

  /* ---------- WebCodecs + mp4-muxer (primary): a real, non-fragmented MP4 ---------- */
  var FPS = 30, FRAME_US = Math.round(1e6 / FPS), KEY_EVERY = FPS * 2;
  var AVC = ["avc1.640028", "avc1.4D4028", "avc1.42E028"];

  function wcVideo() {
    return !!(window.Mp4Muxer && Mp4Muxer.Muxer && Mp4Muxer.ArrayBufferTarget &&
              window.VideoEncoder && window.VideoFrame && VideoEncoder.isConfigSupported);
  }
  function pickVideoConfig(w, h, bps) {
    if (!wcVideo()) return Promise.resolve(null);
    var i = 0;
    function next() {
      if (i >= AVC.length) return Promise.resolve(null);
      var cfg = { codec: AVC[i++], width: w, height: h, bitrate: bps, framerate: FPS, avc: { format: "avc" } };
      return VideoEncoder.isConfigSupported(cfg).then(function (r) {
        return r && r.supported ? cfg : next();
      }, next);
    }
    return next();
  }
  function pickAudioConfig(sr, ch) {
    if (!window.AudioEncoder || !window.MediaStreamTrackProcessor || !AudioEncoder.isConfigSupported) return Promise.resolve(null);
    var cfg = { codec: "mp4a.40.2", sampleRate: sr, numberOfChannels: ch, bitrate: 128000 };
    return AudioEncoder.isConfigSupported(cfg).then(function (r) {
      return r && r.supported ? cfg : null;
    }, function () { return null; });
  }

  function setProgress(p) {
    var pct = Math.max(0, Math.min(100, Math.round(p * 100)));
    label.textContent = "جوړېږي… " + fa(pct) + "٪";
    fill.style.width = pct + "%";
    bar.setAttribute("aria-valuenow", pct);
  }

  function lockEditing(on) {
    var els = document.querySelectorAll(".x-ctrl, .x-panel");
    Array.prototype.forEach.call(els, function (el) {
      if (el === panel) return;
      if (on) el.setAttribute("inert", ""); else el.removeAttribute("inert");
    });
    quality.disabled = on;
    goBtn.disabled = on;
  }

  function requestWake() {
    if (!job || !navigator.wakeLock || !navigator.wakeLock.request) return;
    navigator.wakeLock.request("screen").then(function (l) { wakeLock = l; }).catch(function () {});
  }
  function releaseWake() {
    if (wakeLock) { wakeLock.release().catch(function () {}); wakeLock = null; }
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible" && job && !wakeLock) requestWake();
  });

  var preparing = false;

  function start() {
    if (job || preparing) return;
    status.textContent = "";
    var q = (quality.querySelector("input:checked") || {}).value || "720";
    var size = SIZES[q] || SIZES["720"];
    /* resume audio inside the tap, before any async checks */
    var ac = window.ReelAudio && ReelAudio.ctx;
    if (ac && ac.state === "suspended") try { ac.resume(); } catch (e) {}
    var hasAudio = !!(ac && ac.createMediaStreamDestination && ReelAudio.out);

    preparing = true;
    goBtn.disabled = true;
    Promise.all([
      pickVideoConfig(size[0], size[1], size[2]),
      hasAudio ? pickAudioConfig(ac.sampleRate, 2) : Promise.resolve(null)
    ]).catch(function () { return [null, null]; }).then(function (r) {
      preparing = false;
      goBtn.disabled = false;
      var vcfg = r[0], acfg = r[1];
      if (vcfg && (acfg || !hasAudio) && startWebCodecs(size, vcfg, acfg)) return;
      startRecorder(size);
    });
  }

  /* offscreen canvas at the export size, plus the mixed audio routed to a stream */
  function prep(size) {
    var off = document.createElement("canvas");
    off.width = size[0]; off.height = size[1];
    var octx = off.getContext("2d");
    octx.imageSmoothingQuality = "high";
    var ac = window.ReelAudio && ReelAudio.ctx, dest = null, out = null;
    if (ac && ac.createMediaStreamDestination) {
      try {
        dest = ac.createMediaStreamDestination();
        dest.channelCount = 2;
        out = ReelAudio.out;
        out.connect(dest);
      } catch (e) { dest = null; out = null; }
    }
    return { off: off, octx: octx, dest: dest, out: out };
  }

  function beginUI() {
    result.hidden = true;
    progress.hidden = false;
    setProgress(0);
    lockEditing(true);
    requestWake();
  }

  /* real-time render: plays the reel once, copying each frame to the export canvas.
     Ends only once reel time reaches the full duration (outro included). */
  function render(j, onFrame, onEnd) {
    var off = j.off, octx = j.octx;
    if (ReelEditor.setPlaying) ReelEditor.setPlaying(false);
    var total = j.total = Reel.duration;
    ReelEditor.time = 0;
    if (window.ReelAudio) ReelAudio.seek(0);
    Reel.draw(0);
    octx.drawImage(src, 0, 0, off.width, off.height);
    onFrame(0);
    ReelEditor.setPlaying(true);
    var t0 = performance.now(), prev = 0;

    function step(now) {
      if (job !== j || j.stopped) return;
      var t = ReelEditor.time;
      var elapsed = (now - t0) / 1000;
      var wrapped = t + 0.25 < prev;
      if (wrapped || t >= total || elapsed > total + 60) {
        ReelEditor.setPlaying(false);
        /* last frame of the reel (the editor may already have wrapped to 0) */
        Reel.draw(Math.max(0, total - 0.001));
        octx.drawImage(src, 0, 0, off.width, off.height);
        ReelEditor.time = 0;
        setProgress(1);
        onEnd(total);
        return;
      }
      octx.drawImage(src, 0, 0, off.width, off.height);
      onFrame(t);
      prev = t;
      setProgress(t / total);
      j.raf = requestAnimationFrame(step);
    }
    j.raf = requestAnimationFrame(step);
  }

  function startWebCodecs(size, vcfg, acfg) {
    var p = prep(size);
    var track = acfg && p.dest ? p.dest.stream.getAudioTracks()[0] : null;
    if (acfg && !track) { teardown(p); return false; }
    var j = { kind: "wc", off: p.off, octx: p.octx, out: p.out, dest: p.dest, stream: p.dest ? p.dest.stream : null,
              cancelled: false, stopped: false, recording: false, raf: 0, lastIdx: -1, lastKey: -1, aBase: null };
    try {
      var opts = {
        target: new Mp4Muxer.ArrayBufferTarget(),
        video: { codec: "avc", width: size[0], height: size[1], frameRate: FPS },
        fastStart: "in-memory",
        firstTimestampBehavior: "offset"
      };
      if (track) opts.audio = { codec: "aac", numberOfChannels: acfg.numberOfChannels, sampleRate: acfg.sampleRate };
      j.muxer = new Mp4Muxer.Muxer(opts);
      j.ve = new VideoEncoder({
        output: function (c, m) { if (!j.dead) nbAddV(j.muxer, c, m, 33333); },
        error: function (e) { fail(j, e); }
      });
      j.ve.configure(vcfg);
      if (track) {
        j.ae = new AudioEncoder({
          output: function (c, m) { if (!j.dead) nbAddA(j.muxer, c, m, 21333); },
          error: function (e) { fail(j, e); }
        });
        j.ae.configure(acfg);
        j.reader = new MediaStreamTrackProcessor({ track: track }).readable.getReader();
      }
    } catch (e) {
      closeCodecs(j);
      teardown(p);
      return false;
    }

    job = j;
    beginUI();
    if (j.reader) pump(j);

    function encodeFrame(t, last) {
      if (j.dead || j.ve.state !== "configured") return;
      var idx = Math.floor(t * FPS + 1e-6);
      if (last) idx = Math.max(idx, j.lastIdx + 1);
      else if (idx <= j.lastIdx || (idx > 0 && j.ve.encodeQueueSize > 6)) return;
      var key = j.lastKey < 0 || idx - j.lastKey >= KEY_EVERY;
      var f = new VideoFrame(j.off, { timestamp: idx * FRAME_US, duration: FRAME_US });
      try { j.ve.encode(f, { keyFrame: key }); if (key) j.lastKey = idx; j.lastIdx = idx; }
      finally { f.close(); }
    }

    render(j, function (t) {
      j.recording = true;
      encodeFrame(t, false);
    }, function (total) {
      encodeFrame(Math.max(0, total - 1 / FPS), true);
      /* let the audio pipeline deliver the tail before closing it */
      setTimeout(function () { endWebCodecs(j); }, 350);
    });
    return true;
  }

  function pump(j) {
    j.reader.read().then(function (r) {
      if (r.done) return;
      var d = r.value;
      try {
        if (j.recording && !j.stopped && !j.dead && j.ae && j.ae.state === "configured") {
          if (j.aBase === null) j.aBase = d.timestamp;
          if (d.timestamp >= j.aBase && (!j.total || d.timestamp - j.aBase <= j.total * 1e6)) j.ae.encode(d);
        }
      } catch (e) {}
      d.close();
      pump(j);
    }, function () {});
  }

  function endWebCodecs(j) {
    if (j.dead || j.done) return;
    j.stopped = true;
    if (j.reader) j.reader.cancel().catch(function () {});
    Promise.all([j.ve.flush(), j.ae ? j.ae.flush() : Promise.resolve()]).then(function () {
      if (j.dead) return;
      j.muxer.finalize();
      var buf = j.muxer.target.buffer;
      closeCodecs(j);
      finish(j, buf && buf.byteLength ? [buf] : [], "video/mp4");
    }).catch(function (e) { fail(j, e); });
  }

  function closeCodecs(j) {
    j.dead = true;
    if (j.reader) try { j.reader.cancel().catch(function () {}); } catch (e) {}
    [j.ve, j.ae].forEach(function (c) { if (c && c.state !== "closed") try { c.close(); } catch (e) {} });
  }

  function fail(j, e) {
    if (j.done) return;
    closeCodecs(j);
    if (j.raf) cancelAnimationFrame(j.raf);
    ReelEditor.setPlaying(false);
    finish(j, [], "");
  }

  function teardown(p) {
    if (p.out && p.dest) try { p.out.disconnect(p.dest); } catch (e) {}
    if (p.dest) p.dest.stream.getTracks().forEach(function (t) { t.stop(); });
  }

  /* ---------- MediaRecorder (fallback) ---------- */
  function startRecorder(size) {
    var type = pickType();
    if (type === null || !src.captureStream) {
      status.textContent = "دا براوزر د وېډيو ثبت نه کوي. لطفاً Chrome یا Safari وکاروئ.";
      return;
    }
    var p = prep(size);
    var stream = p.off.captureStream(FPS);
    if (p.dest) p.dest.stream.getAudioTracks().forEach(function (t) { stream.addTrack(t); });

    var opts = { videoBitsPerSecond: size[2], audioBitsPerSecond: 160000 };
    if (type) opts.mimeType = type;
    var rec;
    try { rec = new MediaRecorder(stream, opts); }
    catch (e) {
      try { rec = new MediaRecorder(stream); } catch (e2) {
        teardown(p);
        status.textContent = "ثبت پیل نشو. بیا هڅه وکړئ.";
        return;
      }
    }

    var chunks = [];
    var j = { kind: "rec", rec: rec, off: p.off, octx: p.octx, stream: stream, out: p.out, dest: p.dest, cancelled: false, raf: 0 };
    job = j;
    rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = function () { finish(j, chunks, rec.mimeType || type || "video/webm"); };
    beginUI();

    render(j, function () {
      /* no timeslice: one complete file, not a fragmented MP4 */
      if (!j.started) { j.started = true; rec.start(); }
    }, function () { stopRec(); });
  }

  function stopRec() {
    var j = job;
    if (!j) return;
    cancelAnimationFrame(j.raf);
    if (j.kind === "wc") {
      j.stopped = true;
      closeCodecs(j);
      finish(j, [], "");
      return;
    }
    if (j.rec.state !== "inactive") {
      try { j.rec.requestData(); } catch (e) {}
      j.rec.stop();
    } else finish(j, [], "");
  }

  function cleanup(j) {
    if (j.out && j.dest) try { j.out.disconnect(j.dest); } catch (e) {}
    if (j.stream) j.stream.getTracks().forEach(function (t) { t.stop(); });
    if (j.dest && j.dest.stream !== j.stream) j.dest.stream.getTracks().forEach(function (t) { t.stop(); });
    if (job !== j) return;
    job = null;
    releaseWake();
    lockEditing(false);
    progress.hidden = true;
  }

  function finish(j, chunks, mime) {
    if (!j || j.done) return;
    j.done = true;
    var cancelled = j.cancelled;
    cleanup(j);
    if (cancelled) { status.textContent = "ثبت لغوه شو."; return; }
    if (!chunks.length) { status.textContent = "وېډيو جوړه نشوه. بیا هڅه وکړئ."; return; }
    if (mp4Tag) mp4Tag.hidden = j.kind !== "wc";

    var isMp4 = /mp4/.test(mime);
    var ext = isMp4 ? "mp4" : "webm";
    var baseType = isMp4 ? "video/mp4" : "video/webm";
    var blob = new Blob(chunks, { type: baseType });
    var name = "alnibras-reel-" + stamp() + "." + ext;

    /* review queue edit: hand the finished video to the «تغیرات ثبت کړئ» flow instead of downloading it */
    if (window.__reelReturnHook) {
      try { window.__reelReturnHook(blob, ext); } catch (e) {}
      ReelEditor.time = 0;
      if (window.ReelAudio) ReelAudio.seek(0);
      return;
    }

    if (lastUrl) URL.revokeObjectURL(lastUrl);
    lastUrl = URL.createObjectURL(blob);
    try { lastFile = new File([blob], name, { type: baseType }); } catch (e) { lastFile = null; }

    var a = document.createElement("a");
    a.href = lastUrl;
    a.download = name;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    again.href = lastUrl;
    again.setAttribute("download", name);
    var canShare = false;
    try { canShare = !!(lastFile && navigator.share && navigator.canShare && navigator.canShare({ files: [lastFile] })); } catch (e) {}
    shareBtn.hidden = !canShare;
    result.hidden = false;
    ReelEditor.time = 0;
    if (window.ReelAudio) ReelAudio.seek(0);
  }

  function cancel() {
    if (!job) return;
    job.cancelled = true;
    ReelEditor.setPlaying(false);
    stopRec();
  }

  goBtn.addEventListener("click", start);
  cancelBtn.addEventListener("click", cancel);
  again.addEventListener("click", function (e) { if (!lastUrl) e.preventDefault(); });
  shareBtn.addEventListener("click", function () {
    if (!lastFile || !navigator.share) return;
    navigator.share({ files: [lastFile], title: "النبراس" }).catch(function () {});
  });
  window.addEventListener("beforeunload", function (e) {
    if (job) { e.preventDefault(); e.returnValue = ""; }
  });

  window.ReelExport = {
    start: start,
    cancel: cancel,
    get recording() { return !!job; },
    mimeType: pickType
  };
})();
