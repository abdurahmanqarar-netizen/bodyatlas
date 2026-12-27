/* audio.js — music, voice-over, SFX and the logo sting on one WebAudio graph. window.ReelAudio
   Graph: music → musicGain(volume) → duck → fade ─┐
          voice → voiceGain ───────────────────────┼→ master (ReelAudio.out) → destination
          sfx   → sfxGain ─────────────────────────┤
          sting → stingGain ───────────────────────┘                                        */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var STING_LEAD = 3.0, DUCK = 0.25, OUTRO = 4.5;

  var ac = null, master, musicGain, duck, fade, voiceGain, sfxGain, stingGain;
  var tracks = { own: null };
  for (var n = 1; n <= 13; n++) { var key = "news-" + (n < 10 ? "0" : "") + n; tracks[key] = $("a-" + key); }
  var trans = {
    whoosh: $("a-tr-whoosh"), swoosh: $("a-tr-swoosh"), sweep: $("a-tr-sweep"),
    glitch: $("a-tr-glitch"), cine: $("a-tr-cine"), pop: $("a-tr-pop")
  };
  var sfx = { hit: $("a-hit") };
  var logoSfx = { tick: $("a-logo-tick"), data: $("a-logo-data"), bleep: $("a-logo-bleep") };
  var logoKey = "tick", logoGain = null, LOGO_GAIN = 0.25;
  function logoEl() { return logoKey === "none" ? null : logoSfx[logoKey]; }
  var sting = $("a-sting");
  var voice = null;

  var current = "news-11", volume = 0.55, sfxOn = true, transKey = "whoosh", voiceVol = 1;
  var ownFile = null, voiceFile = null;
  function notify() { try { window.dispatchEvent(new CustomEvent("reel:change")); } catch (e) {} }
  function transEl() { return transKey === "none" ? null : trans[transKey]; }
  var preview = null, playing = false, prevT = 0;
  var tl = { cuts: [], logos: [], outroStart: null, total: 0 };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function noop() {}

  function ensure() {
    if (ac) { if (ac.state === "suspended") ac.resume().catch(noop); return ac; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain();
    musicGain = ac.createGain(); musicGain.gain.value = volume;
    duck = ac.createGain();
    fade = ac.createGain();
    voiceGain = ac.createGain(); voiceGain.gain.value = voiceVol;
    sfxGain = ac.createGain(); sfxGain.gain.value = 0.9;
    stingGain = ac.createGain();
    logoGain = ac.createGain(); logoGain.gain.value = LOGO_GAIN;
    musicGain.connect(duck); duck.connect(fade); fade.connect(master);
    voiceGain.connect(master); sfxGain.connect(master); stingGain.connect(master); logoGain.connect(master);
    master.connect(ac.destination);
    return ac;
  }

  /* each element is routed into the graph once, on first use */
  function route(el, dest) {
    if (!el || el._routed || !ensure()) return;
    try { ac.createMediaElementSource(el).connect(dest); el._routed = true; } catch (e) {}
  }
  function prime(el) {
    if (!el || el._primed) return;
    el._primed = true;
    el.preload = "auto";
    el.load();
  }
  function play(el) { var p = el.play(); if (p && p.catch) p.catch(noop); }
  function ramp(node, v) { if (node) node.gain.setTargetAtTime(v, ac.currentTime, 0.06); }

  function musicEl() { return current === "none" ? null : tracks[current]; }

  /* keep an element at time `want`, playing or paused */
  function hold(el, on, want, loop) {
    if (!el) return;
    if (!on) { if (!el.paused) el.pause(); return; }
    if (el.readyState < 1) { prime(el); return; }
    var d = el.duration;
    if (loop && isFinite(d) && d > 0) want = want % d;
    else if (isFinite(d) && want >= d) { if (!el.paused) el.pause(); return; }
    if (el.paused) { el.currentTime = want; play(el); return; }
    var diff = Math.abs(el.currentTime - want);
    if (loop && isFinite(d)) diff = Math.min(diff, d - diff);
    if (diff > 0.3) el.currentTime = want;
  }

  function fire(el, dest) {
    if (!el || !sfxOn) return;
    route(el, dest || sfxGain);
    if (el.readyState < 1) { prime(el); return; }
    el.currentTime = 0;
    play(el);
  }

  function crossed(e, a, b) { return a < e && e <= b; }

  /* called every animation frame by editor.js */
  function tick(t, isPlaying) {
    playing = isPlaying;
    if (!ac) { prevT = t; return; }
    var m = musicEl();
    var previewing = preview && !preview.paused;

    /* music fade over the outro, voice ducking */
    var f = 1;
    if (tl.outroStart != null && t > tl.outroStart) f = clamp(1 - (t - tl.outroStart) / OUTRO, 0, 1);
    var vOn = playing && voice && voice.readyState >= 1 && isFinite(voice.duration) && t < voice.duration;
    ramp(fade, previewing ? 1 : f);
    ramp(duck, vOn && !previewing ? DUCK : 1);

    if (!(previewing && preview === m)) {
      if (m) route(m, musicGain);
      hold(m, playing, t, true);
    }
    for (var k in tracks) if (tracks[k] && tracks[k] !== m && tracks[k] !== preview && !tracks[k].paused) tracks[k].pause();

    if (voice) { route(voice, voiceGain); hold(voice, playing, t, false); }

    if (tl.outroStart != null) {
      var st = t - (tl.outroStart - STING_LEAD);
      route(sting, stingGain);
      hold(sting, playing && st >= 0 && t < tl.total, st, false);
    } else if (!sting.paused) sting.pause();

    if (playing) {
      var a = prevT, b = t;
      if (b - a >= 0 && b - a < 0.5) {
        if (crossed(0, a, b)) fire(sfx.hit);
        tl.cuts.forEach(function (c) { if (crossed(c, a, b)) fire(transEl()); });
        tl.logos.forEach(function (p) { if (crossed(p, a, b)) fire(logoEl(), logoGain); });
      }
    }
    prevT = t;
  }

  function setPlaying(p, t) {
    if (p) {
      ensure();
      stopPreview();
      var m = musicEl(); if (m) { route(m, musicGain); prime(m); }
      if (sfxOn) {
        for (var k in sfx) { route(sfx[k], sfxGain); prime(sfx[k]); }
        var te = transEl(); if (te) { route(te, sfxGain); prime(te); }
        var le = logoEl(); if (le) { route(le, logoGain); prime(le); }
      }
      if (tl.outroStart != null) { route(sting, stingGain); prime(sting); }
      prevT = (t || 0) - 0.001;
    }
    playing = p;
  }

  function seek(t) { prevT = t - 0.001; }

  function setTimeline(o) {
    tl.cuts = o.cuts || [];
    tl.logos = o.logos || [];
    tl.outroStart = o.outroStart == null ? null : o.outroStart;
    tl.total = o.total || 0;
  }

  /* ---------- panel ---------- */
  var list = $("m-list"), vol = $("m-vol"), volOut = $("m-vol-out");

  function stopPreview() {
    if (preview) { preview.pause(); preview = null; }
    Array.prototype.forEach.call(list.querySelectorAll(".x-prev"), function (b) {
      b.textContent = "▶"; b.setAttribute("aria-label", "اورېدل"); b.setAttribute("aria-pressed", "false");
    });
  }

  function togglePreview(btn) {
    var key = btn.getAttribute("data-track"), el = tracks[key];
    if (!el) return;
    var was = preview === el && !el.paused;
    stopPreview();
    if (was) return;
    if (playing && window.ReelEditor) ReelEditor.setPlaying(false);
    ensure(); route(el, musicGain); prime(el);
    el.currentTime = 0; play(el);
    preview = el;
    btn.textContent = "■"; btn.setAttribute("aria-label", "درول"); btn.setAttribute("aria-pressed", "true");
    el.onended = stopPreview;
  }

  function select(key) {
    current = key;
    var r = list.querySelector('input[value="' + key + '"]');
    if (r) r.checked = true;
    var m = musicEl();
    if (m && ac) { route(m, musicGain); prime(m); }
  }

  list.addEventListener("change", function (e) {
    if (e.target.name === "music") select(e.target.value);
  });
  list.addEventListener("click", function (e) {
    var b = e.target.closest(".x-prev");
    if (b) togglePreview(b);
  });

  vol.addEventListener("input", function () {
    volume = (parseInt(vol.value, 10) || 0) / 100;
    volOut.textContent = vol.value + "%";
    if (ac) musicGain.gain.setTargetAtTime(volume, ac.currentTime, 0.03);
  });

  var vVol = $("v-vol"), vVolOut = $("v-vol-out");
  if (vVol) vVol.addEventListener("input", function () {
    voiceVol = (parseInt(vVol.value, 10) || 0) / 100;
    vVolOut.textContent = vVol.value + "%";
    if (ac) voiceGain.gain.setTargetAtTime(voiceVol, ac.currentTime, 0.03);
  });

  function clearOwn() {
    if (tracks.own) { tracks.own.pause(); URL.revokeObjectURL(tracks.own.src); }
    tracks.own = null; ownFile = null;
    $("m-own-row").hidden = true;
    if (current === "own") select("news-11");
  }
  function setOwn(file, name) {
    if (tracks.own) { tracks.own.pause(); URL.revokeObjectURL(tracks.own.src); }
    var el = document.createElement("audio");
    el.preload = "auto"; el.loop = true;
    el.src = URL.createObjectURL(file);
    tracks.own = el; ownFile = { blob: file, name: name || file.name || "" };
    $("m-own-row").hidden = false;
    $("m-own-name").textContent = "خپل: " + ownFile.name;
    select("own");
  }
  $("m-upload").addEventListener("change", function () {
    var file = this.files && this.files[0];
    if (!file) return;
    setOwn(file, file.name);
  });

  function setVoice(file, name) {
    clearVoice();
    voice = document.createElement("audio");
    voice.preload = "auto";
    voice.src = URL.createObjectURL(file);
    voiceFile = { blob: file, name: name || file.name || "" };
    $("m-voice-name").textContent = voiceFile.name;
    $("m-voice-row").hidden = false;
  }
  $("m-voice").addEventListener("change", function () {
    var file = this.files && this.files[0];
    if (!file) return;
    setVoice(file, file.name);
  });
  $("m-voice-clear").addEventListener("click", function () {
    clearVoice();
    $("m-voice").value = "";
    notify();
  });
  function clearVoice() {
    if (!voice) return;
    voice.pause();
    URL.revokeObjectURL(voice.src);
    voice = null; voiceFile = null;
    $("m-voice-row").hidden = true;
  }

  $("m-sfx").addEventListener("change", function () { sfxOn = this.checked; });

  /* transition sound */
  var tList = $("t-list");
  tList.addEventListener("change", function (e) {
    if (e.target.name !== "trans") return;
    transKey = e.target.value;
    var te = transEl();
    if (te && ac) { route(te, sfxGain); prime(te); }
  });
  tList.addEventListener("click", function (e) {
    var b = e.target.closest(".x-prev");
    if (!b) return;
    var el = trans[b.getAttribute("data-sfx")];
    if (!el || !ensure()) return;
    stopPreview();
    route(el, sfxGain);
    if (el.readyState < 1) { el._primed = true; el.preload = "auto"; el.load(); }
    el.currentTime = 0; play(el);
  });

  /* logo entrance sound */
  var lList = $("l-list");
  if (lList) {
    lList.addEventListener("change", function (e) {
      if (e.target.name !== "logosfx") return;
      logoKey = e.target.value;
      var le = logoEl();
      if (le && ac) { route(le, logoGain); prime(le); }
    });
    lList.addEventListener("click", function (e) {
      var b = e.target.closest(".x-prev");
      if (!b) return;
      var el = logoSfx[b.getAttribute("data-sfx")];
      if (!el || !ensure()) return;
      stopPreview();
      route(el, logoGain);
      if (el.readyState < 1) { el._primed = true; el.preload = "auto"; el.load(); }
      el.currentTime = 0; play(el);
    });
  }

  Object.keys(tracks).forEach(function (k) { if (tracks[k]) tracks[k].loop = true; });

  window.ReelAudio = {
    tick: tick,
    setPlaying: setPlaying,
    seek: seek,
    setTimeline: setTimeline,
    ensure: ensure,
    get ctx() { return ensure(); },
    get out() { ensure(); return master; },
    get track() { return current; },
    get volume() { return volume; },
    get sfxOn() { return sfxOn; },
    get ownFile() { return ownFile; },
    get voiceFile() { return voiceFile; },
    setOwn: setOwn,
    clearOwn: clearOwn,
    setVoice: setVoice,
    clearVoice: function () { clearVoice(); $("m-voice").value = ""; },
    stopPreview: stopPreview
  };
})();
