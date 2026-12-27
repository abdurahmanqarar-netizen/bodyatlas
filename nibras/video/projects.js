/* Al-Nibras: remembered settings (localStorage) and saved projects (IndexedDB "nibras-video") */
(function () {
  var S = NB.S, $ = function (id) { return document.getElementById(id); };
  var KEY = "nibras-settings", INTENT = "nibras-open", DAY = 864e5, fa = NB.fa, aud = $("aud");
  var SEGS = ["frameSeg", "qualSeg", "xfadeSeg", "capModeSeg", "capStyleList", "capPosSeg", "capAlignSeg", "animList", "animSpeedSeg", "headPosSeg", "cornerSeg"];
  var CHECKS = ["dateOn", "breakingOn", "footerOn", "logoOn", "mixOrig", "musFade", "outroOn"];
  var quiet = false, timer = null, lastSig = "", lastPid = null;
  var cur = null, created = 0, pinned = false, keyOf = {}, pend = {}, mc = 0;
  var chain = Promise.resolve();
  function noop() {}
  function fire(el, type) { el.dispatchEvent(new Event(type, { bubbles: true })); }

  /* ---------- settings ---------- */
  function readSettings() {
    var o = { seg: {}, chk: {}, capScale: S.capScale, logoScale: S.logoScale, capY: S.capY, capX: S.capX, musVol: +$("musVol").value };
    SEGS.forEach(function (id) { var b = $(id) && $(id).querySelector("button.on"); if (b) o.seg[id] = b.dataset.v; });
    CHECKS.forEach(function (id) { if ($(id)) o.chk[id] = $(id).checked; });
    if (window.NibrasMusic && NibrasMusic.get) o.music = NibrasMusic.get();
    return o;
  }
  function applySettings(o) {
    if (!o || typeof o !== "object") return;
    var was = quiet; quiet = true;
    try {
      SEGS.forEach(function (id) {
        var v = o.seg && o.seg[id], box = $(id);
        if (v == null || !box) return;
        Array.prototype.forEach.call(box.querySelectorAll("button"), function (b) { if (b.dataset.v === v && !b.classList.contains("on")) b.click(); });
      });
      CHECKS.forEach(function (id) {
        var el = $(id), v = o.chk && o.chk[id];
        if (!el || typeof v !== "boolean" || el.checked === v) return;
        el.checked = v; fire(el, "change");
      });
      if (typeof o.capScale === "number") S.capScale = o.capScale;
      if (typeof o.logoScale === "number") S.logoScale = o.logoScale;
      if ("capY" in o) S.capY = o.capY;
      if ("capX" in o) S.capX = o.capX;
      if (typeof o.musVol === "number") { var r = $("musVol"); r.value = o.musVol; fire(r, "input"); }
      if (o.music && window.NibrasMusic && NibrasMusic.set) NibrasMusic.set(o.music);
    } catch (e) { console.warn(e); }
    quiet = was;
    if (NB.app) NB.app.redraw();
  }
  function saveSettings() { try { localStorage.setItem(KEY, JSON.stringify(readSettings())); } catch (e) {} }

  var DEF = readSettings();
  try { applySettings(JSON.parse(localStorage.getItem(KEY) || "null")); } catch (e) {}
  $("resetSettings").onclick = function () {
    applySettings(DEF);
    try { localStorage.removeItem(KEY); } catch (e) {}
    var b = this; b.textContent = "بېرته اصلي ته شو ✓";
    setTimeout(function () { b.textContent = "تنظیمات بېرته اصلي ته"; }, 2000);
  };

  /* ---------- IndexedDB ---------- */
  var dbp = null;
  function db() {
    if (!dbp) dbp = new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error("no indexedDB"));
      var rq = indexedDB.open("nibras-video", 1);
      rq.onupgradeneeded = function () {
        var d = rq.result;
        if (!d.objectStoreNames.contains("projects")) d.createObjectStore("projects", { keyPath: "id" });
        if (!d.objectStoreNames.contains("media")) d.createObjectStore("media");
      };
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function () { rej(rq.error); };
    });
    return dbp;
  }
  function tx(store, mode, fn) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(store, mode), out, r = fn(t.objectStore(store));
        if (r) r.onsuccess = function () { out = r.result; };
        t.oncomplete = function () { res(out); };
        t.onerror = t.onabort = function () { rej(t.error); };
      });
    });
  }
  function range(pid) { return IDBKeyRange.bound(pid + "|", pid + "|\uffff"); }
  function allProjects() { return tx("projects", "readonly", function (s) { return s.getAll(); }); }
  function getProject(id) { return tx("projects", "readonly", function (s) { return s.get(id); }); }
  function putProject(rec) { return tx("projects", "readwrite", function (s) { s.put(rec); }); }
  function getMedia(k) { return tx("media", "readonly", function (s) { return s.get(k); }); }
  function putMedia(k, b) { return tx("media", "readwrite", function (s) { s.put(b, k); }); }
  function delProject(id) {
    return tx("projects", "readwrite", function (s) { s.delete(id); }).then(function () {
      return tx("media", "readwrite", function (s) { s.delete(range(id)); });
    });
  }
  function pruneMedia(pid, keep) {
    return tx("media", "readwrite", function (s) {
      var r = s.getAllKeys(range(pid));
      r.onsuccess = function () { r.result.forEach(function (k) { if (keep.indexOf(k) < 0) s.delete(k); }); };
    });
  }
  /* drop unpinned projects 24 h after their last edit, and media no project owns */
  function cleanup() {
    var now = Date.now();
    return allProjects().then(function (list) {
      var keep = [], gone = [];
      (list || []).forEach(function (p) { (p.pinned || now - p.updated < DAY ? keep : gone).push(p); });
      return Promise.all(gone.map(function (p) { return delProject(p.id); })).then(function () {
        var ids = keep.map(function (p) { return p.id; });
        return tx("media", "readwrite", function (s) {
          var r = s.getAllKeys();
          r.onsuccess = function () { r.result.forEach(function (k) { if (ids.indexOf(String(k).split("|")[0]) < 0) s.delete(k); }); };
        }).then(function () { return keep; });
      });
    });
  }

  /* ---------- saving ---------- */
  function hasContent() {
    return !!((S.text && S.text.trim()) || (S.headline && S.headline.trim()) || (window.Clips && Clips.list.length) || S.hasAudio);
  }
  function musSrc() { return $("mus-custom").getAttribute("src") || ""; }
  function snap() {
    var L = window.Clips ? Clips.list : [];
    return {
      text: S.text, headline: S.headline, place: S.place, date: S.date, capMode: S.capMode,
      starts: S.starts.slice(), scenes: (S.scenes || []).slice(), autoFrame: S.autoFrame,
      zoom: S.zoom, panX: S.panX, panY: S.panY, settings: readSettings(),
      clips: L.map(function (c) {
        var b = c.b;
        return { id: c.id, type: c.type, src: c.src, name: c.name, in: c.in, out: c.out, dur: c.dur, vol: c.vol, muted: c.muted, kb: c.kb, lay: c.lay,
          ha: c.ha ? { x: c.ha.x, y: c.ha.y, z: c.ha.z } : null,
          b: b ? { type: b.type, src: b.src, name: b.name, in: b.in, dur: b.dur, vol: b.vol, muted: b.muted, own: b.own, from: b.from, x: b.x, y: b.y, z: b.z, kb: b.kb } : null };
      }),
      audio: S.hasAudio ? { src: aud.currentSrc || aud.src, name: $("audioName").textContent } : null,
      music: musSrc() ? { src: musSrc(), name: $("musName").textContent } : null
    };
  }
  function items(d) {
    var a = [];
    (d.clips || []).forEach(function (c) { a.push(c); if (c.b) a.push(c.b); });
    if (d.audio) a.push(d.audio);
    if (d.music) a.push(d.music);
    return a;
  }
  /* each media file is written once per project, keyed "projectId|n" */
  function mediaKey(src) {
    if (!src) return Promise.resolve(null);
    if (keyOf[src]) return Promise.resolve(keyOf[src]);
    if (pend[src]) return pend[src];
    var pid = cur;
    pend[src] = fetch(src).then(function (r) { return r.blob(); }).then(function (b) {
      var k = pid + "|" + Date.now().toString(36) + (++mc);
      return putMedia(k, b).then(function () { delete pend[src]; if (pid === cur) keyOf[src] = k; return k; });
    }, function (e) { delete pend[src]; throw e; });
    return pend[src];
  }
  function thumb() {
    try {
      var cv = $("cv"), w = 160, h = Math.round((w * cv.height) / cv.width), c = document.createElement("canvas");
      c.width = w; c.height = h; c.getContext("2d").drawImage(cv, 0, 0, w, h);
      return c.toDataURL("image/jpeg", 0.6);
    } catch (e) { return ""; }
  }
  function title() { return (S.text || S.headline || "").replace(/\*/g, "").trim().split(/\s+/).slice(0, 8).join(" "); }

  function flush() {
    clearTimeout(timer); timer = null;
    if (quiet) return chain;
    saveSettings();
    if (!hasContent()) return chain;
    var d = snap(), sig = JSON.stringify(d);
    if (cur && sig === lastSig && cur === lastPid) return chain;
    if (!cur) { cur = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); created = Date.now(); pinned = false; keyOf = {}; }
    var pid = cur, now = Date.now(), th = thumb(), ttl = title();
    lastSig = sig; lastPid = pid;
    chain = chain.then(function () {
      return Promise.all(items(d).map(function (it) {
        return mediaKey(it.src).then(function (k) { it.m = k; delete it.src; return k; }, function () { it.m = null; delete it.src; return null; });
      }));
    }).then(function (keys) {
      if (pid !== cur) return;
      return putProject({ id: pid, created: created, updated: now, pinned: pinned, title: ttl, thumb: th, data: d })
        .then(function () { return pruneMedia(pid, keys.filter(Boolean)); });
    }).catch(function (e) { console.warn(e); });
    return chain;
  }
  function schedule() { if (quiet) return; clearTimeout(timer); timer = setTimeout(flush, 1000); }

  ["click", "input", "change", "pointerup"].forEach(function (ev) {
    window.addEventListener(ev, function (e) {
      var t = e.target;
      if (t && t.closest && t.closest("#projSheet, #projBtn")) return;
      schedule();
    }, true);
  });
  var rc = NB.app.renderChunks;
  NB.app.renderChunks = function () { rc.apply(this, arguments); schedule(); };
  aud.addEventListener("loadedmetadata", schedule);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") flush(); });
  window.addEventListener("pagehide", function () { flush(); });

  /* ---------- restoring ---------- */
  function setField(id, v) { var el = $(id); el.value = v || ""; fire(el, "input"); }
  function waitAudio() {
    return new Promise(function (res) {
      if (!S.hasAudio || aud.readyState >= 1) return setTimeout(res, 0);
      aud.addEventListener("loadedmetadata", function () { setTimeout(res, 0); }, { once: true });
      setTimeout(res, 4000);
    });
  }
  function restore(rec) {
    var d = rec.data || {}, keys = [], blobs = {}, urls = {};
    items(d).forEach(function (it) { if (it.m && keys.indexOf(it.m) < 0) keys.push(it.m); });
    function url(k) { if (!urls[k]) { urls[k] = URL.createObjectURL(blobs[k]); keyOf[urls[k]] = k; } return urls[k]; }
    return Promise.all(keys.map(function (k) { return getMedia(k).then(function (b) { if (b) blobs[k] = b; }, noop); })).then(function () {
      cur = rec.id; created = rec.created; pinned = !!rec.pinned; keyOf = {};
      applySettings(d.settings);
      if (d.autoFrame) S.autoFrame = d.autoFrame;
      setField("newsText", d.text); setField("headline", d.headline); setField("place", d.place);
      if (d.date) setField("dateTxt", d.date);
      S.scenes = d.scenes || [];
      var clips = (d.clips || []).filter(function (c) { return c.m && blobs[c.m]; }).map(function (c) {
        c.src = url(c.m);
        if (c.b) { if (c.b.m && blobs[c.b.m]) c.b.src = url(c.b.m); else c.b = null; }
        return c;
      });
      if (clips.length && window.Clips && Clips.restore) Clips.restore(clips);
      var a = d.audio;
      if (a && blobs[a.m] && $("audioFile").onchange) {
        var f; try { f = new File([blobs[a.m]], a.name || "audio", { type: blobs[a.m].type }); } catch (e) { f = blobs[a.m]; f.name = a.name || "audio"; }
        $("audioFile").onchange.call({ files: [f] });
        keyOf[aud.src] = a.m;
      }
      var m = d.music;
      if (m && blobs[m.m] && window.NibrasMusic && NibrasMusic.setCustom) {
        keyOf[NibrasMusic.setCustom(blobs[m.m], m.name)] = m.m;
        if (d.settings && d.settings.music) NibrasMusic.set(d.settings.music);
      }
      S.zoom = d.zoom || 1; S.panX = d.panX || 0; S.panY = d.panY || 0; $("zoom").value = S.zoom;
      NB.app.resize();
      if (NB.onAudioUI) NB.onAudioUI();
      return waitAudio();
    }).then(function () {
      var st = d.starts;
      if (st && st.length && st.length === S.chunks.length) {
        S.starts.length = 0;
        st.forEach(function (v) { S.starts.push(v); });
      }
      NB.app.renderChunks(); NB.app.redraw();
    });
  }

  /* ---------- open, new, delete, pin ---------- */
  function setIntent(v) { try { sessionStorage.setItem(INTENT, v); } catch (e) { try { localStorage.setItem(INTENT, v); } catch (e2) {} } }
  function takeIntent() {
    var v = null;
    try { v = sessionStorage.getItem(INTENT); sessionStorage.removeItem(INTENT); } catch (e) {}
    try { v = v || localStorage.getItem(INTENT); localStorage.removeItem(INTENT); } catch (e) {}
    return v;
  }
  function go(intent) {
    var done = false;
    function leave() {
      if (done) return; done = true;
      if (intent === "new") { try { localStorage.removeItem("nibras-video"); } catch (e) {} }
      setIntent(intent);
      location.reload();
    }
    flush().then(leave, leave);
    setTimeout(leave, 5000);
  }
  function ago(ms) {
    var m = Math.floor(ms / 6e4), h = Math.floor(m / 60);
    if (m < 1) return "همدا اوس";
    if (m < 60) return fa(m) + " دقیقې مخکې";
    if (h < 24) return fa(h) + " ساعته مخکې";
    return fa(Math.floor(h / 24)) + " ورځې مخکې";
  }
  function left(ms) {
    if (ms <= 0) return "ژر ړنګېږي";
    var h = Math.floor(ms / 36e5);
    return h >= 1 ? fa(h) + " ساعته پاتې" : fa(Math.max(1, Math.ceil(ms / 6e4))) + " دقیقې پاتې";
  }
  function mk(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }
  function render() {
    return allProjects().then(function (list) {
      list = (list || []).sort(function (a, b) { return b.updated - a.updated; });
      var ul = $("projList"), now = Date.now();
      ul.innerHTML = "";
      $("projEmpty").hidden = list.length > 0;
      list.forEach(function (p) {
        var li = mk("li", p.id === cur ? "on" : ""), im;
        if (p.thumb) { im = document.createElement("img"); im.src = p.thumb; im.alt = ""; } else im = mk("span", "x-noimg");
        var tx = mk("span", "x-pt");
        tx.appendChild(mk("b", "", p.title || "بې متنه پروژه"));
        tx.appendChild(mk("small", "", ago(now - p.updated) + " · " + (p.pinned ? "تل لپاره ساتل کېږي" : left(p.updated + DAY - now)) + (p.id === cur ? " · اوسنۍ" : "")));
        var acts = mk("div", "x-pa");
        var op = mk("button", "btn", p.id === cur ? "پرانیستې ده" : "پرانیزه");
        op.type = "button"; op.disabled = p.id === cur;
        op.onclick = function () { go(p.id); };
        var pin = mk("button", "btn" + (p.pinned ? " x-pin-on" : ""));
        pin.type = "button"; pin.setAttribute("aria-pressed", p.pinned ? "true" : "false");
        var ic = NBI.svg("pin", 16); if (p.pinned) ic.setAttribute("fill", "currentColor");
        pin.appendChild(ic); pin.appendChild(document.createTextNode("تل لپاره وساته"));
        pin.onclick = function () {
          getProject(p.id).then(function (r) {
            if (!r) return;
            r.pinned = !r.pinned;
            if (r.id === cur) pinned = r.pinned;
            return putProject(r);
          }).then(render, noop);
        };
        var del = mk("button", "btn", "ړنګه"), sure = null;
        del.type = "button";
        del.onclick = function () {
          if (!sure) {
            del.textContent = "ډاډه یاست؟ بیا ووهئ"; del.classList.add("x-sure");
            sure = setTimeout(function () { sure = null; del.textContent = "ړنګه"; del.classList.remove("x-sure"); }, 3000);
            return;
          }
          clearTimeout(sure);
          if (p.id === cur) { cur = null; keyOf = {}; lastSig = ""; }
          delProject(p.id).then(render, noop);
        };
        acts.appendChild(op); acts.appendChild(pin); acts.appendChild(del);
        li.appendChild(im); li.appendChild(tx); li.appendChild(acts);
        ul.appendChild(li);
      });
    });
  }

  /* ---------- sheet ---------- */
  var sheet = $("projSheet"), opener = null;
  function openSheet() {
    opener = document.activeElement;
    flush().then(render).catch(noop);
    sheet.hidden = false;
    $("projClose").focus();
  }
  function closeSheet() { sheet.hidden = true; if (opener && opener.focus) opener.focus(); }
  $("projBtn").onclick = openSheet;
  $("projClose").onclick = closeSheet;
  $("projNew").onclick = function () { go("new"); };
  sheet.addEventListener("click", function (e) { if (e.target === sheet) closeSheet(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !sheet.hidden) closeSheet(); });

  /* ---------- start: clean up, then reopen the latest project from the last 24 h ---------- */
  var HO = window.NBHandoff;
  if (!window.indexedDB) { $("projBtn").hidden = true; if (HO) HO.run(); return; }
  if (navigator.storage && navigator.storage.persist) { try { navigator.storage.persist().catch(noop); } catch (e) {} }
  var intent = takeIntent();
  if (HO && HO.pending) intent = "new";
  quiet = true;
  cleanup().then(function (list) {
    if (intent === "new") return;
    var now = Date.now(), rec = null;
    list.forEach(function (p) {
      if (intent && p.id === intent) rec = p;
    });
    if (!rec) list.forEach(function (p) { if (now - p.updated < DAY && (!rec || p.updated > rec.updated)) rec = p; });
    if (rec) return restore(rec);
  }).catch(function (e) { console.warn(e); }).then(function () {
    quiet = false;
    if (hasContent() && cur) { lastSig = JSON.stringify(snap()); lastPid = cur; }
    if (HO) HO.run();
  });
})();
