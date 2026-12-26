/* editor.js — wires the story list and playback to Reel. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $("reel"), playBtn = $("play"), scrub = $("scrub"), timeEl = $("time");
  var list = $("list"), empty = $("empty");
  var fText = $("f-text"), fMedia = $("f-media"), fLoc = $("f-loc"), addBtn = $("add");

  var stories = [];
  var t = 0, playing = false, last = 0, seq = 0;

  Reel.init(canvas, { logo: $("asset-logo"), map: $("asset-map") });

  function fmt(s) {
    s = Math.max(0, s);
    var m = Math.floor(s / 60), r = Math.floor(s % 60);
    return m + ":" + (r < 10 ? "0" : "") + r;
  }

  function sync() {
    var d = Reel.setStories(stories);
    if (t > d) t = 0;
    scrub.max = d.toFixed(2);
    scrub.value = t;
    timeEl.textContent = fmt(t) + " / " + fmt(d);
    if (window.ReelAudio) {
      var tl = Reel.timeline;
      ReelAudio.setTimeline({
        cuts: tl.slice(1).map(function (it) { return it.start; }),
        pops: tl.filter(function (it) { return it.story && (it.story.loc || "").trim(); })
                .map(function (it) { return it.start + 0.05; }),
        outroStart: Reel.outroOn ? Reel.storyEnd : null,
        total: d
      });
    }
  }

  function setPlaying(p) {
    playing = p;
    Reel.setPlaying(p);
    if (window.ReelAudio) ReelAudio.setPlaying(p, t);
    playBtn.textContent = p ? "❚❚" : "▶";
    playBtn.setAttribute("aria-label", p ? "درول" : "غږول");
    last = performance.now();
  }

  function renderList() {
    list.innerHTML = "";
    empty.hidden = stories.length > 0;
    stories.forEach(function (s, i) {
      var li = document.createElement("li");
      li.className = "x-item";

      var th;
      if (s.kind === "video") {
        th = document.createElement("video");
        th.muted = true; th.playsInline = true; th.preload = "metadata";
        th.src = s.url;
      } else if (s.kind === "image") {
        th = document.createElement("img");
        th.alt = "";
        th.src = s.url;
      } else {
        th = document.createElement("div");
      }
      th.className = "x-thumb";

      var meta = document.createElement("div");
      meta.className = "x-meta";
      var b = document.createElement("b");
      b.textContent = (s.text || "").replace(/\*/g, "") || "—";
      var sp = document.createElement("span");
      sp.textContent = (s.loc ? s.loc + " · " : "") + Reel.durFor(s.text).toFixed(1) + "s";
      meta.appendChild(b); meta.appendChild(sp);

      var btns = document.createElement("div");
      btns.className = "x-btns";
      btns.appendChild(btn("▲", "پورته", i === 0, function () { move(i, -1); }));
      btns.appendChild(btn("▼", "ښکته", i === stories.length - 1, function () { move(i, 1); }));
      btns.appendChild(btn("✕", "لرې کول", false, function () { remove(i); }));

      li.appendChild(th); li.appendChild(meta); li.appendChild(btns);
      list.appendChild(li);
    });
  }

  function btn(label, aria, disabled, fn) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.setAttribute("aria-label", aria);
    b.disabled = disabled;
    b.addEventListener("click", fn);
    return b;
  }

  function move(i, d) {
    var j = i + d;
    if (j < 0 || j >= stories.length) return;
    var tmp = stories[i]; stories[i] = stories[j]; stories[j] = tmp;
    changed();
  }

  function remove(i) {
    var s = stories.splice(i, 1)[0];
    if (s && s.media && s.media.tagName === "VIDEO") s.media.pause();
    if (s && s.url) setTimeout(function () { URL.revokeObjectURL(s.url); }, 1000);
    changed();
  }

  function changed() {
    sync();
    renderList();
    Reel.draw(t);
  }

  addBtn.addEventListener("click", function () {
    var text = fText.value.trim();
    if (!text) { fText.focus(); return; }
    var s = { id: ++seq, text: text, loc: fLoc.value.trim(), media: null, kind: null, url: null };
    var file = fMedia.files && fMedia.files[0];
    if (file) {
      s.url = URL.createObjectURL(file);
      if (/^video\//.test(file.type)) {
        var v = document.createElement("video");
        v.muted = true; v.defaultMuted = true; v.playsInline = true;
        v.setAttribute("playsinline", ""); v.setAttribute("muted", "");
        v.loop = true; v.preload = "auto"; v.crossOrigin = "anonymous";
        v.src = s.url;
        v.load();
        s.media = v; s.kind = "video";
      } else {
        var im = document.createElement("img");
        im.decoding = "async";
        im.src = s.url;
        s.media = im; s.kind = "image";
      }
    }
    stories.push(s);
    fText.value = ""; fLoc.value = ""; fMedia.value = "";
    changed();
  });

  playBtn.addEventListener("click", function () {
    if (!playing && t >= Reel.duration - 0.05) t = 0;
    setPlaying(!playing);
  });

  scrub.addEventListener("input", function () {
    t = parseFloat(scrub.value) || 0;
    timeEl.textContent = fmt(t) + " / " + fmt(Reel.duration);
    if (window.ReelAudio) ReelAudio.seek(t);
  });

  var outroSw = $("o-on");
  if (outroSw) outroSw.addEventListener("change", function () {
    Reel.setOutro(outroSw.checked);
    changed();
  });
  scrub.addEventListener("pointerdown", function () { if (playing) setPlaying(false); });

  function frame(now) {
    if (playing) {
      t += (now - last) / 1000;
      if (t >= Reel.duration) { t = 0; if (window.ReelAudio) ReelAudio.seek(0); }
      scrub.value = t;
      timeEl.textContent = fmt(t) + " / " + fmt(Reel.duration);
    }
    last = now;
    if (window.ReelAudio) ReelAudio.tick(t, playing);
    Reel.draw(t);
    requestAnimationFrame(frame);
  }

  window.ReelEditor = {
    get stories() { return stories; },
    get time() { return t; },
    set time(v) { t = v; },
    setPlaying: setPlaying
  };

  if (document.fonts && document.fonts.load) {
    document.fonts.load('700 64px "Bahij Janna"');
    document.fonts.load('400 24px "Bahij Janna"');
  }
  sync();
  renderList();
  last = performance.now();
  requestAnimationFrame(frame);
})();
