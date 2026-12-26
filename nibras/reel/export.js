/* export.js — records the timeline in real time into an MP4/WebM file. window.ReelExport */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var goBtn = $("e-go"), cancelBtn = $("e-cancel"), progress = $("e-progress"), label = $("e-label");
  var bar = $("e-bar"), fill = $("e-fill"), result = $("e-result"), again = $("e-again");
  var shareBtn = $("e-share"), status = $("e-status"), quality = $("e-quality"), panel = $("x-export-panel");
  var src = $("reel");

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

  function start() {
    if (job) return;
    status.textContent = "";
    var type = pickType();
    if (type === null || !src.captureStream) {
      status.textContent = "دا براوزر د وېډيو ثبت نه کوي. لطفاً Chrome یا Safari وکاروئ.";
      return;
    }
    var q = (quality.querySelector("input:checked") || {}).value || "720";
    var size = SIZES[q] || SIZES["720"];

    var off = document.createElement("canvas");
    off.width = size[0]; off.height = size[1];
    var octx = off.getContext("2d");
    octx.imageSmoothingQuality = "high";

    var stream = off.captureStream(30);
    var ac = window.ReelAudio && ReelAudio.ctx, dest = null, out = null;
    if (ac && ac.createMediaStreamDestination) {
      try {
        if (ac.state === "suspended") ac.resume();
        dest = ac.createMediaStreamDestination();
        out = ReelAudio.out;
        out.connect(dest);
        dest.stream.getAudioTracks().forEach(function (t) { stream.addTrack(t); });
      } catch (e) { dest = null; }
    }

    var opts = { videoBitsPerSecond: size[2], audioBitsPerSecond: 160000 };
    if (type) opts.mimeType = type;
    var rec;
    try { rec = new MediaRecorder(stream, opts); }
    catch (e) {
      try { rec = new MediaRecorder(stream); } catch (e2) {
        if (out && dest) try { out.disconnect(dest); } catch (e3) {}
        status.textContent = "ثبت پیل نشو. بیا هڅه وکړئ.";
        return;
      }
    }

    var chunks = [];
    job = { rec: rec, stream: stream, out: out, dest: dest, cancelled: false, raf: 0 };
    rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = function () { finish(job, chunks, rec.mimeType || type || "video/webm"); };

    result.hidden = true;
    progress.hidden = false;
    setProgress(0);
    lockEditing(true);
    requestWake();

    if (ReelEditor.setPlaying) ReelEditor.setPlaying(false);
    var total = Reel.duration;
    ReelEditor.time = 0;
    if (window.ReelAudio) ReelAudio.seek(0);
    Reel.draw(0);
    octx.drawImage(src, 0, 0, off.width, off.height);

    rec.start(1000);
    ReelEditor.setPlaying(true);
    var t0 = performance.now(), prev = 0;

    function step(now) {
      if (!job || job.rec !== rec) return;
      var t = ReelEditor.time;
      var elapsed = (now - t0) / 1000;
      var wrapped = t + 0.25 < prev;
      if (wrapped || t >= total - 0.04 || elapsed > total + 1.5) {
        ReelEditor.setPlaying(false);
        if (!wrapped) octx.drawImage(src, 0, 0, off.width, off.height);
        setProgress(1);
        stopRec();
        return;
      }
      octx.drawImage(src, 0, 0, off.width, off.height);
      prev = t;
      setProgress(t / total);
      job.raf = requestAnimationFrame(step);
    }
    job.raf = requestAnimationFrame(step);
  }

  function stopRec() {
    if (!job) return;
    cancelAnimationFrame(job.raf);
    if (job.rec.state !== "inactive") {
      try { job.rec.requestData(); } catch (e) {}
      job.rec.stop();
    } else finish(job, [], "");
  }

  function cleanup(j) {
    if (j.out && j.dest) try { j.out.disconnect(j.dest); } catch (e) {}
    j.stream.getTracks().forEach(function (t) { t.stop(); });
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

    var isMp4 = /mp4/.test(mime);
    var ext = isMp4 ? "mp4" : "webm";
    var baseType = isMp4 ? "video/mp4" : "video/webm";
    var blob = new Blob(chunks, { type: baseType });
    var name = "alnibras-reel-" + stamp() + "." + ext;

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
