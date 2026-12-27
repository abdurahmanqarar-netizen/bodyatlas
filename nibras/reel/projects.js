/* projects.js — remembers settings (localStorage) and auto-saves reels as projects (IndexedDB "nibras-reel"). */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var SETTINGS_KEY = "nibras-reel-settings", PERSIST_KEY = "nibras-reel-persist-asked";
  var DB_NAME = "nibras-reel", STORE = "projects", DAY = 24 * 3600 * 1000;
  var DIGITS = "۰۱۲۳۴۵۶۷۸۹";
  var SVGNS = "http://www.w3.org/2000/svg";

  var applying = false, restoring = false;
  var currentId = null, currentThumb = null;
  var timer = null, saving = Promise.resolve(), lastError = "";
  var dbp = null;

  function fa(n) { return String(n).replace(/\d/g, function (d) { return DIGITS[d]; }); }
  function noop() {}

  /* ---------------- 1. settings ---------------- */
  var RADIOS = { music: "music", trans: "trans", quality: "quality", logosfx: "logosfx" };
  var RANGES = { volume: "m-vol", voiceVolume: "v-vol" };
  var CHECKS = { sfx: "m-sfx", outro: "o-on" };

  function readSettings() {
    var s = {}, k, el;
    for (k in RADIOS) { el = document.querySelector('input[name="' + RADIOS[k] + '"]:checked'); if (el) s[k] = el.value; }
    for (k in RANGES) { el = $(RANGES[k]); if (el) s[k] = parseInt(el.value, 10); }
    for (k in CHECKS) { el = $(CHECKS[k]); if (el) s[k] = !!el.checked; }
    return s;
  }

  function fire(el, type) { el.dispatchEvent(new Event(type, { bubbles: true })); }

  function applySettings(s) {
    if (!s) return;
    var was = applying, k, el;
    applying = true;
    try {
      for (k in RADIOS) {
        if (s[k] == null) continue;
        el = document.querySelector('input[name="' + RADIOS[k] + '"][value="' + String(s[k]).replace(/"/g, "") + '"]');
        if (!el || el.closest("[hidden]")) continue;
        if (!el.checked) { el.checked = true; fire(el, "change"); }
      }
      for (k in RANGES) {
        el = $(RANGES[k]);
        if (!el || typeof s[k] !== "number" || !isFinite(s[k])) continue;
        if (String(s[k]) !== el.value) { el.value = s[k]; fire(el, "input"); }
      }
      for (k in CHECKS) {
        el = $(CHECKS[k]);
        if (!el || typeof s[k] !== "boolean") continue;
        if (el.checked !== s[k]) { el.checked = s[k]; fire(el, "change"); }
      }
    } finally { applying = was; }
  }

  function saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(readSettings())); } catch (e) {}
  }
  function loadSettings() {
    try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null"); } catch (e) { return null; }
  }

  var defaults = readSettings();
  applySettings(loadSettings());

  function isSettingEl(el) {
    if (!el) return false;
    if (el.name && RADIOS[el.name]) return true;
    var id = el.id;
    return id === "m-vol" || id === "v-vol" || id === "m-sfx" || id === "o-on" || id === "m-upload" || id === "m-voice";
  }
  function onControl(e) {
    if (applying || !isSettingEl(e.target)) return;
    saveSettings();
    scheduleSave();
  }
  document.addEventListener("change", onControl);
  document.addEventListener("input", onControl);

  var resetMsg = $("s-reset-msg"), resetTimer = 0;
  $("s-reset").addEventListener("click", function () {
    try { localStorage.removeItem(SETTINGS_KEY); } catch (e) {}
    applySettings(defaults);
    scheduleSave();
    resetMsg.textContent = "تنظیمات بېرته اصلي ته شول.";
    clearTimeout(resetTimer);
    resetTimer = setTimeout(function () { resetMsg.textContent = ""; }, 3000);
  });

  /* ---------------- 2. projects ---------------- */
  var hasIDB = !!window.indexedDB;
  if (!hasIDB) { $("p-open").hidden = true; return; }

  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      var r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = function () {
        if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE, { keyPath: "id" });
      };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
    return dbp;
  }
  function req(r) {
    return new Promise(function (res, rej) {
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function store(mode) { return db().then(function (d) { return d.transaction(STORE, mode).objectStore(STORE); }); }
  function getAll() { return store("readonly").then(function (s) { return req(s.getAll()); }); }
  function getOne(id) { return store("readonly").then(function (s) { return req(s.get(id)); }); }
  function del(id) { return store("readwrite").then(function (s) { return req(s.delete(id)); }); }
  function put(rec) { return store("readwrite").then(function (s) { return req(s.put(rec)); }); }

  function expired(r, now) { return !r.pinned && now - (r.updated || 0) > DAY; }

  function cleanup() {
    var now = Date.now();
    return getAll().then(function (all) {
      return Promise.all(all.filter(function (r) { return expired(r, now); }).map(function (r) { return del(r.id); }))
        .then(function () { return all.filter(function (r) { return !expired(r, now); }); });
    });
  }

  function titleOf(stories) {
    var words = ((stories[0] && stories[0].text) || "").replace(/\*/g, "").trim().split(/\s+/).filter(Boolean);
    if (!words.length) return "بې سرلیکه پروژه";
    return words.slice(0, 6).join(" ") + (words.length > 6 ? "…" : "");
  }

  /* small JPEG of the first story's photo or video frame; null when not ready yet */
  function makeThumb() {
    var s = ReelEditor.stories[0];
    if (!s || !s.media) return "";
    var m = s.media, w, h;
    if (m.tagName === "VIDEO") { if (m.readyState < 2 || !m.videoWidth) return null; w = m.videoWidth; h = m.videoHeight; }
    else { if (!m.complete || !m.naturalWidth) return null; w = m.naturalWidth; h = m.naturalHeight; }
    try {
      var c = document.createElement("canvas");
      c.width = 108; c.height = 192;
      var sc = Math.max(108 / w, 192 / h);
      c.getContext("2d").drawImage(m, (108 - w * sc) / 2, (192 - h * sc) / 2, w * sc, h * sc);
      return c.toDataURL("image/jpeg", 0.72);
    } catch (e) { return null; }
  }

  function snapshot() {
    var own = ReelAudio.ownFile, voice = ReelAudio.voiceFile;
    return {
      stories: ReelEditor.stories.map(function (s) {
        return { text: s.text, loc: s.loc, kind: s.kind, blob: s.blob || null,
                 zoom: s.zoom || 1, ox: s.ox || 0, oy: s.oy || 0, hs: s.hs || 1, dur: s.dur || null };
      }),
      music: own ? { blob: own.blob, name: own.name } : null,
      voice: voice ? { blob: voice.blob, name: voice.name } : null,
      settings: readSettings()
    };
  }

  function doSave() {
    if (restoring) return Promise.resolve();
    var snap = snapshot();
    var empty = !snap.stories.length && !snap.music && !snap.voice;
    if (!currentId && empty) return Promise.resolve();
    if (!currentId) currentId = "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    var th = makeThumb();
    if (th !== null) currentThumb = th;
    var now = Date.now();
    var rec = snap;
    rec.id = currentId;
    rec.updated = now;
    rec.title = titleOf(snap.stories);
    rec.thumb = currentThumb || "";
    return store("readwrite").then(function (s) {
      return req(s.get(rec.id)).then(function (old) {
        rec.created = old ? old.created : now;
        rec.pinned = old ? !!old.pinned : false;
        return req(s.put(rec));
      });
    }).then(function () { lastError = ""; }, function (e) {
      lastError = e && e.name === "QuotaExceededError" ? "پروژه خوندي نشوه: د براوزر ځای بس نه دی." : "پروژه خوندي نشوه.";
    });
  }

  function flush() {
    if (timer) { clearTimeout(timer); timer = null; }
    saving = saving.then(doSave, doSave).catch(noop);
    return saving;
  }
  function scheduleSave() {
    if (restoring || applying) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(flush, 1000);
  }

  window.addEventListener("reel:change", scheduleSave);
  window.addEventListener("pagehide", function () { if (timer) flush(); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden" && timer) flush(); });

  function clearEditor() {
    restoring = true;
    try {
      ReelAudio.clearOwn();
      ReelAudio.clearVoice();
      ReelEditor.replaceStories([]);
    } finally { restoring = false; }
    currentId = null; currentThumb = null;
  }

  function restore(rec) {
    if (timer) { clearTimeout(timer); timer = null; }
    restoring = true;
    try {
      if (ReelAudio.stopPreview) ReelAudio.stopPreview();
      if (rec.music && rec.music.blob) ReelAudio.setOwn(rec.music.blob, rec.music.name); else ReelAudio.clearOwn();
      if (rec.voice && rec.voice.blob) ReelAudio.setVoice(rec.voice.blob, rec.voice.name); else ReelAudio.clearVoice();
      ReelEditor.replaceStories(rec.stories || []);
      applySettings(rec.settings);
    } finally { restoring = false; }
    saveSettings();
    currentId = rec.id;
    currentThumb = rec.thumb || null;
  }

  /* ---------------- sheet ---------------- */
  var sheet = $("p-sheet"), pList = $("p-list"), pEmpty = $("p-empty");

  function ago(ts) {
    var m = Math.floor((Date.now() - ts) / 60000);
    if (m < 1) return "همدا اوس";
    if (m < 60) return fa(m) + (m === 1 ? " دقیقه" : " دقیقې") + " مخکې";
    var h = Math.floor(m / 60);
    if (h < 24) return fa(h) + (h === 1 ? " ساعت" : " ساعته") + " مخکې";
    var d = Math.floor(h / 24);
    return fa(d) + (d === 1 ? " ورځ" : " ورځې") + " مخکې";
  }
  function left(r) {
    if (r.pinned) return "تل لپاره ساتل کېږي";
    var ms = Math.max(0, r.updated + DAY - Date.now());
    var h = Math.floor(ms / 3600000);
    if (h >= 1) return fa(h) + (h === 1 ? " ساعت" : " ساعته") + " پاتې";
    var m = Math.max(1, Math.ceil(ms / 60000));
    return fa(m) + (m === 1 ? " دقیقه" : " دقیقې") + " پاتې";
  }

  function pinIcon() {
    var svg = document.createElementNS(SVGNS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    [["path", "M9 3h6l-1 6 4 4H6l4-4z"], ["path", "M12 13v8"]].forEach(function (p) {
      var el = document.createElementNS(SVGNS, p[0]);
      el.setAttribute("d", p[1]);
      svg.appendChild(el);
    });
    return svg;
  }

  function ghost(text, fn) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "x-ghost";
    b.textContent = text;
    b.addEventListener("click", fn);
    return b;
  }

  function render() {
    return cleanup().then(function (all) {
      all.sort(function (a, b) { return b.updated - a.updated; });
      pList.innerHTML = "";
      pEmpty.hidden = all.length > 0;
      if (lastError) {
        var err = document.createElement("li");
        err.className = "x-status";
        err.textContent = lastError;
        pList.appendChild(err);
      }
      all.forEach(function (r) {
        var cur = r.id === currentId;
        var li = document.createElement("li");
        li.className = "x-project" + (cur ? " is-current" : "");

        var th;
        if (r.thumb) { th = document.createElement("img"); th.alt = ""; th.src = r.thumb; }
        else th = document.createElement("div");
        th.className = "x-thumb";

        var meta = document.createElement("div");
        meta.className = "x-meta";
        var b = document.createElement("b");
        b.textContent = r.title || "بې سرلیکه پروژه";
        if (cur) { var tag = document.createElement("span"); tag.className = "x-tag"; tag.textContent = "اوسنۍ"; b.appendChild(tag); }
        var n = (r.stories || []).length;
        var s1 = document.createElement("span");
        s1.textContent = "خوندي شوې: " + ago(r.updated) + " · " + fa(n) + " خبر";
        var s2 = document.createElement("span");
        s2.textContent = left(r);
        meta.appendChild(b); meta.appendChild(s1); meta.appendChild(s2);

        var acts = document.createElement("div");
        acts.className = "x-p-acts";
        var open = ghost(cur ? "پرانیستې ده" : "پرانیزه", function () { openProject(r.id); });
        open.disabled = cur;
        var pin = ghost("", function () { togglePin(r.id); });
        pin.classList.add("x-pin");
        pin.setAttribute("aria-pressed", r.pinned ? "true" : "false");
        pin.appendChild(pinIcon());
        var pt = document.createElement("span");
        pt.textContent = "تل لپاره وساته";
        pin.appendChild(pt);
        var rm = ghost("ړنګه", function () {
          if (!rm.classList.contains("is-confirm")) {
            rm.classList.add("is-confirm");
            rm.textContent = "ډاډه یاست؟ ړنګه";
            setTimeout(function () { rm.classList.remove("is-confirm"); rm.textContent = "ړنګه"; }, 4000);
            return;
          }
          removeProject(r.id);
        });
        rm.classList.add("x-del");
        acts.appendChild(open); acts.appendChild(pin); acts.appendChild(rm);

        li.appendChild(th); li.appendChild(meta); li.appendChild(acts);
        pList.appendChild(li);
      });
    }).catch(function () {
      pList.innerHTML = "";
      pEmpty.hidden = false;
    });
  }

  function openSheet() {
    if (window.ReelExport && ReelExport.recording) return;
    flush().then(render);
    if (sheet.showModal) { if (!sheet.open) sheet.showModal(); } else sheet.setAttribute("open", "");
  }
  function closeSheet() {
    if (sheet.close) sheet.close(); else sheet.removeAttribute("open");
  }

  function openProject(id) {
    flush().then(function () { return getOne(id); }).then(function (rec) {
      if (!rec) return render();
      restore(rec);
      closeSheet();
    });
  }

  function togglePin(id) {
    saving = saving.then(function () {
      return getOne(id).then(function (r) {
        if (!r) return;
        r.pinned = !r.pinned;
        if (!r.pinned) r.updated = Date.now();
        return put(r);
      });
    }).catch(noop);
    saving.then(render);
  }

  function removeProject(id) {
    if (id === currentId) {
      if (timer) { clearTimeout(timer); timer = null; }
      clearEditor();
    }
    saving = saving.then(function () { return del(id); }).catch(noop);
    saving.then(render);
  }

  $("p-open").addEventListener("click", openSheet);
  $("p-close").addEventListener("click", closeSheet);
  sheet.addEventListener("click", function (e) { if (e.target === sheet) closeSheet(); });
  $("p-new").addEventListener("click", function () {
    flush().then(function () {
      clearEditor();
      closeSheet();
    });
  });

  /* ask once for storage that the browser will not clear on its own */
  try {
    if (!localStorage.getItem(PERSIST_KEY) && navigator.storage && navigator.storage.persist) {
      localStorage.setItem(PERSIST_KEY, "1");
      navigator.storage.persist().catch(noop);
    }
  } catch (e) {}

  /* on open: drop expired projects, then bring back the latest one from the last 24h */
  cleanup().then(function (all) {
    if (currentId || ReelEditor.stories.length) return;
    var now = Date.now();
    var recent = all.filter(function (r) { return now - r.updated <= DAY; })
                    .sort(function (a, b) { return b.updated - a.updated; })[0];
    if (recent) restore(recent);
  }).catch(noop);
})();
