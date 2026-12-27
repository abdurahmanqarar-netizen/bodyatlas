/* Al-Nibras video news maker: UI, playback, audio mix and export */
(function () {
  var S = NB.S, $ = function (id) { return document.getElementById(id); };
  var cv = $("cv"), ctx = cv.getContext("2d"), vid = $("vid"), aud = $("aud");
  var defaultLogo = $("logoImg");
  S.logo = defaultLogo;

  var playing = false, dirty = true, exporting = false, scrubbing = false;
  var vidURL = null, audURL = null, logoURL = null, outURL = null, outFile = null;
  var sel = 0, lastLive = -2;

  function redraw() { dirty = true; }
  /* the clip sequence (clips.js), when loaded and holding clips; else the single <video> */
  function CL() { var c = window.Clips; return c && c.list.length ? c : null; }
  function vidOK() { if (CL()) return S.hasVideo && CL().duration() > 0; return S.hasVideo && isFinite(vid.duration) && vid.duration > 0; }
  function vdur() { return CL() ? CL().duration() : vid.duration; }
  function dur() {
    if (S.hasAudio && isFinite(aud.duration) && aud.duration > 0) return aud.duration;
    return vidOK() ? vdur() : 0;
  }
  function now() { return S.hasAudio ? aud.currentTime : vidOK() ? (CL() ? CL().time() : vid.currentTime) : 0; }
  function seqEnd() {
    if (playing && O && O.enabled() && oT() < 0) return O.start(0);
    playing = false; setPlayIcon(); if (window.NibrasMusic) NibrasMusic.pause();
  }
  function vPlay() { if (CL()) { CL().onEnd = S.hasAudio ? null : seqEnd; return CL().play(); } return vid.play(); }
  function vPause() { if (window.Clips) Clips.pause(); vid.pause(); }
  var O = window.NibrasOutro;
  function oT() { return O ? O.time() : -1; }
  function tdur() { var D = dur(); return D && O && O.enabled() ? D + O.duration : D; }
  function tnow() { var o = oT(); return o >= 0 ? dur() + o : now(); }
  function fmt(t) { t = Math.max(0, t || 0); var m = Math.floor(t / 60), s = Math.floor(t % 60); return m + ":" + (s < 10 ? "0" : "") + s; }
  function fmt1(t) { t = Math.max(0, t || 0); var m = Math.floor(t / 60), s = (t % 60).toFixed(1); return m + ":" + (s < 10 ? "0" : "") + s; }

  /* ---------- canvas size ---------- */
  function resize() {
    var d = NB.dims();
    if (cv.width !== d[0] || cv.height !== d[1]) { cv.width = d[0]; cv.height = d[1]; }
    redraw();
  }

  /* ---------- audio graph ---------- */
  var AC = null, vGain = null, aGain = null, dest = null;
  function ensureAudio() {
    if (!AC) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      try {
        AC = new C();
        dest = AC.createMediaStreamDestination ? AC.createMediaStreamDestination() : null;
        vGain = AC.createGain(); aGain = AC.createGain();
        [vGain, aGain].forEach(function (g) { g.connect(AC.destination); if (dest) g.connect(dest); });
        if (window.Clips) Clips.connect(AC, vGain); else AC.createMediaElementSource(vid).connect(vGain);
        AC.createMediaElementSource(aud).connect(aGain);
      } catch (e) { console.warn(e); }
    }
    if (AC && window.NibrasMusic) NibrasMusic.connect(dest || AC.destination);
    if (AC && O) O.connect(dest || AC.destination);
    if (AC && AC.state === "suspended") AC.resume();
    applyGains();
  }
  function applyGains() {
    var vg = S.hasAudio ? (S.mixOrig ? 0.15 : 0) : 1;
    if (window.Clips) {
      /* clips.js sets each clip's own level; the bus (or base) carries the mix */
      if (vGain) { vGain.gain.value = vg; aGain.gain.value = 1; }
      Clips.setBase(vGain ? 1 : vg);
      vid.loop = false;
      return;
    }
    if (vGain) { vid.muted = false; vid.volume = 1; vGain.gain.value = vg; aGain.gain.value = 1; }
    else { vid.muted = vg === 0; vid.volume = vg || 1; }
    vid.loop = S.hasAudio;
  }

  /* ---------- playback ---------- */
  function setPlayIcon() { NBI.set($("playBtn"), playing ? "pause" : "play", 20); $("playBtn").setAttribute("aria-label", playing ? "درول" : "پلې"); }
  function play() {
    var D = dur();
    if (!D) return Promise.resolve();
    ensureAudio();
    if (tnow() >= tdur() - 0.05) seek(0);
    var ps = [];
    if (oT() >= 0) O.resume();
    else if (S.hasAudio) { ps.push(aud.play()); if (vidOK()) ps.push(vPlay()); }
    else ps.push(vPlay());
    playing = true; setPlayIcon();
    if (window.NibrasMusic) NibrasMusic.play(tnow());
    return Promise.all(ps.map(function (p) { return p && p.catch ? p.catch(function () {}) : p; }));
  }
  function pause() { aud.pause(); vPause(); if (O) O.pause(); playing = false; if (window.NibrasMusic) NibrasMusic.pause(); setPlayIcon(); redraw(); }
  function seek(t) {
    t = Math.max(0, Math.min(t, tdur()));
    var wasO = oT() >= 0;
    if (O && O.enabled() && t > dur()) { aud.pause(); vPause(); O.seek(t - dur(), playing); }
    else {
      if (O) O.stop();
      if (S.hasAudio) aud.currentTime = t;
      if (CL()) CL().seek(t);
      else if (S.hasAudio) { if (vidOK()) vid.currentTime = t % vid.duration; }
      else if (vidOK()) vid.currentTime = t;
      if (wasO && playing) {
        if (S.hasAudio) { var pa = aud.play(); if (pa && pa.catch) pa.catch(function () {}); }
        if (vidOK()) { var pv = vPlay(); if (pv && pv.catch) pv.catch(function () {}); }
      }
    }
    if (window.NibrasMusic) NibrasMusic.seek(t);
    S.scroll = -9;
    redraw();
  }
  function seekAsync(t) {
    return new Promise(function (res) {
      var el = S.hasAudio ? aud : CL() ? CL().elAt(t) : vid, done = false;
      if (el && el.tagName !== "VIDEO" && el.tagName !== "AUDIO") el = null;
      function fin() { if (done) return; done = true; if (el) el.removeEventListener("seeked", fin); setTimeout(res, 120); }
      if (el) el.addEventListener("seeked", fin); else setTimeout(fin, 60);
      setTimeout(fin, 1500);
      seek(t);
    });
  }

  $("playBtn").onclick = function () {
    if (exporting) return;
    if (!dur()) {
      showTab("video");
      var n = $("videoName");
      n.textContent = "لومړی وېډيو یا اوډيو انتخاب کړئ.";
      n.classList.add("warn");
      $("timeLbl").textContent = "—";
      return;
    }
    playing ? pause() : play();
  };
  var scrub = $("scrub");
  scrub.addEventListener("input", function () { scrubbing = true; seek((scrub.value / 1000) * tdur()); });
  scrub.addEventListener("change", function () { scrubbing = false; });

  aud.addEventListener("ended", function () { vPause(); seqEnd(); });
  /* with clips.js the sequence reports its own end (onEnd); clip 1 ending is not the end */
  vid.addEventListener("ended", function () { if (!S.hasAudio && !CL()) seqEnd(); });
  ["seeked", "loadeddata"].forEach(function (ev) { vid.addEventListener(ev, redraw); aud.addEventListener(ev, redraw); });

  /* ---------- tabs and segmented controls ---------- */
  function showTab(name) {
    document.querySelectorAll("nav.tabs button").forEach(function (x) { x.classList.toggle("on", x.dataset.tab === name); });
    document.querySelectorAll(".tab").forEach(function (x) { x.classList.toggle("on", x.id === "tab-" + name); });
    var panel = document.querySelector(".panel"); panel.scrollTop = 0;
    var h = document.querySelector("#tab-" + name + " h2");
    if (h) { h.classList.remove("flash"); void h.offsetWidth; h.classList.add("flash"); }
    if (name === "sync") renderChunks();
  }
  document.querySelectorAll("nav.tabs button").forEach(function (b) {
    b.onclick = function () { showTab(b.dataset.tab); };
  });
  function seg(id, fn) {
    var box = $(id);
    box.querySelectorAll("button").forEach(function (b) {
      b.onclick = function () {
        box.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); });
        fn(b.dataset.v); redraw();
      };
    });
  }
  seg("frameSeg", function (v) { S.frame = v; S.panX = S.panY = 0; resize(); });
  seg("qualSeg", function (v) { S.quality = +v; resize(); });
  seg("capPosSeg", function (v) { S.capPos = v; });
  seg("headPosSeg", function (v) { S.headPos = v; });
  seg("cornerSeg", function (v) { S.corner = v; });

  function toggle(id, key, after) { var el = $(id); el.checked = S[key]; el.onchange = function () { S[key] = el.checked; if (after) after(); redraw(); }; }
  toggle("dateOn", "dateOn");
  toggle("breakingOn", "breaking");
  toggle("footerOn", "footer");
  toggle("logoOn", "logoOn");
  toggle("mixOrig", "mixOrig", applyGains);

  function stepper(minus, plus, key, lo, hi, step) {
    $(minus).onclick = function () { S[key] = Math.max(lo, +(S[key] - step).toFixed(2)); redraw(); };
    $(plus).onclick = function () { S[key] = Math.min(hi, +(S[key] + step).toFixed(2)); redraw(); };
  }
  stepper("capMinus", "capPlus", "capScale", 0.6, 1.8, 0.1);
  stepper("logoMinus", "logoPlus", "logoScale", 0.5, 2, 0.15);

  /* ---------- text fields (kept on this device only) ---------- */
  var store = {};
  try { store = JSON.parse(localStorage.getItem("nibras-video") || "{}"); } catch (e) {}
  function save() { try { localStorage.setItem("nibras-video", JSON.stringify({ text: S.text, headline: S.headline, place: S.place })); } catch (e) {} }

  var ta = $("newsText");
  ta.value = store.text || "";
  NB.setText(ta.value, dur());
  ta.addEventListener("input", function () { NB.setText(ta.value, dur()); sel = Math.min(sel, Math.max(0, S.chunks.length - 1)); renderChunks(); save(); redraw(); });
  [["headline", "headline"], ["place", "place"]].forEach(function (p) {
    var el = $(p[0]); el.value = store[p[1]] || ""; S[p[1]] = el.value;
    el.addEventListener("input", function () { S[p[1]] = el.value; save(); redraw(); });
  });
  S.date = NB.solarToday();
  $("dateTxt").value = S.date;
  $("dateTxt").addEventListener("input", function () { S.date = $("dateTxt").value; redraw(); });

  /* ---------- video ---------- */
  $("videoFile").onchange = function () {
    var f = this.files[0]; if (!f) return;
    pause();
    if (vidURL) URL.revokeObjectURL(vidURL);
    vidURL = URL.createObjectURL(f);
    S.hasVideo = true; S.panX = S.panY = 0; S.zoom = 1; $("zoom").value = 1;
    vid.src = vidURL; vid.load();
    $("videoName").textContent = f.name;
    $("videoName").classList.remove("warn");
  };
  vid.addEventListener("loadedmetadata", function () {
    var r = vid.videoWidth / vid.videoHeight;
    S.autoFrame = r > 1.2 ? "16:9" : r < 0.83 ? "9:16" : "1:1";
    applyGains(); resize();
    if (!S.hasAudio) NB.retime(dur());
    vid.currentTime = 0.01;
  });
  $("zoom").oninput = function () { S.zoom = +this.value; redraw(); };
  $("resetPan").onclick = function () { S.zoom = 1; S.panX = S.panY = 0; $("zoom").value = 1; redraw(); };

  var drag = null;
  cv.addEventListener("pointerdown", function (e) { if (exporting) return; drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); cv.style.cursor = "grabbing"; });
  cv.addEventListener("pointermove", function (e) {
    if (!drag) return;
    var k = cv.width / cv.getBoundingClientRect().width;
    var dx = (e.clientX - drag.x) * k, dy = (e.clientY - drag.y) * k;
    drag = { x: e.clientX, y: e.clientY };
    if (S._ex > 1) S.panX = Math.max(-1, Math.min(1, S.panX + dx / (S._ex / 2)));
    if (S._ey > 1) S.panY = Math.max(-1, Math.min(1, S.panY + dy / (S._ey / 2)));
    redraw();
  });
  ["pointerup", "pointercancel"].forEach(function (ev) { cv.addEventListener(ev, function () { drag = null; cv.style.cursor = "grab"; }); });

  /* ---------- audio ---------- */
  function audioUI() {
    $("audioOpts").hidden = !S.hasAudio;
    $("noAudioHint").hidden = S.hasAudio;
    renderChunks();
    if (NB.onAudioUI) NB.onAudioUI();
  }
  $("audioFile").onchange = function () {
    var f = this.files[0]; if (!f) return;
    pause();
    if (audURL) URL.revokeObjectURL(audURL);
    audURL = URL.createObjectURL(f);
    aud.src = audURL; aud.load();
    S.hasAudio = true; applyGains();
    $("audioName").textContent = f.name;
    audioUI();
  };
  aud.addEventListener("loadedmetadata", function () { if (S.hasAudio) { NB.retime(dur()); sel = 0; renderChunks(); seek(0); } });
  $("removeAudio").onclick = function () {
    pause();
    aud.removeAttribute("src"); aud.load();
    if (audURL) URL.revokeObjectURL(audURL); audURL = null;
    S.hasAudio = false; applyGains();
    $("audioName").textContent = ""; $("audioFile").value = "";
    NB.retime(dur()); seek(0); audioUI();
  };

  /* ---------- caption timing panel ---------- */
  var list = $("chunkList");
  function clampStart(i, t) {
    var lo = i > 0 ? S.starts[i - 1] + 0.1 : 0;
    var hi = i < S.starts.length - 1 ? S.starts[i + 1] - 0.1 : Math.max(0, dur() - 0.1);
    return Math.max(lo, Math.min(hi, t));
  }
  function mkBtn(txt, fn) { var b = document.createElement("button"); b.type = "button"; b.textContent = txt; b.onclick = function (e) { e.stopPropagation(); fn(); }; return b; }
  function renderChunks() {
    var on = (S.hasAudio || S.capMode !== "word") && S.chunks.length > 0;
    $("syncOn").hidden = !on; $("syncOff").hidden = on;
    if (!on || !$("tab-sync").classList.contains("on")) return;
    list.innerHTML = "";
    S.chunks.forEach(function (ch, i) {
      var li = document.createElement("li");
      if (i === sel) li.className = "sel";
      var tl = document.createElement("span"); tl.className = "t"; tl.textContent = fmt1(S.starts[i]);
      var tx = document.createElement("span"); tx.className = "x"; tx.textContent = NB.chunkText(ch);
      li.appendChild(tl); li.appendChild(tx);
      li.appendChild(mkBtn("−0.5", function () { S.starts[i] = clampStart(i, S.starts[i] - 0.5); renderChunks(); redraw(); }));
      li.appendChild(mkBtn("+0.5", function () { S.starts[i] = clampStart(i, S.starts[i] + 0.5); renderChunks(); redraw(); }));
      li.onclick = function () { sel = i; if (!playing) seek(S.starts[i] + 0.01); renderChunks(); };
      list.appendChild(li);
    });
    lastLive = -2;
  }
  $("markBtn").onclick = function () {
    if (!S.chunks.length) return;
    var t = now(), i = sel, n = S.chunks.length;
    if (i > 0) t = Math.max(t, S.starts[i - 1] + 0.05);
    if (i < n - 1 && S.starts[i + 1] <= t + 0.05) NB.retime(dur(), i, t);
    else S.starts[i] = t;
    sel = Math.min(i + 1, n - 1);
    renderChunks(); redraw();
    var s = list.children[sel]; if (s && s.scrollIntoView) s.scrollIntoView({ block: "nearest" });
  };
  $("autoTime").onclick = function () { NB.retime(dur()); renderChunks(); redraw(); };

  /* ---------- logo ---------- */
  $("logoFile").onchange = function () {
    var f = this.files[0]; if (!f) return;
    if (logoURL) URL.revokeObjectURL(logoURL);
    logoURL = URL.createObjectURL(f);
    var im = new Image(); im.onload = function () { S.logo = im; S.logoOn = true; $("logoOn").checked = true; redraw(); };
    im.src = logoURL;
  };
  $("logoReset").onclick = function () { S.logo = defaultLogo; redraw(); };
  defaultLogo.addEventListener("load", redraw);

  /* ---------- export ---------- */
  var rec = null, cancelled = false, parts = [], mime = "";
  function pickMime() {
    var list = ["video/mp4;codecs=avc1,mp4a", 'video/mp4;codecs="avc1.42E01E,mp4a.40.2"', "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
    for (var i = 0; i < list.length; i++) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(list[i])) return list[i];
    return "";
  }
  function fileName(ext) {
    var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; };
    return "alnibras-" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes()) + "." + ext;
  }
  function msg(t) { $("exportMsg").textContent = t; }
  function setBusy(b) {
    exporting = b;
    $("app").classList.toggle("busy", b);
    $("exportBtn").disabled = b;
    $("progWrap").hidden = !b;
  }
  function progress(p) {
    var pc = Math.max(0, Math.min(100, Math.round(p * 100)));
    $("progBar").style.width = pc + "%";
    $("progLbl").textContent = "جوړېږي… " + NB.fa(pc) + "٪";
  }

  /* the export runs while `live`; `enc` is the WebCodecs session (mp4export.js), else `rec` is MediaRecorder */
  var enc = null, live = false, finishing = false, lastT = 0, lastMove = 0, lastResume = 0;

  function deliver(blob, type, note) {
    var ext = type.indexOf("mp4") >= 0 ? "mp4" : "webm";
    var name = fileName(ext);
    outFile = null;
    try { outFile = new File([blob], name, { type: type }); } catch (e) {}
    outURL = URL.createObjectURL(blob);
    var a = $("dlLink"); a.href = outURL; a.download = name;
    var canShare = outFile && navigator.canShare && navigator.canShare({ files: [outFile] });
    $("shareBtn").hidden = !canShare;
    $("outBox").classList.add("on");
    msg("وېډيو چمتو ده (" + (ext === "mp4" ? "MP4 ✓" : "WEBM") + " · " + note + ").");
  }
  function endExport() { live = false; finishing = false; enc = null; pause(); setBusy(false); }

  function startRecorder() {
    if (!window.MediaRecorder || !cv.captureStream) { msg("دا براوزر وېډيو نه شي ثبتولی. Chrome یا نوی Safari وکاروئ."); return false; }
    mime = pickMime();
    var stream = cv.captureStream(30);
    if (dest) dest.stream.getAudioTracks().forEach(function (t) { stream.addTrack(t); });
    var opts = { videoBitsPerSecond: S.quality === 1080 ? 8000000 : 5000000, audioBitsPerSecond: 128000 };
    if (mime) opts.mimeType = mime;
    try { rec = new MediaRecorder(stream, opts); } catch (e) { msg("ثبت پیل نه شو: " + e.message); return false; }
    parts = [];
    rec.ondataavailable = function (e) { if (e.data && e.data.size) parts.push(e.data); };
    rec.onstop = function () {
      stream.getVideoTracks().forEach(function (t) { t.stop(); });
      endExport();
      if (cancelled) { msg("لغوه شو."); return; }
      var type = (rec.mimeType || mime || "video/webm").split(";")[0];
      deliver(new Blob(parts, { type: type }), type, "MediaRecorder");
    };
    return true;
  }

  function begin() {
    setBusy(true); progress(0);
    seekAsync(0).then(function () {
      if (cancelled) { endExport(); return; }
      if (enc) enc.begin(); else rec.start();   /* no timeslice: one whole file, not fragments */
      live = true; lastT = 0; lastMove = lastResume = performance.now();
      play();
    });
  }

  $("exportBtn").onclick = function () {
    var D = dur();
    msg("");
    if (!D) { msg("لومړی وېډيو یا اوډيو انتخاب کړئ."); return; }
    ensureAudio(); pause();
    if (window.NibrasMusic && dest) NibrasMusic.connect(dest);
    $("outBox").classList.remove("on");
    if (outURL) { URL.revokeObjectURL(outURL); outURL = null; }
    cancelled = false; enc = null; rec = null; live = false; finishing = false;
    var M = window.NibrasMP4;
    if (!M || !M.available()) { if (startRecorder()) begin(); return; }
    var track = dest ? dest.stream.getAudioTracks()[0] || null : null;
    var set = track && track.getSettings ? track.getSettings() : {};
    setBusy(true); progress(0);
    M.prepare({
      canvas: cv,
      bitrate: S.quality === 1080 ? 8000000 : 5000000,
      audioTrack: track,
      sampleRate: (AC && AC.sampleRate) || set.sampleRate || 48000,
      channels: (dest && dest.channelCount) || set.channelCount || 2
    }).then(function (s) { return s; }, function () { return null; }).then(function (s) {
      if (cancelled) { if (s) s.cancel(); endExport(); return; }
      if (s) { enc = s; begin(); return; }
      setBusy(false);
      if (startRecorder()) begin();
    });
  };

  function finishExport() {
    if (finishing) return;
    finishing = true; live = false;
    progress(1);
    if (enc) {
      var s = enc, hasAudio = s.audio;
      pause();
      s.finish().then(function (blob) {
        endExport();
        if (cancelled) { msg("لغوه شو."); return; }
        deliver(blob, "video/mp4", "WebCodecs" + (hasAudio ? "" : " · غږ نه لري: دا براوزر غږ نه شي اخیستی"));
      }, function (e) {
        endExport();
        msg("وېډيو جوړه نه شوه: " + (e && e.message ? e.message : e));
      });
    } else if (rec && rec.state !== "inactive") {
      try { rec.requestData(); } catch (e) {}
      rec.stop();
    } else endExport();
  }

  $("cancelBtn").onclick = function () {
    cancelled = true;
    if (enc) { enc.cancel(); endExport(); msg("لغوه شو."); }
    else if (rec && rec.state !== "inactive") { live = false; rec.stop(); }
    else { endExport(); }
  };
  $("shareBtn").onclick = function () {
    if (!outFile) return;
    navigator.share({ files: [outFile], title: "النبراس" }).catch(function () {});
  };

  /* keep playback running during export: pick up where it stopped, never restart from 0 */
  function resumeExport() {
    ensureAudio();
    var D0 = dur();
    if (oT() >= 0) O.resume();
    else if (now() >= D0 - 0.3 || (S.hasAudio && aud.ended)) {
      if (O && O.enabled()) O.start(0); else return finishExport();
    } else {
      if (S.hasAudio) { var pa = aud.play(); if (pa && pa.catch) pa.catch(function () {}); }
      if (!S.hasAudio || vidOK()) { var pv = vPlay(); if (pv && pv.catch) pv.catch(function () {}); }
    }
    playing = true; setPlayIcon();
    if (window.NibrasMusic) NibrasMusic.play(tnow());
  }

  function checkExport() {
    if (!exporting || !live || finishing) return;
    var D = tdur(), t = tnow(), n = performance.now();
    progress(t / D);
    if (enc) enc.frame(t);
    if (t >= D - 0.04) { finishExport(); return; }
    if (t > lastT + 0.001) { lastT = t; lastMove = n; }
    if (!playing && n - lastResume > 500) { lastResume = n; resumeExport(); }
    /* stuck with no progress for 10 s: save what was made rather than hang */
    if (n - lastMove > 10000) finishExport();
  }

  /* ---------- render loop ---------- */
  function loop() {
    if (playing || exporting || dirty) {
      var D = tdur(), t = tnow(), o = oT();
      if (o < 0 && CL()) CL().sync(t);
      if (o >= 0) O.draw(ctx, o, cv.width, cv.height); else NB.draw(ctx, cv.width, cv.height, t, dur(), vid);
      dirty = false;
      if (!scrubbing) scrub.value = D ? Math.round((t / D) * 1000) : 0;
      $("timeLbl").textContent = fmt(t) + " / " + fmt(D);
      if (S.hasAudio || S.capMode !== "word") {
        var live = NB.chunkAt(t);
        if (live !== lastLive) {
          lastLive = live;
          Array.prototype.forEach.call(list.children, function (li, i) { li.classList.toggle("live", i === live); });
        }
      }
      checkExport();
      if (playing && !exporting && o >= O.duration) pause();
      if (S.scrolling) dirty = true;
    }
    requestAnimationFrame(loop);
  }
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load('700 40px "Bahij Janna"'), document.fonts.load('400 40px "Bahij Janna"')]).then(redraw, redraw);
  }
  NB.app = { dur: dur, now: now, tdur: tdur, tnow: tnow, seek: seek, redraw: redraw, renderChunks: renderChunks, resize: resize };
  resize(); audioUI();
  requestAnimationFrame(loop);
})();
