(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var KEY = "nibras-poster-v1";
  var OR = "#F57220", TEAL = "#20B0C0";
  var FONT = '"BahijJanna", "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif';

  var CUR = [
    { c: "USD", n: "امریکایي ډالر", f: "🇺🇸", m: 1 },
    { c: "EUR", n: "یورو", f: "🇪🇺", m: 1 },
    { c: "GBP", n: "برتانوي پونډ", f: "🇬🇧", m: 1 },
    { c: "AED", n: "اماراتي درهم", f: "🇦🇪", m: 1 },
    { c: "SAR", n: "سعودي ریال", f: "🇸🇦", m: 1 },
    { c: "PKR", n: "پاکستاني کلدار", f: "🇵🇰", m: 1000, u: "1000 کلدار" },
    { c: "INR", n: "هندي کلدار", f: "🇮🇳", m: 1000, u: "1000 کلدار" },
    { c: "IRR", n: "ایراني تومان", f: "🇮🇷", m: 10000, u: "1000 تومان" },
    { c: "CNY", n: "چینایي یوان", f: "🇨🇳", m: 1 },
    { c: "TRY", n: "ترکي لیره", f: "🇹🇷", m: 1 }
  ];
  var CITY = [
    ["کابل", 34.53, 69.17], ["کندهار", 31.61, 65.71], ["هرات", 34.35, 62.2], ["مزارشریف", 36.71, 67.11],
    ["جلال‌آباد", 34.43, 70.45], ["کندز", 36.73, 68.86], ["غزني", 33.55, 68.42], ["خوست", 33.34, 69.92],
    ["بامیان", 34.82, 67.83], ["فراه", 32.37, 62.12], ["بدخشان", 37.12, 70.58], ["هلمند", 31.59, 64.37]
  ];
  var COND = { clear: ["☀️", "صاف"], part: ["⛅", "نیمه وریځ"], cloud: ["☁️", "وریځ"], fog: ["🌫️", "لړه"], rain: ["🌧️", "باران"], snow: ["🌨️", "واوره"], storm: ["⛈️", "تندر"] };
  function wmo(code) {
    if (code <= 1) return "clear"; if (code === 2) return "part"; if (code === 3) return "cloud";
    if (code === 45 || code === 48) return "fog"; if (code >= 95) return "storm";
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
    return "rain";
  }
  var SIZES = { sq: [1080, 1080], story: [1080, 1920], post: [1080, 1350] };
  var TITLES = { fx: "د اسعارو نرخونه", wx: "د هوا وضعیت", both: "د اسعارو نرخ او د هوا حال" };

  var S = {
    type: "both", size: "sq", titles: Object.assign({}, TITLES), digits: "east", solar: true, greg: true,
    logoOn: true, spread: 0.5, source: "سرچینه: د نړیوال بازار نرخ", day: 0,
    rates: null, ratesAt: 0, ov: {}, fxOn: {}, wx: null, wxAt: 0, wov: {}, cityOn: {}
  };
  CUR.forEach(function (x) { S.fxOn[x.c] = ["INR", "TRY"].indexOf(x.c) < 0; });
  CITY.forEach(function (x, i) { S.cityOn[i] = i < 8; });
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  // ---------- digits & numbers ----------
  var EAST = "۰۱۲۳۴۵۶۷۸۹";
  function dg(s) {
    s = String(s);
    if (S.digits !== "east") return s;
    return s.replace(/[0-9]/g, function (d) { return EAST[d]; }).replace(/\./g, "٫").replace(/,/g, "٬");
  }
  function toNum(s) {
    s = String(s).trim().replace(/[۰-۹]/g, function (d) { return EAST.indexOf(d); })
      .replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/[٫]/g, ".").replace(/[,٬\s]/g, "");
    if (s === "" || s === "-") return null;
    var n = parseFloat(s); return isFinite(n) ? n : null;
  }
  function f2(n) { return n == null ? "—" : n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  // ---------- values ----------
  function fxVal(c) {
    var o = S.ov[c] || {}, base = S.rates && S.rates[c] != null ? S.rates[c] : null;
    var buy = o.buy != null ? o.buy : base;
    var sell = o.sell != null ? o.sell : (buy != null ? buy * (1 + (S.spread || 0) / 100) : null);
    return { buy: buy, sell: sell };
  }
  function wxVal(i) {
    var d = S.wx && S.wx[i] && S.wx[i][S.day] || {}, o = S.wov[i + "_" + S.day] || {};
    return { k: o.k || d.k || null, max: o.max != null ? o.max : (d.max != null ? d.max : null), min: o.min != null ? o.min : (d.min != null ? d.min : null) };
  }

  // ---------- dates ----------
  var WD = ["یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه"];
  var SM = ["حمل", "ثور", "جوزا", "سرطان", "اسد", "سنبله", "میزان", "عقرب", "قوس", "جدي", "دلو", "حوت"];
  var GM = ["جنوري", "فبروري", "مارچ", "اپرېل", "می", "جون", "جولای", "اګست", "سپتمبر", "اکتوبر", "نومبر", "دسمبر"];
  function parts(locale, now) {
    var o = {};
    new Intl.DateTimeFormat(locale, { year: "numeric", month: "numeric", day: "numeric", timeZone: "Asia/Kabul" })
      .formatToParts(now).forEach(function (p) { if (p.type !== "literal") o[p.type] = parseInt(p.value, 10); });
    return o;
  }
  function dates() {
    var now = new Date(), g, j;
    try { g = parts("en-US", now); } catch (e) { g = { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() }; }
    try { j = parts("en-u-ca-persian", now); if (!j.year || j.year > 1700) throw 0; }
    catch (e) {
      var t = Date.UTC(g.year, g.month - 1, g.day), nr = Date.UTC(g.year, 2, 21), y = g.year - 621;
      if (t < nr) { nr = Date.UTC(g.year - 1, 2, 21); y--; }
      var dd = Math.round((t - nr) / 864e5), m = 0;
      while (m < 11 && dd >= (m < 6 ? 31 : 30)) { dd -= m < 6 ? 31 : 30; m++; }
      j = { year: y, month: m + 1, day: dd + 1 };
    }
    var wd = new Date(Date.UTC(g.year, g.month - 1, g.day)).getUTCDay();
    return {
      solar: WD[wd] + " " + dg(j.day) + " " + SM[j.month - 1] + " " + dg(j.year) + " ل",
      greg: dg(g.day) + " " + GM[g.month - 1] + " " + dg(g.year) + " م"
    };
  }

  // ---------- images ----------
  var logoImg = $("logoDefault"), customLogo = null, bgImg = null;
  function loadStored(key, cb) {
    var d; try { d = localStorage.getItem(key); } catch (e) {}
    if (!d) return;
    var im = new Image(); im.onload = function () { cb(im); draw(); }; im.src = d;
  }
  loadStored(KEY + "-logo", function (im) { customLogo = im; });
  loadStored(KEY + "-bg", function (im) { bgImg = im; });
  function readImage(file, max, type, cb) {
    var r = new FileReader();
    r.onload = function () {
      var im = new Image();
      im.onload = function () {
        var k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas");
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        var url = c.toDataURL(type, 0.85), out = new Image();
        out.onload = function () { cb(out, url); }; out.src = url;
      };
      im.src = r.result;
    };
    r.readAsDataURL(file);
  }

  // ---------- drawing ----------
  var cv = $("poster"), ctx = cv.getContext("2d"), hits = [];
  function rr(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function font(w, px) { ctx.font = w + " " + Math.round(px) + "px " + FONT; }
  function text(s, x, y, align, color, dir) {
    ctx.direction = dir || "rtl"; ctx.textAlign = align; ctx.fillStyle = color; ctx.fillText(s, x, y);
  }
  function fitFont(s, w, px, maxW) { font(w, px); while (px > 14 && ctx.measureText(s).width > maxW) { px -= 2; font(w, px); } return px; }

  function draw() {
    var sz = SIZES[S.size] || SIZES.sq, W = sz[0], H = sz[1];
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    hits = [];
    ctx.textBaseline = "middle";
    var g = ctx.createLinearGradient(0, 0, W * 0.4, H);
    g.addColorStop(0, "#003040"); g.addColorStop(1, "#004050");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (bgImg) {
      var k = Math.max(W / bgImg.width, H / bgImg.height), iw = bgImg.width * k, ih = bgImg.height * k;
      ctx.drawImage(bgImg, (W - iw) / 2, (H - ih) / 2, iw, ih);
      ctx.fillStyle = "rgba(0,40,54,0.82)"; ctx.fillRect(0, 0, W, H);
    }
    // decoration: rings and dot grid
    ctx.strokeStyle = "rgba(32,176,192,0.14)"; ctx.lineWidth = 3;
    [[W + 40, -40, 260], [W + 40, -40, 340], [-80, H + 60, 300], [-80, H + 60, 390]].forEach(function (c) {
      ctx.beginPath(); ctx.arc(c[0], c[1], c[2], 0, Math.PI * 2); ctx.stroke();
    });
    ctx.fillStyle = "rgba(32,176,192,0.16)";
    for (var a = 0; a < 6; a++) for (var b = 0; b < 4; b++) { ctx.beginPath(); ctx.arc(W - 80 - a * 26, H * 0.5 + b * 26, 4, 0, 7); ctx.fill(); }
    for (a = 0; a < 5; a++) for (b = 0; b < 3; b++) { ctx.beginPath(); ctx.arc(70 + a * 26, H * 0.32 + b * 26, 4, 0, 7); ctx.fill(); }

    var P = 56, y = P;
    // logo
    var logo = customLogo || logoImg, lw = 0;
    if (S.logoOn && logo && logo.complete && logo.naturalWidth) {
      var lh = 130; lw = lh * logo.naturalWidth / logo.naturalHeight;
      if (lw > 260) { lw = 260; lh = lw * logo.naturalHeight / logo.naturalWidth; }
      ctx.drawImage(logo, P, P - 6, lw, lh);
      lw += 30;
    }
    // title
    var title = S.titles[S.type] || TITLES[S.type];
    var tpx = fitFont(title, "700", 66, W - 2 * P - lw);
    y = P + tpx * 0.6;
    text(title, W - P, y, "right", "#fff");
    y += tpx * 0.65 + 12;
    ctx.fillStyle = OR; rr(W - P - 130, y, 130, 9, 4.5); ctx.fill();
    ctx.fillStyle = TEAL; rr(W - P - 162, y, 22, 9, 4.5); ctx.fill();
    y += 9;
    var dt = dates(), dl = [];
    if (S.solar) dl.push(dt.solar);
    if (S.greg) dl.push(dt.greg);
    if (dl.length) { var dpx = fitFont(dl.join("  •  "), "400", 32, W - 2 * P - lw); y += 14 + dpx * 0.6; text(dl.join("  •  "), W - P, y, "right", "rgba(255,255,255,0.86)"); y += dpx * 0.6; }
    var top = Math.max(y + 28, S.logoOn && lw ? P + 150 : 0);

    // footer
    var fy = H - P - 18;
    ctx.fillStyle = "rgba(32,176,192,0.35)"; ctx.fillRect(P, fy - 38, W - 2 * P, 2);
    font("700", 34); text("النبراس", W - P, fy, "right", OR);
    font("400", 30); text("@al_nibras", P, fy, "left", "#fff", "ltr");
    var bottom = fy - 60;

    var showFx = S.type !== "wx", showWx = S.type !== "fx";
    var fx = showFx ? CUR.filter(function (x) { return S.fxOn[x.c]; }) : [];
    var cities = showWx ? CITY.map(function (c, i) { return i; }).filter(function (i) { return S.cityOn[i]; }) : [];
    if (showFx && S.source) {
      font("400", 24); text(S.source, W / 2, bottom + 8, "center", "rgba(255,255,255,0.6)");
      bottom -= 34;
    }
    if (!fx.length && !cities.length) { font("400", 36); text("هېڅ توکی نه دی ټاکل شوی", W / 2, (top + bottom) / 2, "center", "rgba(255,255,255,0.7)"); return; }

    var avail = bottom - top, HU = 0.8, GAP = 26, MAX = 118;
    var gaps = fx.length && cities.length ? GAP : 0;
    function calc(cols) {
      var u = (fx.length ? fx.length + HU : 0) + (cities.length ? Math.ceil(cities.length / cols) + HU : 0);
      return Math.min(MAX, (avail - gaps) / u);
    }
    var cols = 1, rowH = calc(1);
    if (cities.length > 1 && rowH < 84) { cols = 2; rowH = calc(2); }
    var used = (fx.length ? fx.length + HU : 0) * rowH + (cities.length ? (Math.ceil(cities.length / cols) + HU) * rowH : 0) + gaps;
    y = top + Math.max(0, (avail - used) / 2);
    var cw = W - 2 * P, ch = rowH * 0.84, rad = Math.min(20, rowH * 0.26), hh = rowH * HU;
    var npx = Math.min(46, rowH * 0.44), tpx2 = Math.min(40, rowH * 0.38);

    if (fx.length) {
      var colW = Math.min(230, cw * 0.22), xBuy = P + colW * 1.5, xSell = P + colW * 0.5;
      var hpx = Math.min(34, hh * 0.55);
      font("700", hpx); text("د اسعارو نرخ", W - P - 6, y + hh / 2, "right", OR);
      var lab = Math.min(30, hh * 0.5);
      font("700", lab); text("پېر", xBuy, y + hh / 2, "center", "#fff"); text("پلور", xSell, y + hh / 2, "center", OR);
      y += hh;
      fx.forEach(function (x) {
        var v = fxVal(x.c), cy = y + rowH / 2;
        ctx.fillStyle = "rgba(255,255,255,0.07)"; rr(P, cy - ch / 2, cw, ch, rad); ctx.fill();
        ctx.strokeStyle = "rgba(32,176,192,0.2)"; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = OR; rr(W - P - 6, cy - ch * 0.3, 6, ch * 0.6, 3); ctx.fill();
        font("400", tpx2 * 1.05); text(x.f, W - P - 26, cy, "right", "#fff");
        var fw = ctx.measureText(x.f).width;
        font("700", tpx2); var nx = W - P - 40 - fw;
        text(x.n, nx, cy, "right", "#fff");
        if (x.u) { var w1 = ctx.measureText(x.n).width; font("400", tpx2 * 0.62); text("(" + dg(x.u) + ")", nx - w1 - 10, cy, "right", "rgba(255,255,255,0.65)"); }
        ctx.fillStyle = "rgba(0,0,0,0.18)"; rr(xSell - colW / 2 + 6, cy - ch * 0.36, colW * 2 - 12, ch * 0.72, rad * 0.7); ctx.fill();
        font("700", npx);
        text(dg(f2(v.buy)), xBuy, cy, "center", "#fff", "ltr");
        text(dg(f2(v.sell)), xSell, cy, "center", OR, "ltr");
        hits.push({ x: P, y: cy - ch / 2, w: cw, h: ch, id: "fx-" + x.c + "-buy" });
        y += rowH;
      });
      y += gaps;
    }
    if (cities.length) {
      var hp2 = Math.min(34, hh * 0.55);
      font("700", hp2); text(S.day ? "د سبا هوا" : "د نن هوا", W - P - 6, y + hh / 2, "right", OR);
      font("400", Math.min(26, hh * 0.45)); text(dg("لوړه / ټیټه °C"), P + 6, y + hh / 2, "left", "rgba(255,255,255,0.75)");
      y += hh;
      var gx = 18, cellW = (cw - gx * (cols - 1)) / cols;
      cities.forEach(function (i, n) {
        var col = n % cols, row = Math.floor(n / cols), right = W - P - col * (cellW + gx), left = right - cellW;
        var cy = y + row * rowH + rowH / 2, v = wxVal(i), cd = v.k ? COND[v.k] : ["·", "—"];
        ctx.fillStyle = "rgba(255,255,255,0.07)"; rr(left, cy - ch / 2, cellW, ch, rad); ctx.fill();
        ctx.strokeStyle = "rgba(32,176,192,0.2)"; ctx.lineWidth = 1.5; ctx.stroke();
        var ipx = Math.min(52, ch * 0.62);
        font("400", ipx); text(cd[0], right - 16 - ipx * 0.6, cy, "center", "#fff");
        var tx = right - 26 - ipx * 1.2, cpx = Math.min(40, rowH * 0.36);
        // temps
        font("700", npx * 0.95);
        var mx = v.max == null ? "—" : dg(Math.round(v.max)) + "°", mn = v.min == null ? "—" : dg(Math.round(v.min)) + "°";
        var mnW = ctx.measureText(mn).width, maxTempW;
        text(mn, left + 18, cy, "left", TEAL, "ltr");
        font("400", npx * 0.6); text("/", left + 18 + mnW + 10, cy, "left", "rgba(255,255,255,0.5)", "ltr");
        var sw = ctx.measureText("/").width; font("700", npx * 0.95);
        text(mx, left + 18 + mnW + 20 + sw, cy, "left", "#fff", "ltr");
        maxTempW = mnW + 20 + sw + ctx.measureText(mx).width + 30;
        var room = tx - (left + 18 + maxTempW);
        if (rowH >= 92) {
          font("700", cpx); text(CITY[i][0], tx, cy - ch * 0.17, "right", "#fff");
          font("400", cpx * 0.72); text(cd[1], tx, cy + ch * 0.22, "right", OR);
        } else {
          var px = fitFont(CITY[i][0], "700", cpx, room * 0.62);
          text(CITY[i][0], tx, cy, "right", "#fff");
          var w2 = ctx.measureText(CITY[i][0]).width;
          fitFont(cd[1], "400", px * 0.72, room - w2 - 12);
          text(cd[1], tx - w2 - 12, cy + 2, "right", OR);
        }
        hits.push({ x: left, y: cy - ch / 2, w: cellW, h: ch, id: "wx-" + i + "-max" });
      });
    }
  }

  // ---------- panel ----------
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function shown(n) { return n == null ? "" : (Math.round(n * 100) / 100).toFixed(2); }
  function numInput(id, val, edited, label, onset) {
    var i = el("input", "x-in" + (edited ? " is-edited" : ""));
    i.id = id; i.type = "text"; i.inputMode = "decimal"; i.value = val; i.setAttribute("aria-label", label);
    i.addEventListener("change", function () { onset(toNum(i.value)); });
    return i;
  }
  function check(on, label, cb) {
    var c = el("input"); c.type = "checkbox"; c.checked = !!on; c.setAttribute("aria-label", label);
    c.style.cssText = "width:20px;height:20px;accent-color:#F57220";
    c.addEventListener("change", function () { cb(c.checked); });
    return c;
  }
  function head(cols) { var h = el("div", "x-item x-head" + (cols.length > 5 ? " x-item--wx" : "")); cols.forEach(function (t) { h.appendChild(el("span", "", t)); }); return h; }
  function buildFx() {
    var L = $("fxList"); L.innerHTML = "";
    L.appendChild(head(["", "اسعار", "پېر", "پلور", ""]));
    CUR.forEach(function (x) {
      var v = fxVal(x.c), o = S.ov[x.c] || {}, r = el("div", "x-item");
      r.appendChild(check(S.fxOn[x.c], x.n, function (on) { S.fxOn[x.c] = on; commit(); }));
      var nm = el("span", "x-name", x.f + " " + x.n); if (x.u) nm.appendChild(el("small", "", x.u)); r.appendChild(nm);
      function set(field) { return function (n) { S.ov[x.c] = S.ov[x.c] || {}; if (n == null) delete S.ov[x.c][field]; else S.ov[x.c][field] = n; commit(true); }; }
      r.appendChild(numInput("fx-" + x.c + "-buy", shown(v.buy), o.buy != null, x.n + " پېر", set("buy")));
      r.appendChild(numInput("fx-" + x.c + "-sell", shown(v.sell), o.sell != null, x.n + " پلور", set("sell")));
      var b = el("button", "x-btn x-btn--sm", "اصلي"); b.type = "button";
      b.disabled = o.buy == null && o.sell == null;
      b.addEventListener("click", function () { delete S.ov[x.c]; commit(true); });
      r.appendChild(b); L.appendChild(r);
    });
  }
  function buildWx() {
    var L = $("wxList"); L.innerHTML = "";
    L.appendChild(head(["", "ښار", "حالت", "لوړه", "ټیټه", ""]));
    CITY.forEach(function (c, i) {
      var v = wxVal(i), key = i + "_" + S.day, o = S.wov[key] || {}, r = el("div", "x-item x-item--wx");
      r.appendChild(check(S.cityOn[i], c[0], function (on) { S.cityOn[i] = on; commit(); }));
      r.appendChild(el("span", "x-name", c[0]));
      var s = el("select", "x-in" + (o.k ? " is-edited" : "")); s.setAttribute("aria-label", c[0] + " حالت");
      if (!v.k) s.appendChild(el("option", "", "—"));
      Object.keys(COND).forEach(function (k) { var op = el("option", "", COND[k][0] + " " + COND[k][1]); op.value = k; if (k === v.k) op.selected = true; s.appendChild(op); });
      s.addEventListener("change", function () { S.wov[key] = S.wov[key] || {}; S.wov[key].k = s.value; commit(true); });
      r.appendChild(s);
      function set(field) { return function (n) { S.wov[key] = S.wov[key] || {}; if (n == null) delete S.wov[key][field]; else S.wov[key][field] = n; commit(true); }; }
      r.appendChild(numInput("wx-" + i + "-max", v.max == null ? "" : Math.round(v.max), o.max != null, c[0] + " لوړه", set("max")));
      r.appendChild(numInput("wx-" + i + "-min", v.min == null ? "" : Math.round(v.min), o.min != null, c[0] + " ټیټه", set("min")));
      var b = el("button", "x-btn x-btn--sm", "اصلي"); b.type = "button";
      b.disabled = !o.k && o.max == null && o.min == null;
      b.addEventListener("click", function () { delete S.wov[key]; commit(true); });
      r.appendChild(b); L.appendChild(r);
    });
  }
  function segs(id, val, cb) {
    var box = $(id);
    box.querySelectorAll("button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.v === String(val)));
      b.onclick = function () { cb(b.dataset.v); };
    });
  }
  function syncUI() {
    segs("typeSeg", S.type, function (v) { S.type = v; commit(); });
    segs("sizeSeg", S.size, function (v) { S.size = v; commit(); });
    segs("digitSeg", S.digits, function (v) { S.digits = v; commit(); });
    segs("daySeg", S.day, function (v) { S.day = +v; commit(true); });
    $("titleIn").value = S.titles[S.type] || "";
    $("solarCk").checked = S.solar; $("gregCk").checked = S.greg; $("logoCk").checked = S.logoOn;
    $("spreadIn").value = S.spread; $("sourceIn").value = S.source;
    $("fxGroup").hidden = S.type === "wx"; $("wxGroup").hidden = S.type === "fx";
  }
  function commit(rebuild) { save(); syncUI(); if (rebuild) { buildFx(); buildWx(); } draw(); }

  $("titleIn").addEventListener("input", function () { S.titles[S.type] = this.value; save(); draw(); });
  $("sourceIn").addEventListener("input", function () { S.source = this.value; save(); draw(); });
  $("spreadIn").addEventListener("change", function () { var n = toNum(this.value); S.spread = n == null ? 0 : n; commit(true); });
  $("solarCk").addEventListener("change", function () { S.solar = this.checked; commit(); });
  $("gregCk").addEventListener("change", function () { S.greg = this.checked; commit(); });
  $("logoCk").addEventListener("change", function () { S.logoOn = this.checked; commit(); });
  $("logoFile").addEventListener("change", function () {
    var f = this.files[0]; if (!f) return;
    readImage(f, 600, "image/png", function (im, url) { customLogo = im; S.logoOn = true; try { localStorage.setItem(KEY + "-logo", url); } catch (e) {} commit(); });
    this.value = "";
  });
  $("logoReset").addEventListener("click", function () { customLogo = null; try { localStorage.removeItem(KEY + "-logo"); } catch (e) {} draw(); });
  $("bgFile").addEventListener("change", function () {
    var f = this.files[0]; if (!f) return;
    readImage(f, 1600, "image/jpeg", function (im, url) { bgImg = im; try { localStorage.setItem(KEY + "-bg", url); } catch (e) {} draw(); });
    this.value = "";
  });
  $("bgReset").addEventListener("click", function () { bgImg = null; try { localStorage.removeItem(KEY + "-bg"); } catch (e) {} draw(); });

  cv.addEventListener("click", function (e) {
    var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * cv.width / r.width, y = (e.clientY - r.top) * cv.height / r.height;
    for (var i = 0; i < hits.length; i++) {
      var h = hits[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
        var inp = $(h.id); if (inp) { inp.scrollIntoView({ block: "center", behavior: "smooth" }); setTimeout(function () { inp.focus(); inp.select(); }, 350); }
        return;
      }
    }
  });

  // ---------- export ----------
  function fileName() { var d = new Date(); return "al-nibras-" + d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate() + ".png"; }
  $("dlBtn").addEventListener("click", function () {
    draw();
    cv.toBlob(function (blob) {
      if (!blob) return;
      var url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url; a.download = fileName(); document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    }, "image/png");
  });
  var canShare = typeof navigator.share === "function" && typeof navigator.canShare === "function" && !!window.File;
  try { canShare = canShare && navigator.canShare({ files: [new File([""], "a.png", { type: "image/png" })] }); } catch (e) { canShare = false; }
  if (!canShare) $("shareBtn").hidden = true, $("dlBtn").parentNode.style.gridTemplateColumns = "1fr 1.4fr";
  $("shareBtn").addEventListener("click", function () {
    if (typeof navigator.share !== "function") { $("dlBtn").click(); return; }
    draw();
    cv.toBlob(function (blob) {
      try {
        var file = new File([blob], fileName(), { type: "image/png" });
        var p = navigator.share({ files: [file], title: "النبراس" });
        if (p && p.catch) p.catch(function () {});
      } catch (e) { $("dlBtn").click(); }
    }, "image/png");
  });

  // ---------- fetching ----------
  var st = $("status");
  function status(msg, err) { st.textContent = msg; st.classList.toggle("is-err", !!err); }
  function getJSON(url) { return fetch(url, { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function fromRates(get) {
    var afn = get("AFN"); if (!afn) throw new Error("no AFN");
    var out = {};
    CUR.forEach(function (x) { var v = get(x.c); if (v) out[x.c] = afn / v * x.m; });
    return out;
  }
  function fetchRates() {
    return getJSON("https://open.er-api.com/v6/latest/USD")
      .then(function (j) { return fromRates(function (c) { return j.rates && j.rates[c]; }); })
      .catch(function () {
        var fb = function (u) { return getJSON(u).then(function (j) { return fromRates(function (c) { return j.usd && j.usd[c.toLowerCase()]; }); }); };
        return fb("https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json")
          .catch(function () { return fb("https://latest.currency-api.pages.dev/v1/currencies/usd.json"); });
      })
      .then(function (r) { S.rates = r; S.ratesAt = Date.now(); return true; });
  }
  function fetchWx() {
    var url = "https://api.open-meteo.com/v1/forecast?latitude=" + CITY.map(function (c) { return c[1]; }).join(",") +
      "&longitude=" + CITY.map(function (c) { return c[2]; }).join(",") +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Asia%2FKabul&forecast_days=2";
    return getJSON(url).then(function (j) {
      var arr = Array.isArray(j) ? j : [j];
      S.wx = arr.map(function (loc) {
        var d = loc.daily || {};
        return [0, 1].map(function (k) {
          return { k: d.weather_code ? wmo(d.weather_code[k]) : null, max: d.temperature_2m_max ? d.temperature_2m_max[k] : null, min: d.temperature_2m_min ? d.temperature_2m_min[k] : null };
        });
      });
      S.wxAt = Date.now(); return true;
    });
  }
  function refresh() {
    var btn = $("refreshBtn"); btn.disabled = true;
    status("د نرخونو او هوا د راوړلو په حال کې…");
    Promise.all([fetchRates().catch(function () { return false; }), fetchWx().catch(function () { return false; })]).then(function (r) {
      btn.disabled = false; save(); buildFx(); buildWx(); draw();
      var t = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kabul" });
      if (r[0] && r[1]) status("نرخونه او هوا تازه شول · " + dg(t));
      else if (!r[0] && !r[1]) status("انټرنېټ نشته — نرخونه لاسي ولیکئ", true);
      else status((r[0] ? "د هوا معلومات رانغلل" : "نرخونه رانغلل") + " — لاسي یې ولیکئ", true);
    });
  }
  $("refreshBtn").addEventListener("click", refresh);

  // ---------- start ----------
  syncUI(); buildFx(); buildWx(); draw();
  if (logoImg && !logoImg.complete) logoImg.addEventListener("load", draw);
  if (document.fonts) {
    Promise.all([document.fonts.load('700 40px "BahijJanna"'), document.fonts.load('400 40px "BahijJanna"')]).then(draw, draw);
    document.fonts.ready.then(draw);
  }
  refresh();
})();
