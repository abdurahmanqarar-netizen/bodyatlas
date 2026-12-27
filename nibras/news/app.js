/* النبراس — د خبرونو مېز. Plain client-side script: data, feed, editor, sources, saved items, settings. */
(function () {
  "use strict";

  /* ---------- storage ---------- */
  var K = {
    news: "nibras-news-cache",
    sources: "nibras-sources-cache",
    off: "nibras-sources-off",
    manual: "nibras-manual-sources",
    manualItems: "nibras-manual-items",
    manualErr: "nibras-manual-errors",
    manualAt: "nibras-manual-fetched",
    mine: "nibras-mine",
    rewrites: "nibras-rewrites",
    key: "nibras-gemini-key",
    outLang: "nibras-out-lang",
    auto: "nibras-auto-rewrite",
    handoff: "nibras-handoff"
  };
  function get(k, d) {
    try {
      var v = localStorage.getItem(k);
      return v == null ? d : JSON.parse(v);
    } catch (e) {
      return d;
    }
  }
  function set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {
      toast("په مبایل کې ځای نشته");
    }
  }

  var MODEL = "gemini-3.5-flash-lite";
  var PROXY = "https://images.weserv.nl/?url=";
  var LANGS = { ps: "پښتو", fa: "دري", en: "English", ar: "عربي" };
  var LANG_NAMES = { ps: "Pashto", fa: "Dari", en: "English", ar: "Arabic" };
  var GROUPS = [
    ["emirate", "اسلامي امارت"],
    ["official", "رسمي"],
    ["media", "رسنۍ"]
  ];
  var FIFTEEN = 15 * 60 * 1000;
  // The data, fonts and logo sit one folder up, beside the sibling tools, under /nibras/.
  // Anywhere else (a preview copy) they do not exist, so the page skips them and shows its empty or cached state.
  var HOME =
    /\/nibras\//.test(location.pathname) ||
    location.protocol === "file:" ||
    /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

  var state = {
    news: get(K.news, null), // {updated, items, status}
    sources: get(K.sources, []),
    filter: { g: "all", langs: {}, q: "", src: "" },
    view: "news",
    current: null // {item, record}
  };

  /* ---------- helpers ---------- */
  var $ = function (id) {
    return document.getElementById(id);
  };
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs)
      Object.keys(attrs).forEach(function (a) {
        var v = attrs[a];
        if (v == null || v === false) return;
        if (a === "text") n.textContent = v;
        else if (a === "class") n.className = v;
        else if (a.slice(0, 2) === "on") n.addEventListener(a.slice(2), v);
        else n.setAttribute(a, v === true ? "" : v);
      });
    (kids || []).forEach(function (k) {
      if (k == null || k === false) return;
      n.appendChild(typeof k === "string" ? document.createTextNode(k) : k);
    });
    return n;
  }
  var ICONS = {
    play: '<path d="M8 5.5v13l10-6.5z"/>',
    star: '<path d="m12 4 2.4 5 5.4.7-4 3.7 1 5.4L12 16.2 7.2 18.8l1-5.4-4-3.7 5.4-.7z"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4M8.2 13.2l7.6 4"/>',
    down: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
    poster: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="10" cy="9" r="2"/><path d="m5 17 5-4 9 6"/>',
    reel: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 9h16M9 4l2 5M15 4l2 5M10.5 12.5v4l3.5-2z"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10.5 5-3v9l-5-3z"/>',
    save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
    check: '<path d="M5 12.5 10 17l9-9"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    globe: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.5 2.5 2.5 13 0 16M12 4c-2.5 2.5-2.5 13 0 16"/>',
    news: '<path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h8M8 17h5"/>'
  };
  var SVGNS = "http://www.w3.org/2000/svg";
  function icon(name, cls) {
    var s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("class", cls || "x-icon");
    s.setAttribute("aria-hidden", "true");
    // Icons are fixed markup from this file, never data.
    var tmp = new DOMParser().parseFromString('<svg xmlns="' + SVGNS + '">' + ICONS[name] + "</svg>", "image/svg+xml");
    [].slice.call(tmp.documentElement.childNodes).forEach(function (c) {
      s.appendChild(document.importNode(c, true));
    });
    return s;
  }
  function btn(label, ico, cls, onclick) {
    return el("button", { type: "button", class: "x-btn " + (cls || ""), onclick: onclick }, [ico ? icon(ico) : null, label]);
  }
  var toastTimer;
  function toast(msg) {
    var t = $("toast");
    t.firstElementChild.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      t.hidden = true;
    }, 2600);
  }
  function pnum(n) {
    return String(n).replace(/\d/g, function (d) {
      return "۰۱۲۳۴۵۶۷۸۹"[d];
    });
  }
  function parseTime(t) {
    if (!t) return 0;
    if (typeof t === "number") return t < 1e12 ? t * 1000 : t;
    var d = Date.parse(t);
    return isNaN(d) ? 0 : d;
  }
  function ago(t) {
    var ms = parseTime(t);
    if (!ms) return "";
    var s = Math.max(0, (Date.now() - ms) / 1000);
    if (s < 60) return "همدا اوس";
    var m = Math.floor(s / 60);
    if (m < 60) return pnum(m) + " دقیقې مخکې";
    var h = Math.floor(m / 60);
    if (h < 24) return pnum(h) + " ساعته مخکې";
    var d = Math.floor(h / 24);
    if (d < 30) return pnum(d) + " ورځې مخکې";
    return new Date(ms).toLocaleDateString("ps-AF");
  }
  function hash(s) {
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }
  function proxied(url) {
    return url ? PROXY + encodeURIComponent(url.replace(/^https?:\/\//, "")) : "";
  }
  function setImg(img, url) {
    if (!url) return;
    img.referrerPolicy = "no-referrer";
    img.loading = "lazy";
    img.addEventListener(
      "error",
      function () {
        if (img.dataset.tried) {
          img.hidden = true;
          return;
        }
        img.dataset.tried = "1";
        img.src = proxied(url);
      },
      { once: false }
    );
    img.src = url;
  }

  /* ---------- data ---------- */
  function fetchJSON(url) {
    return fetch(url + (url.indexOf("?") < 0 ? "?" : "&") + "t=" + Date.now(), { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }
  function loadData(manual) {
    var b = $("btn-refresh");
    if (!HOME) {
      renderAll();
      if (manual) toast(state.news ? "وروستی خوندي شوی کاپي ښکاري" : "خبرونه لا نشته");
      return Promise.resolve();
    }
    b.disabled = true;
    var pNews = fetchJSON("../data/news.json")
      .then(function (d) {
        if (d && Array.isArray(d.items)) {
          state.news = d;
          set(K.news, d);
        }
      })
      .catch(function () {
        if (manual) toast(state.news ? "انټرنېټ نشته — وروستی خوندي شوی کاپي ښکاري" : "خبرونه لا نشته");
      });
    var pSrc = fetchJSON("../data/sources.json")
      .then(function (d) {
        var list = Array.isArray(d) ? d : d && d.sources;
        if (Array.isArray(list)) {
          state.sources = list;
          set(K.sources, list);
        }
      })
      .catch(function () {});
    return Promise.all([pNews, pSrc]).then(function () {
      b.disabled = false;
      renderAll();
      autoRewrite();
    });
  }

  function sourceList() {
    var manual = get(K.manual, []).map(function (m) {
      return Object.assign({ group: "manual", type: "manual", manual: true, enabled: true }, m);
    });
    return state.sources.concat(manual);
  }
  function isOff(id) {
    var off = get(K.off, null);
    if (off && Object.prototype.hasOwnProperty.call(off, id)) return off[id];
    var s = state.sources.filter(function (x) {
      return x.id === id;
    })[0];
    return s ? s.enabled === false : false;
  }
  function allItems() {
    var base = (state.news && state.news.items) || [];
    var manual = get(K.manualItems, []);
    return base
      .concat(manual)
      .filter(function (it) {
        return !isOff(it.source);
      })
      .sort(function (a, b) {
        return parseTime(b.time) - parseTime(a.time);
      });
  }
  function findItem(id) {
    return allItems().filter(function (x) {
      return x.id === id;
    })[0];
  }

  /* ---------- feed ---------- */
  function filtered() {
    var f = state.filter;
    var langs = Object.keys(f.langs).filter(function (k) {
      return f.langs[k];
    });
    var q = f.q.trim().toLowerCase();
    return allItems().filter(function (it) {
      if (f.g === "important" && !it.important) return false;
      if (f.g === "emirate" && it.group !== "emirate") return false;
      if (f.g === "media" && it.group !== "media" && !it.manual) return false;
      if (langs.length && langs.indexOf(it.lang) < 0) return false;
      if (f.src && it.source !== f.src) return false;
      if (q && ((it.title || "") + " " + (it.text || "") + " " + (it.sourceName || "")).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  function newsCard(it, onclick, extra) {
    var thumb = el("div", { class: "x-card__thumb" });
    if (it.image) {
      var img = el("img", { alt: "" });
      setImg(img, it.image);
      thumb.appendChild(img);
    } else thumb.appendChild(icon("news", "x-icon"));
    if (it.video) thumb.appendChild(el("span", { class: "x-card__play", "aria-label": "وېډيو" }, [icon("play")]));
    var meta = el("div", { class: "x-card__meta" }, [
      el("span", { text: it.sourceName || it.source || "" }),
      it.lang ? el("span", { class: "x-tag", text: LANGS[it.lang] || it.lang }) : null,
      it.manual ? el("span", { class: "x-tag x-tag--on", text: "لاسي" }) : null,
      it.important ? el("span", { class: "x-tag x-tag--star" }, [icon("star"), " مهم"]) : null,
      extra || null,
      el("span", { text: ago(it.time) })
    ]);
    var star = meta.querySelector(".x-tag--star svg");
    if (star) star.setAttribute("style", "width:12px;height:12px;vertical-align:-2px;fill:currentColor");
    return el("button", { type: "button", class: "x-card", onclick: onclick }, [
      thumb,
      el("div", { class: "x-card__body" }, [meta, el("h3", { text: it.title || "" }), el("p", { class: "x-clamp2", text: it.text || "" })])
    ]);
  }
  function renderFeed() {
    var box = $("feed");
    box.innerHTML = "";
    var list = filtered();
    var any = allItems().length > 0;
    list.slice(0, 300).forEach(function (it) {
      var rw = get(K.rewrites, {})[it.id];
      box.appendChild(
        newsCard(
          it,
          function () {
            openSheet(it, null);
          },
          rw ? el("span", { class: "x-tag x-tag--on", text: "لیکل شوی" }) : null
        )
      );
    });
    $("feed-empty").hidden = list.length > 0;
    $("feed-empty").firstElementChild.nextElementSibling.textContent = any ? "د دې فلټر لپاره خبر نشته." : "لا تر اوسه هېڅ خبر نشته.";
    $("feed-empty").lastElementChild.hidden = any;
    $("feed-count").textContent = list.length ? pnum(list.length) + " خبرونه" : "";
    var up = state.news && state.news.updated;
    $("updated").textContent = "تازه شوی: " + (up ? ago(up) : "—");
  }
  function renderSourceSelect() {
    var sel = $("f-src");
    var cur = state.filter.src;
    sel.innerHTML = "";
    sel.appendChild(el("option", { value: "", text: "ټولې سرچینې" }));
    var seen = {};
    sourceList().forEach(function (s) {
      if (isOff(s.id) || seen[s.id]) return;
      seen[s.id] = 1;
      sel.appendChild(el("option", { value: s.id, text: s.name }));
    });
    allItems().forEach(function (it) {
      if (seen[it.source]) return;
      seen[it.source] = 1;
      sel.appendChild(el("option", { value: it.source, text: it.sourceName || it.source }));
    });
    sel.value = seen[cur] ? cur : "";
    state.filter.src = sel.value;
  }

  /* ---------- sources ---------- */
  function statusText(id) {
    var st = state.news && state.news.status && state.news.status[id];
    if (!st) return "";
    if (typeof st === "string") return st;
    return st.error || st.message || "";
  }
  function srcRow(s) {
    var on = !isOff(s.id);
    var sw = el("button", {
      type: "button",
      class: "x-sw",
      role: "switch",
      "aria-checked": on ? "true" : "false",
      "aria-label": s.name,
      onclick: function () {
        var off = get(K.off, {}) || {};
        off[s.id] = on;
        set(K.off, off);
        renderAll();
      }
    });
    var err = s.manual ? get(K.manualErr, {})[s.id] : statusText(s.id);
    var body = el("div", { class: "x-item__b" }, [
      el("b", { text: s.name }),
      el("span", { dir: "ltr", text: s.url || "" }),
      el("span", { text: "  · " + (LANGS[s.lang] || s.lang || "") }),
      err ? el("div", { class: "x-err", text: err }) : null
    ]);
    var kids = [body];
    if (s.manual) {
      kids.push(
        el("button", { type: "button", class: "x-x", "aria-label": "سرچینه لرې کړه", onclick: function () { askDelete(row, s); } }, [icon("trash")])
      );
    }
    kids.push(sw);
    var row = el("li", { class: "x-item" }, kids);
    return row;
  }
  function askDelete(row, s) {
    if (row.querySelector(".x-confirm")) return;
    var c = el("div", { class: "x-row x-confirm", style: "margin-top:8px" }, [
      el("span", { class: "x-muted", text: "لرې یې کړم؟" }),
      btn("هو", null, "x-btn--main", function () {
        set(K.manual, get(K.manual, []).filter(function (m) { return m.id !== s.id; }));
        set(K.manualItems, get(K.manualItems, []).filter(function (m) { return m.source !== s.id; }));
        renderAll();
      }),
      btn("نه", null, "", function () { c.remove(); })
    ]);
    row.querySelector(".x-item__b").appendChild(c);
  }
  function renderSources() {
    var box = $("src-groups");
    box.innerHTML = "";
    var all = sourceList();
    var groups = GROUPS.concat([["manual", "لاسي سرچینې"]]);
    groups.forEach(function (g) {
      var list = all.filter(function (s) {
        return (s.group || "media") === g[0];
      });
      if (!list.length) return;
      box.appendChild(el("div", { class: "x-panel" }, [el("h2", { text: g[1] }), el("ul", { class: "x-list" }, list.map(srcRow))]));
    });
    if (!all.length) {
      box.appendChild(
        el("div", { class: "x-empty" }, [el("div", { text: "سرچینې لا نه دي برابرې شوې." }), el("div", { class: "x-muted", text: "کله چې data/sources.json جوړ شي، دلته به ښکاره شي. تاسو کولی شئ لاندې خپله سرچینه زیاته کړئ." })])
      );
    }
    var at = get(K.manualAt, 0);
    $("src-status").textContent = at ? "لاسي سرچینې: " + ago(at) : "";
  }
  function addSource() {
    var name = $("s-name").value.trim();
    var url = $("s-url").value.trim();
    var lang = $("s-lang").value;
    if (!name || !url) return toast("نوم او لینک دواړه ولیکئ");
    if (!/^https?:\/\//i.test(url)) url = "https://" + url;
    var list = get(K.manual, []);
    var id = "manual-" + hash(url);
    if (list.some(function (m) { return m.id === id; })) return toast("دا سرچینه مخکې زیاته شوې");
    list.push({ id: id, name: name, url: url, lang: lang });
    set(K.manual, list);
    $("s-name").value = "";
    $("s-url").value = "";
    toast("سرچینه زیاته شوه");
    renderAll();
    fetchManual(true, [id]);
  }

  /* ---------- Gemini ---------- */
  function key() {
    return (localStorage.getItem(K.key) || "").trim();
  }
  function gemini(body) {
    var url = "https://generativelanguage.googleapis.com/v1beta/models/" + MODEL + ":generateContent?key=" + encodeURIComponent(key());
    return fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) {
        return r.json().then(function (j) {
          if (!r.ok) throw new Error((j && j.error && j.error.message) || "HTTP " + r.status);
          return j;
        });
      })
      .then(function (j) {
        var c = j.candidates && j.candidates[0];
        var parts = (c && c.content && c.content.parts) || [];
        var text = parts.map(function (p) { return p.text || ""; }).join("");
        if (!text) throw new Error("Gemini هېڅ ځواب ورنه کړ");
        return text;
      });
  }
  function parseLoose(text, wantArray) {
    var t = text.replace(/```json|```/g, "").trim();
    try {
      return JSON.parse(t);
    } catch (e) {
      var m = wantArray ? t.match(/\[[\s\S]*\]/) : t.match(/\{[\s\S]*\}/);
      if (m) return JSON.parse(m[0]);
      throw new Error("ځواب JSON نه و");
    }
  }
  function rewritePrompt(it) {
    var out = LANG_NAMES[localStorage.getItem(K.outLang) || "ps"] || "Pashto";
    var std = out === "Pashto" ? "clear, standard Pashto" : "clear, standard " + out;
    return (
      "You are a news editor for the Al-Nibras news page. Rewrite the news item below in " + std + ".\n" +
      "- If it is in Dari, English, Arabic or another language, translate it into " + out + ".\n" +
      "- Keep every fact, name, number and date exactly as in the original.\n" +
      "- Change the wording and the sentence order so it is not a copy of the original.\n" +
      "- No opinions, no additions, no commentary.\n" +
      "Return only JSON: {\"headline\": string (at most 14 words), \"short\": string (1-2 sentences for a poster or reel), \"body\": string (2-4 short paragraphs separated by blank lines), \"location\": string (city if known, else empty)}.\n\n" +
      "Source: " + (it.sourceName || it.source || "") + " (language: " + (LANG_NAMES[it.lang] || it.lang || "unknown") + ")\n" +
      "Title: " + (it.title || "") + "\n" +
      "Text: " + (it.text || "")
    );
  }
  function rewrite(it) {
    return gemini({
      contents: [{ role: "user", parts: [{ text: rewritePrompt(it) }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: { headline: { type: "STRING" }, short: { type: "STRING" }, body: { type: "STRING" }, location: { type: "STRING" } },
          required: ["headline", "short", "body", "location"]
        },
        temperature: 0.6
      }
    }).then(function (t) {
      var r = parseLoose(t, false);
      var out = { headline: r.headline || "", short: r.short || "", body: r.body || "", location: r.location || "" };
      var all = get(K.rewrites, {});
      all[it.id] = out;
      set(K.rewrites, all);
      return out;
    });
  }
  var autoBusy = false;
  function autoRewrite() {
    if (autoBusy || !get(K.auto, false) || !key()) return;
    var done = get(K.rewrites, {});
    var todo = allItems().filter(function (it) { return it.important && !done[it.id]; }).slice(0, 5);
    if (!todo.length) return;
    autoBusy = true;
    todo
      .reduce(function (p, it) {
        return p.then(function () { return rewrite(it).catch(function () {}); });
      }, Promise.resolve())
      .then(function () {
        autoBusy = false;
        renderFeed();
      });
  }

  /* manual sources, read by Gemini */
  function readableUrl(u) {
    var m = u.match(/^https?:\/\/(?:www\.)?t(?:elegram)?\.me\/(?:s\/)?([A-Za-z0-9_]+)\/?$/i);
    return m ? "https://t.me/s/" + m[1] : u;
  }
  function manualPrompt(s) {
    return (
      "Read this news source: " + readableUrl(s.url) + "\n" +
      "It may be a website, an RSS feed or a public Telegram channel. Return ONLY a JSON array (no prose) of its latest news items, at most 8, newest first. " +
      "Each item: {\"title\": string, \"text\": string (the item's own text, up to 600 characters, in its original language), \"url\": string (link to the item), \"image\": string (image URL or empty), \"time\": string (ISO 8601 date-time or empty)}. " +
      "Do not invent items. If nothing can be read, return []."
    );
  }
  function fetchOneManual(s) {
    var ask = function (tools) {
      return gemini({ contents: [{ role: "user", parts: [{ text: manualPrompt(s) }] }], tools: tools, generationConfig: { temperature: 0.2 } }).then(function (t) {
        var arr = parseLoose(t, true);
        if (!Array.isArray(arr)) throw new Error("ځواب لیست نه و");
        return arr;
      });
    };
    return ask([{ url_context: {} }])
      .then(function (arr) {
        return arr.length ? arr : ask([{ google_search: {} }]);
      })
      .catch(function () {
        return ask([{ google_search: {} }]);
      })
      .then(function (arr) {
        return arr.slice(0, 8).map(function (x) {
          return {
            id: "m-" + hash(s.id + "|" + (x.url || x.title || "")),
            source: s.id,
            sourceName: s.name,
            lang: s.lang,
            group: "media",
            manual: true,
            title: String(x.title || ""),
            text: String(x.text || ""),
            url: String(x.url || s.url),
            image: /^https?:\/\//.test(x.image || "") ? x.image : "",
            video: "",
            time: x.time || new Date().toISOString(),
            important: false
          };
        });
      });
  }
  var manualBusy = false;
  function fetchManual(force, onlyIds) {
    var list = get(K.manual, []).filter(function (s) {
      return !isOff(s.id) && (!onlyIds || onlyIds.indexOf(s.id) >= 0);
    });
    if (!list.length || manualBusy) return Promise.resolve();
    if (!force && Date.now() - get(K.manualAt, 0) < FIFTEEN) return Promise.resolve();
    if (!key()) {
      var e0 = get(K.manualErr, {});
      list.forEach(function (s) { e0[s.id] = "لاسي سرچینې د Gemini کیلي غواړي — په تنظیماتو کې یې ولیکئ."; });
      set(K.manualErr, e0);
      renderSources();
      return Promise.resolve();
    }
    manualBusy = true;
    $("src-status").textContent = "لاسي سرچینې لوستل کېږي…";
    return Promise.all(
      list.map(function (s) {
        return fetchOneManual(s).then(
          function (items) { return { s: s, items: items }; },
          function (err) { return { s: s, err: err }; }
        );
      })
    ).then(function (res) {
      var items = get(K.manualItems, []);
      var errs = get(K.manualErr, {});
      res.forEach(function (r) {
        if (r.err) {
          errs[r.s.id] = "راوړل ناکام شول: " + (r.err.message || r.err);
          return;
        }
        delete errs[r.s.id];
        var old = {};
        items.forEach(function (x) { old[x.id] = 1; });
        items = r.items.filter(function (x) { return !old[x.id]; }).concat(items);
        if (!r.items.length) errs[r.s.id] = "هېڅ خبر ونه موندل شو.";
      });
      // keep the newest 40 per source
      var per = {};
      items = items.filter(function (x) {
        per[x.source] = (per[x.source] || 0) + 1;
        return per[x.source] <= 40;
      });
      set(K.manualItems, items);
      set(K.manualErr, errs);
      set(K.manualAt, Date.now());
      manualBusy = false;
      renderAll();
    });
  }

  /* ---------- detail / editor sheet ---------- */
  function openSheet(item, record) {
    state.current = { item: item, record: record };
    var b = $("sheet-body");
    b.innerHTML = "";
    $("sheet-src").textContent = (item.sourceName || item.source || "خبر") + (item.lang ? " · " + (LANGS[item.lang] || item.lang) : "");

    var media = el("div", { class: "x-media" });
    if (item.video && /\.(mp4|webm|m3u8|mov)(\?|$)/i.test(item.video)) {
      var v = el("video", { controls: true, playsinline: true, preload: "metadata" });
      if (item.image) v.poster = item.image;
      v.src = item.video;
      media.appendChild(v);
    } else if (item.image) {
      var img = el("img", { alt: item.title || "" });
      setImg(img, item.image);
      media.appendChild(img);
    }
    b.appendChild(media);

    if (item.title || item.text) {
      b.appendChild(
        el("details", { class: "x-src", open: record ? null : true }, [
          el("summary", { text: "اصلي متن" }),
          el("p", { style: "font-weight:700", text: item.title || "" }),
          el("p", { text: item.text || "" }),
          item.url ? el("p", {}, [el("a", { class: "x-btn", href: item.url, target: "_blank", rel: "noopener" }, [icon("link"), "اصلي سرچینه"])]) : null
        ])
      );
    }

    var draft = record || get(K.rewrites, {})[item.id] || { headline: "", short: "", body: "", location: "" };
    var hint = el("p", { class: "x-err", hidden: true });
    var go = btn("پښتو ته بیا ولیکه", "pen", "x-btn--main", function () {
      if (!key()) {
        hint.hidden = false;
        hint.textContent = "لومړی په «تنظیمات» کې د Gemini کیلي زیاته کړئ.";
        return;
      }
      go.disabled = true;
      hint.hidden = false;
      hint.textContent = "لیکل کېږي…";
      rewrite(item)
        .then(function (r) {
          f.headline.value = r.headline;
          f.short.value = r.short;
          f.body.value = r.body;
          f.location.value = r.location;
          hint.hidden = true;
          renderFeed();
        })
        .catch(function (e) {
          hint.textContent = "بیا لیکل ناکام شول: " + (e.message || e);
        })
        .then(function () {
          go.disabled = false;
        });
    });
    go.style.width = "100%";
    b.appendChild(go);
    b.appendChild(hint);

    var f = {};
    function field(name, label, multi) {
      var id = "ed-" + name;
      f[name] = el(multi ? "textarea" : "input", { class: "x-field", id: id });
      if (multi === "short") f[name].style.minHeight = "70px";
      f[name].value = draft[name] || "";
      b.appendChild(el("label", { class: "x-lab", for: id, text: label }));
      b.appendChild(f[name]);
    }
    field("headline", "سرلیک");
    field("short", "لنډیز (پوسټر او ریل)", "short");
    field("body", "متن", true);
    field("location", "ځای");

    function vals() {
      return { headline: f.headline.value.trim(), short: f.short.value.trim(), body: f.body.value.trim(), location: f.location.value.trim() };
    }
    function fullText() {
      var x = vals();
      return [x.headline, x.body].filter(Boolean).join("\n\n");
    }
    function handoff(target, withShort) {
      var x = vals();
      if (!x.headline) return toast("لومړی سرلیک ولیکئ");
      var data = { from: "news", headline: x.headline, location: x.location, imageUrl: proxied(item.image), time: Date.now() };
      if (withShort) data.short = x.short;
      if (target === "video") data.videoUrl = item.video || "";
      set(K.handoff, data);
      location.href = "../" + target + "/?from=news";
    }

    var status = record ? record.status : "draft";
    var stBtn = btn("", "check", "", function () {
      status = status === "published" ? "draft" : "published";
      paintStatus();
      if (state.current.record) saveRecord(true);
    });
    function paintStatus() {
      stBtn.lastChild.textContent = status === "published" ? "خپور شو" : "مسوده";
      stBtn.className = "x-btn " + (status === "published" ? "x-btn--teal" : "");
      stBtn.setAttribute("aria-pressed", status === "published" ? "true" : "false");
    }
    stBtn.appendChild(document.createTextNode(""));
    paintStatus();

    function saveRecord(quiet) {
      var x = vals();
      if (!x.headline && !x.body) return toast("څه شی د خوندي کولو لپاره نشته");
      var mine = get(K.mine, []);
      var rec = state.current.record || { id: "r-" + Date.now().toString(36), created: Date.now() };
      Object.assign(rec, x, {
        status: status,
        saved: Date.now(),
        item: { id: item.id, source: item.source, sourceName: item.sourceName, lang: item.lang, title: item.title, text: item.text, url: item.url, image: item.image, video: item.video, time: item.time, important: item.important, manual: item.manual }
      });
      mine = mine.filter(function (m) { return m.id !== rec.id; });
      mine.unshift(rec);
      set(K.mine, mine);
      state.current.record = rec;
      renderMine();
      if (!quiet) toast("په «زما خبرونه» کې خوندي شو");
    }

    var acts = el("div", { class: "x-grid2", style: "margin-top:12px" }, [
      btn("کاپي", "copy", "", function () {
        var t = fullText();
        if (!t) return toast("متن نشته");
        (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(
          function () { toast("کاپي شو"); },
          function () { f.body.select(); document.execCommand && document.execCommand("copy"); toast("کاپي شو"); }
        );
      }),
      btn("ټول متن شریک کړه", "share", "", function () {
        var t = fullText();
        if (!t) return toast("متن نشته");
        if (navigator.share) navigator.share({ title: vals().headline, text: t }).catch(function () {});
        else navigator.clipboard && navigator.clipboard.writeText(t).then(function () { toast("شریکول نشته — متن کاپي شو"); });
      }),
      item.image
        ? btn("انځور ښکته کړه", "down", "", function (ev) {
            var bt = ev.currentTarget;
            bt.disabled = true;
            fetch(proxied(item.image))
              .then(function (r) {
                if (!r.ok) throw new Error();
                return r.blob();
              })
              .then(function (blob) {
                var u = URL.createObjectURL(blob);
                var a = el("a", { href: u, download: "nibras-" + hash(item.image) + "." + ((blob.type.split("/")[1] || "jpg").replace("jpeg", "jpg")) });
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
              })
              .catch(function () { toast("انځور ښکته نه شو"); })
              .then(function () { bt.disabled = false; });
          })
        : null,
      item.video
        ? btn("وېډيو ښکته کړه", "down", "", function () {
            window.open(item.video, "_blank", "noopener");
          })
        : null,
      btn("پوسټر جوړ کړه", "poster", "x-btn--teal", function () { handoff("poster", false); }),
      btn("ریل ته", "reel", "x-btn--teal", function () { handoff("reel", true); }),
      btn("وېډيو ته", "video", "x-btn--teal", function () { handoff("video", true); }),
      stBtn,
      btn("خوندي کړه", "save", "x-btn--main", function () { saveRecord(false); })
    ]);
    b.appendChild(acts);

    $("sheet").hidden = false;
    document.body.style.overflow = "hidden";
    $("sheet").firstElementChild.scrollTop = 0;
  }
  function closeSheet() {
    $("sheet").hidden = true;
    document.body.style.overflow = "";
    state.current = null;
  }

  /* ---------- زما خبرونه ---------- */
  function renderMine() {
    var box = $("mine");
    box.innerHTML = "";
    var mine = get(K.mine, []);
    mine.forEach(function (rec) {
      var it = Object.assign({}, rec.item || {}, { title: rec.headline || (rec.item && rec.item.title), text: rec.short || rec.body, time: rec.saved });
      var tag = el("span", { class: "x-tag " + (rec.status === "published" ? "x-tag--on" : ""), text: rec.status === "published" ? "خپور شو" : "مسوده" });
      var card = newsCard(it, function () { openSheet(rec.item || {}, rec); }, tag);
      var tools = el("div", { class: "x-row", style: "margin-top:-4px" }, [
        btn("بیا سمول", "pen", "", function () { openSheet(rec.item || {}, rec); }),
        btn(rec.status === "published" ? "مسوده یې کړه" : "خپور شو", "check", rec.status === "published" ? "" : "x-btn--teal", function () {
          var all = get(K.mine, []);
          all.forEach(function (m) { if (m.id === rec.id) m.status = rec.status === "published" ? "draft" : "published"; });
          set(K.mine, all);
          renderMine();
        }),
        btn("ړنګ کړه", "trash", "", function () {
          if (wrap.querySelector(".x-confirm")) return;
          var c = el("div", { class: "x-row x-confirm" }, [
            el("span", { class: "x-muted", text: "دا خبر ړنګ کړم؟" }),
            btn("هو، ړنګ یې کړه", null, "x-btn--main", function () {
              set(K.mine, get(K.mine, []).filter(function (m) { return m.id !== rec.id; }));
              renderMine();
            }),
            btn("نه", null, "", function () { c.remove(); })
          ]);
          wrap.appendChild(c);
        })
      ]);
      var wrap = el("div", { style: "display:grid;gap:8px" }, [card, tools]);
      box.appendChild(wrap);
    });
    $("mine-empty").hidden = mine.length > 0;
  }

  /* ---------- settings ---------- */
  function initSettings() {
    $("set-key").value = key();
    $("btn-key-save").addEventListener("click", function () {
      var v = $("set-key").value.trim();
      if (v) localStorage.setItem(K.key, v);
      else localStorage.removeItem(K.key);
      toast(v ? "کیلي خوندي شوه" : "کیلي لرې شوه");
      if (v) autoRewrite();
    });
    $("set-lang").value = localStorage.getItem(K.outLang) || "ps";
    $("set-lang").addEventListener("change", function () {
      localStorage.setItem(K.outLang, this.value);
    });
    var sw = $("set-auto");
    sw.setAttribute("aria-checked", get(K.auto, false) ? "true" : "false");
    sw.addEventListener("click", function () {
      var on = !get(K.auto, false);
      set(K.auto, on);
      sw.setAttribute("aria-checked", on ? "true" : "false");
      if (on) autoRewrite();
    });
  }

  /* ---------- tabs and wiring ---------- */
  function showView(v) {
    state.view = v;
    ["news", "sources", "mine", "settings"].forEach(function (n) {
      $("view-" + n).hidden = n !== v;
    });
    [].forEach.call(document.querySelectorAll(".x-tab"), function (t) {
      t.setAttribute("aria-selected", t.dataset.view === v ? "true" : "false");
    });
    window.scrollTo(0, 0);
    if (v === "news" || v === "sources") fetchManual(false);
  }
  function renderAll() {
    renderSourceSelect();
    renderFeed();
    renderSources();
    renderMine();
  }
  function wire() {
    [].forEach.call(document.querySelectorAll("#f-group .x-chip"), function (c) {
      c.addEventListener("click", function () {
        state.filter.g = c.dataset.g;
        [].forEach.call(document.querySelectorAll("#f-group .x-chip"), function (o) {
          o.setAttribute("aria-pressed", o === c ? "true" : "false");
        });
        renderFeed();
      });
    });
    [].forEach.call(document.querySelectorAll("#f-lang .x-chip"), function (c) {
      c.setAttribute("aria-pressed", "false");
      c.addEventListener("click", function () {
        var l = c.dataset.l;
        state.filter.langs[l] = !state.filter.langs[l];
        c.setAttribute("aria-pressed", state.filter.langs[l] ? "true" : "false");
        renderFeed();
      });
    });
    $("f-q").addEventListener("input", function () {
      state.filter.q = this.value;
      renderFeed();
    });
    $("f-src").addEventListener("change", function () {
      state.filter.src = this.value;
      renderFeed();
    });
    $("btn-refresh").addEventListener("click", function () {
      loadData(true);
      fetchManual(true);
    });
    $("btn-src-refresh").addEventListener("click", function () {
      loadData(true);
      fetchManual(true);
    });
    $("btn-src-add").addEventListener("click", addSource);
    $("s-url").addEventListener("keydown", function (e) {
      if (e.key === "Enter") addSource();
    });
    [].forEach.call(document.querySelectorAll(".x-tab"), function (t) {
      t.addEventListener("click", function () {
        showView(t.dataset.view);
      });
    });
    $("sheet-close").addEventListener("click", closeSheet);
    $("sheet").addEventListener("click", function (e) {
      if (e.target === this) closeSheet();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !$("sheet").hidden) closeSheet();
    });
    var logo = $("logo");
    if (HOME) {
      logo.addEventListener("load", function () { logo.hidden = false; });
      logo.addEventListener("error", function () { logo.remove(); });
      logo.src = logo.dataset.src;
    } else logo.remove();
    setInterval(renderFeed, 60000);
  }

  /* Bahij Janna lives beside the sibling tools, one folder up; load it at run time. */
  if (HOME && window.FontFace && document.fonts) {
    [["Regular", "400"], ["Bold", "700"]].forEach(function (w) {
      var ff = new FontFace("Bahij Janna", "url(../BahijJanna-" + w[0] + ".woff2)", { weight: w[1], display: "swap" });
      ff.load().then(function (f) { document.fonts.add(f); }).catch(function () {});
    });
  }

  wire();
  initSettings();
  renderAll();
  loadData(false);
  fetchManual(false);
})();
