/* Background music + transition sfx, mixed into the app's WebAudio graph. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var FADE = 1.5, DUCK = 0.35, SFX_VOL = 0.4;
  var TRACKS = Array.prototype.map.call(document.querySelectorAll("audio[data-track]"), function (a) { return a.id.slice(4); });
  var SFX = Array.prototype.map.call(document.querySelectorAll("audio[data-sfx]"), function (a) { return a.id.slice(4); });
  var sel = TRACKS[0] || "none", vol = 0.35, fade = true, sfxSel = "whoosh", lastT = -1;
  var ctx = null, master = null, sfxGain = null, outs = [], routed = {};
  var playing = false, previewing = null, lastChunk = -1, quietUntil = 0;
  var list = $("musList");
  if (!list) return;

  function el(key) { return $("mus-" + key); }
  function cur() { return sel === "none" ? null : el(sel); }
  function fa(n) { return window.NB && NB.fa ? NB.fa(n) : String(n); }
  function S() { return window.NBS || (window.NB && NB.S) || {}; }
  function appNow() { return window.NB && NB.app ? (NB.app.tnow || NB.app.now)() : 0; }
  function appDur() { return window.NB && NB.app ? (NB.app.tdur || NB.app.dur)() : 0; }

  /* ---------- UI ---------- */
  function row(key, name, withPreview) {
    var li = document.createElement("li");
    var lab = document.createElement("label");
    var r = document.createElement("input");
    r.type = "radio"; r.name = "mus"; r.value = key; r.checked = key === sel;
    var sp = document.createElement("span"); sp.textContent = name;
    lab.appendChild(r); lab.appendChild(sp); li.appendChild(lab);
    r.addEventListener("change", function () {
      if (key === "custom" && !el("custom").getAttribute("src")) { $("musFile").click(); return; }
      choose(key);
    });
    if (key === "custom") lab.addEventListener("click", function () {
      if (sel === "custom") $("musFile").click();
    });
    if (withPreview) {
      var b = document.createElement("button");
      b.className = "btn"; b.type = "button"; b.dataset.key = key;
      b.setAttribute("aria-label", "اورېدل: " + name);
      b.textContent = "▶";
      b.onclick = function () { togglePreview(key); };
      li.appendChild(b);
    }
    list.appendChild(li);
  }
  TRACKS.forEach(function (k) { row(k, el(k).dataset.name, true); });
  row("none", "هېڅ", false);
  row("custom", "خپل میوزیک (اپلوډ)", false);

  /* transition sound chips */
  var sfxBox = $("sfxList");
  function sfxChip(key, name) {
    var b = document.createElement("button");
    b.type = "button"; b.dataset.v = key; b.textContent = name;
    if (key === sfxSel) b.className = "on";
    b.onclick = function () {
      sfxSel = key;
      sfxBox.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); });
      if (key !== "none" && !playing) whoosh();
    };
    sfxBox.appendChild(b);
  }
  if (sfxBox) { SFX.forEach(function (k) { sfxChip(k, $("sfx-" + k).dataset.name); }); sfxChip("none", "هېڅ"); }

  function syncRadios() {
    list.querySelectorAll("input[type=radio]").forEach(function (r) { r.checked = r.value === sel; });
  }
  function syncPreviewBtns() {
    list.querySelectorAll("button[data-key]").forEach(function (b) {
      var on = previewing === b.dataset.key;
      b.textContent = on ? "■" : "▶";
      b.classList.toggle("on", on);
    });
  }

  $("musFile").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) { syncRadios(); return; }
    var a = el("custom"), old = a.getAttribute("src");
    if (old && old.indexOf("blob:") === 0) URL.revokeObjectURL(old);
    a.src = URL.createObjectURL(f);
    $("musName").textContent = f.name;
    choose("custom");
    e.target.value = "";
  });
  $("musVol").addEventListener("input", function () {
    vol = this.value / 100;
    $("musVolLbl").textContent = fa(this.value) + "٪";
    update(true);
  });
  $("musFade").addEventListener("change", function () { fade = this.checked; update(true); });

  /* ---------- audio graph ---------- */
  function route(a) {
    if (!ctx || routed[a.id]) return;
    try { ctx.createMediaElementSource(a).connect(a.id.indexOf("sfx-") === 0 ? sfxGain : master); routed[a.id] = true; }
    catch (e) { console.warn(e); }
  }
  function connect(dest) {
    if (!dest || !dest.context) return;
    if (!ctx) {
      ctx = dest.context;
      master = ctx.createGain(); sfxGain = ctx.createGain();
      master.gain.value = 0; sfxGain.gain.value = SFX_VOL;
      master.connect(ctx.destination); sfxGain.connect(ctx.destination);
    }
    if (dest.context !== ctx || outs.indexOf(dest) >= 0 || dest === ctx.destination) return;
    outs.push(dest); master.connect(dest); sfxGain.connect(dest);
  }

  /* ---------- level: volume × ducking × fade ---------- */
  function level() {
    if (previewing) return vol;
    var g = vol * (S().hasAudio ? DUCK : 1);
    if (fade) {
      var t = appNow(), D = appDur();
      var env = Math.min(1, t / FADE, D ? (D - t) / FADE : 1);
      g *= Math.max(0, env);
    }
    var O = window.NibrasOutro, o = O ? O.time() : -1;
    if (o >= 0) g *= Math.max(0, 1 - o / O.duration);
    return g;
  }
  function update(now) {
    var g = level();
    if (master) {
      if (now) master.gain.value = g;
      else master.gain.setTargetAtTime(g, ctx.currentTime, 0.05);
      [cur(), previewing && el(previewing)].forEach(function (a) { if (a) a.volume = 1; });
    } else {
      var a = previewing ? el(previewing) : cur();
      if (a) a.volume = Math.max(0, Math.min(1, g));
    }
  }

  /* ---------- playback ---------- */
  function setTime(a, t) {
    var go = function () { if (a.duration && isFinite(a.duration)) { try { a.currentTime = t % a.duration; } catch (e) {} } };
    if (a.readyState >= 1) go(); else a.addEventListener("loadedmetadata", go, { once: true });
  }
  function startTrack(t) {
    var a = cur();
    if (!a || !a.getAttribute("src")) return;
    route(a);
    a.loop = true;
    if (a.preload === "none") { a.preload = "auto"; a.load(); }
    setTime(a, t);
    update(true);
    var p = a.play(); if (p && p.catch) p.catch(function () {});
  }
  function stopAll(except) {
    TRACKS.concat("custom").forEach(function (k) { var a = el(k); if (a !== except && !a.paused) a.pause(); });
  }
  function stopPreview() {
    if (!previewing) return;
    var a = el(previewing); previewing = null;
    if (a !== cur() || !playing) a.pause();
    syncPreviewBtns(); update(true);
  }
  function togglePreview(key) {
    if (previewing === key) { stopPreview(); return; }
    stopPreview();
    if (playing) return;
    stopAll();
    var a = el(key);
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); route(a); }
    a.loop = true; a.preload = "auto";
    previewing = key; syncPreviewBtns(); update(true);
    try { a.currentTime = 0; } catch (e) {}
    var p = a.play(); if (p && p.catch) p.catch(function () { if (previewing === key) stopPreview(); });
  }
  function choose(key) {
    sel = key; syncRadios();
    stopPreview(); stopAll(cur());
    if (playing) startTrack(appNow());
  }

  function play(t) {
    stopPreview();
    playing = true;
    if (ctx && ctx.state === "suspended") ctx.resume();
    resetChunk(t); quietUntil = performance.now() + 250;
    startTrack(t || 0);
  }
  function pause() {
    if (!playing) return;
    playing = false;
    stopAll();
  }
  function seek(t) {
    var a = cur();
    if (a && a.getAttribute("src") && a.preload !== "none") setTime(a, t || 0);
    resetChunk(t); quietUntil = performance.now() + 250;
    update(true);
  }
  function resetChunk(t) {
    lastChunk = window.NB && NB.chunkAt ? NB.chunkAt(t || 0) : -1;
    lastT = -1;
  }

  /* timeline position inside the clip sequence (loops under a longer voice track) */
  function seqPos(t) {
    var Q = window.NBSeq, D = Q ? Q.duration() : 0;
    if (S().hasAudio && D > 0) return t % D;
    return t;
  }
  function crossedCut(a, b) {
    var cuts = S().scenes || [];
    if (a < 0) return false;
    if (b < a) return true; /* sequence looped: the start is a cut */
    for (var i = 0; i < cuts.length; i++) if (cuts[i] > 0.05 && cuts[i] > a && cuts[i] <= b) return true;
    return false;
  }

  function whoosh() {
    if (sfxSel === "none") return;
    var w = $("sfx-" + sfxSel);
    if (!w) return;
    route(w);
    if (!ctx) w.volume = SFX_VOL;
    if (w.preload === "none") { w.preload = "auto"; w.load(); }
    try { w.currentTime = 0; } catch (e) {}
    var p = w.play(); if (p && p.catch) p.catch(function () {});
  }

  /* per-frame: fades, ducking, transition sfx */
  function tick() {
    if (playing) {
      update(false);
      var O = window.NibrasOutro, inOutro = O && O.time() >= 0, hit = false;
      if (window.NB && NB.chunkAt && !inOutro) {
        var t = appNow(), c = NB.chunkAt(t), p = seqPos(t);
        if (c !== lastChunk) { if (c > lastChunk && c >= 0) hit = true; lastChunk = c; }
        if (crossedCut(lastT, p)) hit = true;
        lastT = p;
      }
      if (hit && sfxSel !== "none" && performance.now() > quietUntil) { whoosh(); quietUntil = performance.now() + 350; }
      var a = cur();
      if (a && a.paused && a.getAttribute("src") && a.readyState >= 2) { var p = a.play(); if (p && p.catch) p.catch(function () {}); }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  /* saved settings and projects (projects.js) */
  function get() { return { track: sel, sfx: sfxSel }; }
  function set(o) {
    if (!o) return;
    if (o.sfx && (o.sfx === "none" || SFX.indexOf(o.sfx) >= 0) && sfxBox) {
      sfxSel = o.sfx;
      sfxBox.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x.dataset.v === o.sfx); });
    }
    var t = o.track;
    if (t && (t === "none" || TRACKS.indexOf(t) >= 0 || (t === "custom" && el("custom").getAttribute("src")))) choose(t);
  }
  function setCustom(blob, name) {
    var a = el("custom"), old = a.getAttribute("src");
    if (old && old.indexOf("blob:") === 0) URL.revokeObjectURL(old);
    a.src = URL.createObjectURL(blob);
    $("musName").textContent = name || "";
    return a.src;
  }
  window.NibrasMusic = { play: play, pause: pause, seek: seek, connect: connect, get: get, set: set, setCustom: setCustom };
})();
