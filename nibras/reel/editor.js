/* editor.js — wires the story list and playback to Reel. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $("reel"), playBtn = $("play"), scrub = $("scrub"), timeEl = $("time");
  var list = $("list"), empty = $("empty");
  var fText = $("f-text"), fMedia = $("f-media"), fLoc = $("f-loc"), addBtn = $("add");

  var stories = [];
  var t = 0, playing = false, last = 0, seq = 0;

  Reel.init(canvas, { logo: $("asset-logo"), icon: $("asset-icon"), map: $("asset-map") });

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
        /* the logo starts moving to its badge 0.35s into each story */
        logos: tl.filter(function (it) { return it.story && (it.story.text || "").replace(/\*/g, "").trim(); })
                 .map(function (it) { return it.start + 0.35; }),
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
    dropStory(stories.splice(i, 1)[0]);
    changed();
  }

  /* tells projects.js that the reel changed, so it can auto-save */
  function notify() {
    try { window.dispatchEvent(new CustomEvent("reel:change")); } catch (e) {}
  }

  function changed() {
    sync();
    renderList();
    Reel.draw(t);
    notify();
  }

  /* build a story from saved data: { text, loc, blob, zoom, ox, oy, dur } */
  function makeStory(d) {
    var s = { id: ++seq, text: d.text || "", loc: d.loc || "", media: null, kind: null, url: null, blob: null,
              zoom: d.zoom || 1, ox: d.ox || 0, oy: d.oy || 0, hs: clampHs(d.hs || 1) };
    if (d.dur) s.dur = d.dur;
    var file = d.blob;
    if (file) {
      s.blob = file;
      s.url = URL.createObjectURL(file);
      if (/^video\//.test(file.type) || d.kind === "video") {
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
    return s;
  }

  function dropStory(s) {
    if (s && s.media && s.media.tagName === "VIDEO") s.media.pause();
    if (s && s.url) setTimeout(function () { URL.revokeObjectURL(s.url); }, 1000);
  }

  function replaceStories(list) {
    if (playing) setPlaying(false);
    stories.forEach(dropStory);
    stories = (list || []).map(makeStory);
    t = 0;
    if (window.ReelAudio) ReelAudio.seek(0);
    changed();
  }

  addBtn.addEventListener("click", function () {
    var text = fText.value.trim();
    if (!text) { fText.focus(); return; }
    var file = fMedia.files && fMedia.files[0];
    stories.push(makeStory({ text: text, loc: fLoc.value.trim(), blob: file || null,
                             hs: (parseInt(hSize.value, 10) || 100) / 100 }));
    fText.value = ""; fLoc.value = ""; fMedia.value = "";
    changed();
  });

  /* ---------- headline size, per story (the one on screen), 70–150% ---------- */
  var hSize = $("h-size"), hOut = $("h-size-out"), hDec = $("h-dec"), hInc = $("h-inc"), hAll = $("h-all");
  function clampHs(v) { return Math.max(0.7, Math.min(1.5, +v || 1)); }
  function setHs(pct) {
    pct = Math.max(70, Math.min(150, Math.round(pct / 5) * 5));
    hSize.value = pct;
    hOut.textContent = pct + "%";
    var s = current();
    if (s) { s.hs = pct / 100; notify(); }
  }
  hSize.addEventListener("input", function () { setHs(parseInt(hSize.value, 10) || 100); });
  hDec.addEventListener("click", function () { setHs((parseInt(hSize.value, 10) || 100) - 10); });
  hInc.addEventListener("click", function () { setHs((parseInt(hSize.value, 10) || 100) + 10); });
  hAll.addEventListener("click", function () {
    if (!stories.length) return;
    var v = clampHs((parseInt(hSize.value, 10) || 100) / 100);
    stories.forEach(function (s) { s.hs = v; });
    notify();
    hAll.textContent = "✓ ټولو ته";
    setTimeout(function () { hAll.textContent = "ټولو ته"; }, 1500);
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

  /* ---------- per-story focus: drag to pan while paused, zoom 100–200% ---------- */
  var stage = canvas.parentNode, zoom = $("fit-zoom"), zoomOut = $("fit-zoom-out"), fitReset = $("fit-reset");
  var drag = null, shown = null;

  function current() {
    if (!stories.length) return null;
    var i = Reel.storyAt(t);
    return i >= 0 ? stories[i] || null : null;
  }
  function showFit() {
    var s = current();
    var has = !!(s && s.media);
    zoom.disabled = !has; fitReset.disabled = !has;
    var v = Math.round((s && s.zoom || 1) * 100);
    if (String(v) !== zoom.value && document.activeElement !== zoom) zoom.value = v;
    zoomOut.textContent = zoom.value + "%";
    stage.classList.toggle("is-pan", has && !playing);
    if (s && document.activeElement !== hSize) {
      var hv = Math.round(clampHs(s.hs) * 100);
      hSize.value = hv; hOut.textContent = hv + "%";
    }
    hAll.disabled = !stories.length;
    shown = s;
  }
  zoom.addEventListener("input", function () {
    var s = current();
    if (!s) return;
    s.zoom = (parseInt(zoom.value, 10) || 100) / 100;
    zoomOut.textContent = zoom.value + "%";
    notify();
  });
  fitReset.addEventListener("click", function () {
    var s = current();
    if (!s) return;
    s.zoom = 1; s.ox = 0; s.oy = 0;
    zoom.value = 100; zoomOut.textContent = "100%";
    notify();
  });
  var fitEdit = $("fit-edit"), editOn = false;
  if (fitEdit) fitEdit.addEventListener("click", function () {
    editOn = !editOn; stage.classList.toggle("is-edit", editOn);
    fitEdit.setAttribute("aria-pressed", editOn ? "true" : "false");
    fitEdit.textContent = editOn ? "کشول: فعال ✓" : "کشول: بند";
  });
  canvas.addEventListener("pointerdown", function (e) {
    if (playing || !editOn) return;
    var r = Reel.panRange(t);
    if (!r) return;
    var rect = canvas.getBoundingClientRect();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, s: r.story, ox: r.story.ox || 0, oy: r.story.oy || 0,
             ex: r.ex, ey: r.ey, k: Reel.W / rect.width };
    stage.classList.add("is-drag");
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    e.preventDefault();
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = (e.clientX - drag.x) * drag.k, dy = (e.clientY - drag.y) * drag.k;
    if (drag.ex > 0) drag.s.ox = Math.max(-1, Math.min(1, drag.ox + dx / drag.ex));
    if (drag.ey > 0) drag.s.oy = Math.max(-1, Math.min(1, drag.oy + dy / drag.ey));
  });
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    stage.classList.remove("is-drag");
    notify();
  }
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  function frame(now) {
    if (current() !== shown || stage.classList.contains("is-pan") === playing) showFit();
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
    get playing() { return playing; },
    setPlaying: setPlaying,
    replaceStories: replaceStories
  };

  if (document.fonts && document.fonts.load) {
    document.fonts.load('700 64px "Bahij Janna"');
    document.fonts.load('400 24px "Bahij Janna"');
  }
  sync();
  renderList();

  /* ---------- handoff from the news desk: ?from=news + localStorage "nibras-handoff" ---------- */
  var toastEl = $("toast"), toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-on"); }, 3200);
  }
  function selectStory(s) {
    var i = stories.indexOf(s);
    if (i < 0) return;
    if (playing) setPlaying(false);
    var it = Reel.timeline[i];
    t = it ? it.start + Math.min(0.5, it.dur / 2) : 0;
    scrub.value = t;
    timeEl.textContent = fmt(t) + " / " + fmt(Reel.duration);
    if (window.ReelAudio) ReelAudio.seek(t);
    Reel.draw(t);
  }
  function fetchImage(url) {
    return fetch(url, { mode: "cors", credentials: "omit" }).then(function (r) {
      if (!r.ok) throw new Error("http " + r.status);
      return r.blob();
    }).then(function (b) {
      if (!b || !b.size || !/^(image|video)\//.test(b.type)) throw new Error("not media");
      return b;
    }).catch(function () {
      /* fallback: load with crossOrigin anonymous and re-encode through a canvas */
      return new Promise(function (res, rej) {
        var im = new Image();
        im.crossOrigin = "anonymous";
        im.onload = function () {
          try {
            var c = document.createElement("canvas");
            c.width = im.naturalWidth; c.height = im.naturalHeight;
            c.getContext("2d").drawImage(im, 0, 0);
            c.toBlob(function (b) { b ? res(b) : rej(new Error("toBlob")); }, "image/jpeg", 0.92);
          } catch (e) { rej(e); }
        };
        im.onerror = function () { rej(new Error("load")); };
        im.src = url;
      });
    });
  }
  /* ---------- review queue: edit a queued reel and save it back (user 2026-12-29) ---------- */
  function reviewReturn(id) {
    var GH = "https://api.github.com/repos/abdurahmanqarar-netizen/alnibras/contents/";
    var token = ""; try { token = localStorage.getItem("alnibras_gh_token") || ""; } catch (e) {}
    var bar = document.createElement("div");
    bar.setAttribute("style", "position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:9999;display:flex;gap:8px;align-items:center");
    var save = document.createElement("button"), back = document.createElement("button");
    var css = "border:0;border-radius:14px;padding:14px 20px;font:inherit;font-weight:700;font-size:17px;color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.3);cursor:pointer;";
    save.type = back.type = "button";
    save.setAttribute("style", css + "background:#1f9d55");
    back.setAttribute("style", css + "background:#555");
    save.textContent = "⏳ ریل راځي…"; save.disabled = true;
    back.textContent = "شاته";
    bar.appendChild(save); bar.appendChild(back); document.body.appendChild(bar);
    back.onclick = function () { if (window.ReelExport && ReelExport.recording) return; location.href = "../review/"; };
    (function wait() { if (window.__reelReady) { save.disabled = false; save.textContent = "✓ تغیرات ثبت کړئ"; } else setTimeout(wait, 400); })();
    function b64(blob) {
      return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(",")[1]); }; r.onerror = rej; r.readAsDataURL(blob); });
    }
    function api(method, path, body) {
      var h = { "Accept": "application/vnd.github+json", "Authorization": "Bearer " + token };
      if (body) h["Content-Type"] = "application/json";
      return fetch(GH + path + (method === "GET" ? "?ref=main&t=" + Date.now() : ""), { method: method, headers: h, body: body ? JSON.stringify(body) : undefined, cache: "no-store" })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.message || r.status); return j; }); });
    }
    function dec(c) { return decodeURIComponent(escape(atob(c.replace(/\n/g, "")))); }
    function enc(t) { return btoa(unescape(encodeURIComponent(t))); }
    function edited() {
      return stories.map(function (s) {
        var o = s._src || {};
        return { headline: s.text, location: s.loc, imageUrl: o.imageUrl || "", videoUrl: o.videoUrl || "" };
      });
    }
    window.__reelReturnHook = function (blob, ext) {
      save.textContent = "⏳ پورته کېږي…";
      var path = "videos/daily/" + id.replace(/^reel-/, "") + "-e" + Date.now().toString(36) + "." + ext;
      var items = edited();
      b64(blob).then(function (c) {
        return api("PUT", path, { message: "reel: edited " + id, content: c, branch: "main" });
      }).then(function upd(_, tries) {
        tries = tries || 0;
        return api("GET", "data/queue.json").then(function (j) {
          var q = JSON.parse(dec(j.content));
          var it = (q.items || []).find(function (x) { return x.id === id; });
          if (!it) throw new Error("ریل په انتظار لیست کې نشته");
          it.video = path; it.items = items; it.edited = true;
          if (items[0] && items[0].imageUrl) it.image = items[0].imageUrl;
          return api("PUT", "data/queue.json", { message: "review: reel edit " + id, content: enc(JSON.stringify(q, null, 1) + "\n"), branch: "main", sha: j.sha });
        }).catch(function (e) { if (tries < 2 && /sha|conflict|409/i.test(e.message)) return upd(null, tries + 1); throw e; });
      }).then(function () {
        save.textContent = "✓ ثبت شو";
        toast("تغیرات ثبت شول؛ اوس په انتظار لیست کې «خپور کړئ» ووهئ");
        setTimeout(function () { location.href = "../review/"; }, 1500);
      }).catch(function (e) {
        save.disabled = false; save.textContent = "✓ تغیرات ثبت کړئ";
        toast("ثبت نه شو: " + e.message);
      });
    };
    save.onclick = function () {
      if (!token) { toast("لومړی د بیاکتنې پاڼه کې ټوکن ثبت کړئ"); return; }
      if (!stories.length) { toast("ریل کې هېڅ خبر نشته"); return; }
      var r = document.querySelector('#e-quality input[value="720"]');
      if (r && !r.checked) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); }
      save.disabled = true; save.textContent = "⏳ ریل جوړېږي… (پاڼه خلاصه پرېږدئ)";
      if (window.ReelExport) ReelExport.start();
      (function watch() {
        setTimeout(function () {
          if (window.ReelExport && ReelExport.recording) return watch();
          if (save.textContent.indexOf("جوړېږي") >= 0) { save.disabled = false; save.textContent = "✓ تغیرات ثبت کړئ"; }
        }, 5000);
      })();
    };
  }
  (function handoff() {
    var params;
    try { params = new URLSearchParams(location.search); } catch (e) { return; }
    if (params.get("from") !== "news") return;
    var raw = null;
    try { raw = localStorage.getItem("nibras-handoff"); } catch (e) {}
    try { localStorage.removeItem("nibras-handoff"); } catch (e) {}
    params.delete("from");
    try {
      var q = params.toString();
      history.replaceState(history.state, "", location.pathname + (q ? "?" + q : "") + location.hash);
    } catch (e) {}
    if (!raw) return;
    var d;
    try { d = JSON.parse(raw); } catch (e) { return; }
    if (!d || typeof d !== "object") return;
    var ts = +d.ts;
    if (!isFinite(ts) || Math.abs(Date.now() - ts) > 3600000) return;
    if (Array.isArray(d.items) && d.items.length) {
      /* several news items at once (daily digest): one story each, media fetched in order */
      var hs0 = (parseInt(hSize.value, 10) || 100) / 100;
      var made = d.items.map(function (it) {
        var st = makeStory({ text: String(it.headline || "").trim(), loc: String(it.location || "").trim(), blob: null, hs: hs0 });
        st._src = it; stories.push(st); return st;
      });
      changed();
      selectStory(made[0]);
      toast(d.returnTo ? "ریل د ایډیټ لپاره راغی" : "د ورځې خبرونه راغلل");
      if (d.returnTo) reviewReturn(String(d.returnTo));
      var k = 0;
      (function nextMedia() {
        if (k >= made.length) { window.__reelReady = true; changed(); if (stories[0]) selectStory(stories[0]); return; }
        var st = made[k], it = d.items[k]; k++;
        var u = String(it.videoUrl || it.imageUrl || "").trim();
        if (!u) { nextMedia(); return; }
        fetchImage(u).then(function (blob) {
          var i = stories.indexOf(st);
          if (i >= 0) { stories[i] = makeStory({ text: st.text, loc: st.loc, blob: blob, hs: st.hs }); stories[i]._src = it; made[k - 1] = stories[i]; }
          nextMedia();
        }, function () {
          if (it.videoUrl && it.imageUrl) {
            fetchImage(it.imageUrl).then(function (blob) {
              var i = stories.indexOf(st);
              if (i >= 0) { stories[i] = makeStory({ text: st.text, loc: st.loc, blob: blob, hs: st.hs }); stories[i]._src = it; }
              nextMedia();
            }, nextMedia);
          } else nextMedia();
        });
      })();
      return;
    }
    var text = String(d.headline || "").trim() || String(d.short || "").trim();
    var loc = String(d.location || "").trim();
    var url = String(d.imageUrl || "").trim();
    if (!text && !url) return;

    var s = makeStory({ text: text, loc: loc, blob: null, hs: (parseInt(hSize.value, 10) || 100) / 100 });
    stories.push(s);
    changed();
    selectStory(s);
    toast("له خبرونو مېز څخه راغی");

    var msg = $("handoff-msg");
    function failed() { if (msg) msg.textContent = "انځور رانغی، لاسي یې واچوئ"; }
    if (!url) { failed(); return; }
    fetchImage(url).then(function (blob) {
      var i = stories.indexOf(s);
      if (i < 0) return;
      var m = makeStory({ text: s.text, loc: s.loc, blob: blob, zoom: s.zoom, ox: s.ox, oy: s.oy, hs: s.hs, dur: s.dur });
      stories[i] = m;
      changed();
      selectStory(m);
    }, failed);
  })();

  last = performance.now();
  requestAnimationFrame(frame);
})();
