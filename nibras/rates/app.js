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
    { c: "PKR", n: "پاکستاني کلدار", f: "🇵🇰", m: 1000, d: 1000, u: "1000 کلدار" },
    { c: "INR", n: "هندي کلدار", f: "🇮🇳", m: 1000, d: 1000, u: "1000 کلدار" },
    { c: "IRR", n: "ایراني تومان", f: "🇮🇷", m: 10000, d: 1000, u: "1000 تومان" },
    { c: "CNY", n: "چینایي یوان", f: "🇨🇳", m: 1 },
    { c: "TRY", n: "ترکي لیره", f: "🇹🇷", m: 1 }
  ];

  // ---------- vector icons (one definition, drawn on canvas and as inline SVG) ----------
  function f(n) { return Math.round(n * 100) / 100; }
  function circ(cx, cy, r) { return "M" + f(cx - r) + " " + f(cy) + "a" + f(r) + " " + f(r) + " 0 1 1 " + f(2 * r) + " 0a" + f(r) + " " + f(r) + " 0 1 1 " + f(-2 * r) + " 0z"; }
  function R(x, y, w, h) { return "M" + f(x) + " " + f(y) + "h" + f(w) + "v" + f(h) + "h" + f(-w) + "z"; }
  function rays(cx, cy, r1, r2, n) {
    var s = ""; n = n || 8;
    for (var i = 0; i < n; i++) { var a = i * 2 * Math.PI / n, c = Math.cos(a), sn = Math.sin(a); s += "M" + f(cx + c * r1) + " " + f(cy + sn * r1) + "L" + f(cx + c * r2) + " " + f(cy + sn * r2); }
    return s;
  }
  function star(cx, cy, r, rot) {
    var s = "", ri = r * 0.382;
    for (var i = 0; i < 10; i++) { var a = (rot || 0) - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? ri : r; s += (i ? "L" : "M") + f(cx + Math.cos(a) * q) + " " + f(cy + Math.sin(a) * q); }
    return s + "z";
  }
  function cloud(dx, dy, k) {
    k = k || 1;
    function C(cx, cy, r) { return circ(dx + cx * k, dy + cy * k, r * k); }
    return C(22, 40, 10) + C(34, 31, 13) + C(46, 40, 10) + R(dx + 22 * k, dy + 40 * k, 24 * k, 10 * k);
  }
  function drop(x, y) { return "M" + x + " " + (y - 6) + "Q" + (x + 5) + " " + (y + 1) + " " + (x + 4) + " " + (y + 3) + "A4 4 0 0 1 " + (x - 4) + " " + (y + 3) + "Q" + (x - 5) + " " + (y + 1) + " " + x + " " + (y - 6) + "Z"; }
  function flake(x, y) { return "M" + x + " " + (y - 5) + "V" + (y + 5) + "M" + (x - 4.33) + " " + (y - 2.5) + "L" + (x + 4.33) + " " + (y + 2.5) + "M" + (x - 4.33) + " " + (y + 2.5) + "L" + (x + 4.33) + " " + (y - 2.5); }
  var SUN = "#FFC21A", WHITE = "#EEF4F6", SHADE = "#A9BEC7", GREY = "#CFDAE0", SHADE2 = "#8AA1AB";
  function wxIcon(items) { return { vb: [64, 64], items: items }; }
  var WXI = {
    clear: wxIcon([{ d: rays(32, 32, 17, 25), s: SUN, w: 4 }, { d: circ(32, 32, 12), f: SUN }]),
    part: wxIcon([{ d: rays(22, 22, 13, 19), s: SUN, w: 3.5 }, { d: circ(22, 22, 9), f: SUN }, { d: cloud(6, 11, 0.85), f: SHADE }, { d: cloud(6, 8, 0.85), f: WHITE }]),
    cloud: wxIcon([{ d: cloud(-2, 1), f: SHADE }, { d: cloud(-2, -2), f: WHITE }]),
    fog: wxIcon([{ d: cloud(-2, -7), f: SHADE }, { d: cloud(-2, -10), f: "#DDE6EA" }, { d: "M12 47h40M18 54h34M12 61h28", s: "#B9CBD2", w: 4 }]),
    rain: wxIcon([{ d: cloud(-2, -7), f: SHADE2 }, { d: cloud(-2, -10), f: GREY }, { d: drop(22, 50) + drop(33, 55) + drop(44, 50), f: "#3FA9F5" }]),
    snow: wxIcon([{ d: cloud(-2, -7), f: SHADE2 }, { d: cloud(-2, -10), f: GREY }, { d: flake(22, 50) + flake(34, 57) + flake(46, 50), s: "#E6F6FF", w: 2.5 }]),
    storm: wxIcon([{ d: cloud(-2, -7), f: "#6F8791" }, { d: cloud(-2, -10), f: "#B7C6CD" }, { d: "M35 40L25 53h8l-4 10 13-15h-8l4-8z", f: "#FF9A1F" }])
  };
  WXI.mix = WXI.rain;
  // small chance-of-precipitation icons for the % line
  var UMBI = { vb: [16, 16], items: [{ d: "M1.5 8.5A6.5 6.5 0 0 1 14.5 8.5Z", f: "#3FA9F5" }, { d: "M8 2V1.2M8 8.5v4.3a1.6 1.6 0 0 1-3.2 0", s: "#3FA9F5", w: 1.6 }] };
  var FLAKEI = { vb: [16, 16], items: [{ d: flake(8, 8), s: "#E6F6FF", w: 1.8 }] };
  var FCLIP = "M6 0h48a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6V6a6 6 0 0 1 6-6z";
  function flag(items) { items.push({ d: FCLIP, s: "rgba(255,255,255,0.4)", w: 2 }); return { vb: [60, 40], clip: FCLIP, items: items }; }
  function tri(h, a, b, c, mid) { return [{ d: R(0, 0, 60, h), f: a }, { d: R(0, h, 60, 40 - 2 * h), f: mid || b }, { d: R(0, 40 - h, 60, h), f: c }]; }
  var usStripes = "", usStars = "", st13 = 40 / 13;
  for (var i0 = 0; i0 < 13; i0 += 2) usStripes += R(0, i0 * st13, 60, st13);
  for (var r0 = 0; r0 < 4; r0++) for (var c0 = 0; c0 < 5; c0++) usStars += circ(3.2 + c0 * 4.9 + (r0 % 2) * 1.6, 3 + r0 * 5, 0.95);
  var euStars = ""; for (var e0 = 0; e0 < 12; e0++) euStars += star(30 + 11 * Math.cos(e0 * Math.PI / 6), 20 + 11 * Math.sin(e0 * Math.PI / 6), 2.4);
  var FLAG = {
    USD: flag([{ d: R(0, 0, 60, 40), f: "#FFFFFF" }, { d: usStripes, f: "#B22234" }, { d: R(0, 0, 26, 7 * st13), f: "#3C3B6E" }, { d: usStars, f: "#FFFFFF" }]),
    EUR: flag([{ d: R(0, 0, 60, 40), f: "#003399" }, { d: euStars, f: "#FFCC00" }]),
    GBP: flag([{ d: R(0, 0, 60, 40), f: "#012169" }, { d: "M0 0L60 40M60 0L0 40", s: "#FFFFFF", w: 8 }, { d: "M0 0L60 40M60 0L0 40", s: "#C8102E", w: 2.6 },
      { d: "M30 0v40M0 20h60", s: "#FFFFFF", w: 12 }, { d: "M30 0v40M0 20h60", s: "#C8102E", w: 7 }]),
    AED: flag([{ d: R(0, 0, 60, 13.4), f: "#00732F" }, { d: R(0, 13.3, 60, 13.4), f: "#FFFFFF" }, { d: R(0, 26.6, 60, 13.4), f: "#000000" }, { d: R(0, 0, 16, 40), f: "#EF3340" }]),
    SAR: flag([{ d: R(0, 0, 60, 40), f: "#006C35" }, { d: "M14 15c3-4 5 3 8 0s5 3 8 0 5 3 8 0 5 3 8 0", s: "#FFFFFF", w: 2 },
      { d: "M15 27h28M43 24.5v5M15 27l-2 -2", s: "#FFFFFF", w: 2.2 }]),
    PKR: flag([{ d: R(0, 0, 60, 40), f: "#01411C" }, { d: R(0, 0, 15, 40), f: "#FFFFFF" }, { d: circ(38.5, 21, 10.5), f: "#FFFFFF" }, { d: circ(42, 18, 9), f: "#01411C" }, { d: star(45, 15, 3.6, 0.4), f: "#FFFFFF" }]),
    INR: flag(tri(13.34, "#FF9933", "#FFFFFF", "#138808").concat([{ d: circ(30, 20, 5), s: "#000080", w: 1.3 }, { d: rays(30, 20, 0, 5, 12), s: "#000080", w: 0.6 }])),
    IRR: flag(tri(13.34, "#239F40", "#FFFFFF", "#DA0000").concat([{ d: circ(30, 20, 3.8), s: "#DA0000", w: 1.4 }, { d: "M30 14.8v10.4", s: "#DA0000", w: 1.6 }])),
    CNY: flag([{ d: R(0, 0, 60, 40), f: "#EE1C25" }, { d: star(11, 11, 6.5) + star(21, 4.5, 2.1, 0.4) + star(25, 8.5, 2.1, 0.9) + star(25, 14.5, 2.1, 0) + star(21, 18.5, 2.1, 0.6), f: "#FFDE00" }]),
    TRY: flag([{ d: R(0, 0, 60, 40), f: "#E30A17" }, { d: circ(24, 20, 10), f: "#FFFFFF" }, { d: circ(26.6, 20, 8), f: "#E30A17" }, { d: star(36.6, 20, 3.8, -Math.PI / 2), f: "#FFFFFF" }])
  };
  function paintIcon(c, ic, x, y, h) {
    var k = h / ic.vb[1];
    c.save(); c.translate(x, y); c.scale(k, k);
    if (ic.clip) c.clip(new Path2D(ic.clip));
    c.lineCap = "round"; c.lineJoin = "round";
    ic.items.forEach(function (it) {
      var p = new Path2D(it.d);
      if (it.f) { c.fillStyle = it.f; c.fill(p); }
      if (it.s) { c.strokeStyle = it.s; c.lineWidth = it.w || 2; c.stroke(p); }
    });
    c.restore();
  }
  var NS = "http://www.w3.org/2000/svg", clipN = 0;
  function svgIcon(ic, h) {
    function mk(t) { return document.createElementNS(NS, t); }
    var s = mk("svg");
    s.setAttribute("viewBox", "0 0 " + ic.vb[0] + " " + ic.vb[1]);
    s.setAttribute("width", f(h * ic.vb[0] / ic.vb[1])); s.setAttribute("height", h);
    s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false"); s.setAttribute("class", "x-ico");
    var g = s;
    if (ic.clip) {
      var id = "x-clip-" + (++clipN), cp = mk("clipPath"), cpp = mk("path");
      cp.setAttribute("id", id); cpp.setAttribute("d", ic.clip); cp.appendChild(cpp); s.appendChild(cp);
      g = mk("g"); g.setAttribute("clip-path", "url(#" + id + ")"); s.appendChild(g);
    }
    ic.items.forEach(function (it) {
      var p = mk("path"); p.setAttribute("d", it.d); p.setAttribute("fill", it.f || "none");
      if (it.s) { p.setAttribute("stroke", it.s); p.setAttribute("stroke-width", it.w || 2); p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-linejoin", "round"); }
      g.appendChild(p);
    });
    return s;
  }
  var CITY = [
    ["کابل", 34.53, 69.17], ["کندهار", 31.61, 65.71], ["هرات", 34.35, 62.2], ["مزارشریف", 36.71, 67.11],
    ["جلال‌آباد", 34.43, 70.45], ["کندز", 36.73, 68.86], ["غزني", 33.55, 68.42], ["خوست", 33.34, 69.92],
    ["بامیان", 34.82, 67.83], ["فراه", 32.37, 62.12], ["بدخشان", 37.12, 70.58], ["هلمند", 31.59, 64.37]
  ];
  var COND = { clear: ["☀️", "صاف"], part: ["⛅", "نیمه وریځ"], cloud: ["☁️", "وریځ"], fog: ["🌫️", "لړه"], rain: ["🌧️", "باران"], mix: ["🌧️", "باران او واوره"], snow: ["🌨️", "واوره"], storm: ["⛈️", "تندر"] };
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
    logoOn: true, spread: 0.5, source: "", srcAuto: true, day: 0,
    rates: null, ratesAt: 0, sarai: null, saraiAt: 0, ov: {}, fxOn: {}, wx: null, wxAt: 0, wov: {}, cityOn: {},
    dDate: "", dWd: "", dSub: "د النبراس خبري اداره", hAdj: -1, dSize: "sq"
  };
  var OLD_SRC = "سرچینه: د نړیوال بازار نرخ", WX_SRC = "سرچینه: ECMWF، DWD او NOAA اټکل";
  CUR.forEach(function (x) { S.fxOn[x.c] = ["INR", "TRY"].indexOf(x.c) < 0; });
  CITY.forEach(function (x, i) { S.cityOn[i] = i < 8; });
  try {
    var stored = JSON.parse(localStorage.getItem(KEY) || "{}");
    if (stored.srcAuto == null) stored.srcAuto = !stored.source || stored.source === OLD_SRC;
    Object.assign(S, stored);
  } catch (e) {}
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
    var o = S.ov[c] || {}, sr = S.sarai && S.sarai[c] && S.sarai[c].buy != null ? S.sarai[c] : null;
    var base = sr ? sr.buy : (S.rates && S.rates[c] != null ? S.rates[c] : null);
    var buy = o.buy != null ? o.buy : base;
    var sell = o.sell != null ? o.sell : (sr && sr.sell != null ? sr.sell : (buy != null ? buy * (1 + (S.spread || 0) / 100) : null));
    return { buy: buy, sell: sell };
  }
  function wxVal(i) {
    var d = S.wx && S.wx[i] && S.wx[i][S.day] || {}, o = S.wov[i + "_" + S.day] || {};
    function pick(k) { return o[k] != null ? o[k] : (d[k] != null ? d[k] : null); }
    return { k: o.k || d.k || null, max: pick("max"), min: pick("min"), p: pick("p") };
  }
  function kabulTime(ms) {
    try { return new Date(ms).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kabul" }); } catch (e) { return ""; }
  }
  function autoSource() {
    if (!S.sarai || !S.saraiAt) return OLD_SRC;
    return "سرچینه: سرای شهزاده کابل (sarafi.af) · " + dg(kabulTime(S.saraiAt));
  }
  function fxSource() { return S.srcAuto ? autoSource() : S.source; }
  function ratesStale() { return !!(S.sarai && S.saraiAt && Date.now() - S.saraiAt > 864e5); }
  function pct(p) { var r = Math.round(p); return S.digits === "east" ? dg(r) + "٪" : r + "%"; }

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
  function glassCard(x, y, w, h, r) {
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, "rgba(255,255,255,0.15)"); g.addColorStop(0.5, "rgba(255,255,255,0.10)"); g.addColorStop(1, "rgba(255,255,255,0.08)");
    ctx.save(); ctx.shadowColor = "rgba(0,12,18,0.28)"; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
    rr(x, y, w, h, r); ctx.fillStyle = g; ctx.fill(); ctx.restore();
    ctx.save(); rr(x, y, w, h, r); ctx.clip();
    var hg = ctx.createLinearGradient(0, y, 0, y + h * 0.5);
    hg.addColorStop(0, "rgba(255,255,255,0.14)"); hg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = hg; ctx.fillRect(x, y, w, h * 0.5);
    ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(x + r, y + 1, w - 2 * r, 1.5);
    ctx.restore();
    rr(x, y, w, h, r); ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.lineWidth = 1.5; ctx.stroke();
  }
  function font(w, px) { ctx.font = w + " " + Math.round(px) + "px " + FONT; }
  function text(s, x, y, align, color, dir) {
    ctx.direction = dir || "rtl"; ctx.textAlign = align; ctx.fillStyle = color; ctx.fillText(s, x, y);
  }
  function fitFont(s, w, px, maxW) { font(w, px); while (px > 14 && ctx.measureText(s).width > maxW) { px -= 2; font(w, px); } return px; }

  // ---------- date poster (نېټه) ----------
  var HM = ["محرم الحرام", "صفر المظفر", "ربیع الاول", "ربیع الثاني", "جمادی الاولی", "جمادی الثانیه", "رجب المرجب", "شعبان المعظم", "رمضان المبارک", "شوال المکرم", "ذوالقعده", "ذوالحجه"];
  function east(n) { return String(n).replace(/[0-9]/g, function (d) { return EAST[d]; }); }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function todayISO() {
    var g; try { g = parts("en-US", new Date()); } catch (e) { var n = new Date(); g = { year: n.getFullYear(), month: n.getMonth() + 1, day: n.getDate() }; }
    return g.year + "-" + pad2(g.month) + "-" + pad2(g.day);
  }
  function hijriCivil(ms) {
    var jd = Math.floor(ms / 864e5) + 2440588, l = jd - 1948440 + 10632, n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    var j = Math.floor((10985 - l) / 5316) * Math.floor(50 * l / 17719) + Math.floor(l / 5670) * Math.floor(43 * l / 15238);
    l = l - Math.floor((30 - j) / 15) * Math.floor(17719 * j / 50) - Math.floor(j / 16) * Math.floor(15238 * j / 43) + 29;
    var m = Math.floor(24 * l / 709);
    return { year: 30 * n + j - 30, month: m, day: l - Math.floor(709 * m / 24) };
  }
  function dateInfo() {
    var iso = /^\d{4}-\d{2}-\d{2}$/.test(S.dDate) ? S.dDate : todayISO(), p = iso.split("-").map(Number);
    var ms = Date.UTC(p[0], p[1] - 1, p[2], 12), d = new Date(ms), j, h;
    try { j = parts("en-u-ca-persian", d); if (!j.year || j.year > 1700) throw 0; }
    catch (e) {
      var nr = Date.UTC(p[0], 2, 21, 12), y = p[0] - 621;
      if (ms < nr) { nr = Date.UTC(p[0] - 1, 2, 21, 12); y--; }
      var dd = Math.round((ms - nr) / 864e5), m = 0;
      while (m < 11 && dd >= (m < 6 ? 31 : 30)) { dd -= m < 6 ? 31 : 30; m++; }
      j = { year: y, month: m + 1, day: dd + 1 };
    }
    var hms = ms + (S.hAdj || 0) * 864e5;
    try { h = parts("en-u-ca-islamic-umalqura", new Date(hms)); if (!h.year || h.year > 1700 || !h.month) throw 0; }
    catch (e) { h = hijriCivil(hms); }
    return { iso: iso, wd: WD[d.getUTCDay()], g: { year: p[0], month: p[1], day: p[2] }, j: j, h: h };
  }

  function stripe(x, y, w, h, sk) {
    ctx.beginPath(); ctx.moveTo(x + sk, y); ctx.lineTo(x + w + sk, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath();
    ctx.fillStyle = OR; ctx.fill();
  }
  function outlineStar(cx, cy, r) {
    ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 1.6; ctx.lineJoin = "round";
    ctx.stroke(new Path2D(star(cx, cy, r)));
  }
  function navyCard(x, y, w, h, r) {
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, "#0d5566"); g.addColorStop(1, "#012a38");
    ctx.save(); ctx.shadowColor = "rgba(0,10,16,0.5)"; ctx.shadowBlur = 36; ctx.shadowOffsetY = 14;
    rr(x, y, w, h, r); ctx.fillStyle = g; ctx.fill(); ctx.restore();
    rr(x, y, w, h, r); ctx.strokeStyle = "rgba(32,176,192,0.25)"; ctx.lineWidth = 1.5; ctx.stroke();
  }
  var SOC = [
    { vb: [24, 24], items: [{ d: "M4 4h4.6l11.4 16h-4.6z", f: "#fff" }, { d: "M19.4 4l-6.5 7.3M11.2 12.9 4.6 20", s: "#fff", w: 1.8 }] },
    { vb: [24, 24], items: [{ d: "M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21z", f: "#fff" }] },
    { vb: [24, 24], items: [{ d: "M2.8 11.3 20.6 4.4c.8-.3 1.5.2 1.2 1.4l-3 14.2c-.2 1-.8 1.2-1.7.8l-4.6-3.4-2.2 2.1c-.3.3-.5.4-.9.4l.3-4.7 8.6-7.8c.4-.3-.1-.5-.6-.2L7 13.9l-4.6-1.4c-1-.3-1-1 .4-1.2z", f: "#fff" }] },
    { vb: [24, 24], items: [{ d: "M2.5 8.5a3.2 3.2 0 0 1 3.2-3.2h12.6a3.2 3.2 0 0 1 3.2 3.2v7a3.2 3.2 0 0 1-3.2 3.2H5.7a3.2 3.2 0 0 1-3.2-3.2z", f: "#fff" }, { d: "M10 8.8v6.4l5.4-3.2z", f: "#003040" }] }
  ];

  function drawDate() {
    var sz = SIZES[S.dSize] || SIZES.sq, W = sz[0], H = sz[1];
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
    var glow = ctx.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, W * 0.6);
    glow.addColorStop(0, "rgba(32,176,192,0.14)"); glow.addColorStop(1, "rgba(32,176,192,0)");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

    var D = dateInfo(), oy = (H - 1080) / 2, top = Math.max(0, oy * 0.55);
    // logo and subtitle
    var logo = customLogo || logoImg, sy = top + 120;
    if (S.logoOn && logo && logo.complete && logo.naturalWidth) {
      var lh = 150, lw = lh * logo.naturalWidth / logo.naturalHeight;
      if (lw > 340) { lw = 340; lh = lw * logo.naturalHeight / logo.naturalWidth; }
      ctx.drawImage(logo, (W - lw) / 2, top + 50, lw, lh);
      sy = top + 50 + lh + 34;
    }
    if (S.dSub) { fitFont(S.dSub, "400", 32, W - 200); text(S.dSub, W / 2, sy, "center", "rgba(255,255,255,0.9)"); }

    ctx.save(); ctx.translate(0, oy);
    // weekday card with brackets, stars and orange stripes
    var cx = 240, cyy = 310, cw = 600, chh = 130;
    ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx, cyy + 30); ctx.lineTo(166, cyy + 30); ctx.lineTo(166, cyy + 100); ctx.lineTo(cx, cyy + 100); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + cw, cyy + 30); ctx.lineTo(914, cyy + 30); ctx.lineTo(914, cyy + 100); ctx.lineTo(cx + cw, cyy + 100); ctx.stroke();
    outlineStar(216, cyy + 100, 9); outlineStar(864, cyy + 100, 9);
    navyCard(cx, cyy, cw, chh, 16);
    stripe(486, cyy - 16, 110, 30, 22);
    stripe(470, cyy + chh - 14, 104, 30, 22);
    var wd = S.dWd || D.wd;
    fitFont(wd, "700", 86, cw - 80); text(wd, W / 2, cyy + chh / 2 + 4, "center", "#fff");
    hits.push({ x: cx, y: cyy + oy, w: cw, h: chh, id: "dWdIn" });

    // three date cards, right to left: solar, lunar, gregorian
    var mg = 82, gap = 78, w = (W - 2 * mg - 2 * gap) / 3, y0 = 520, h = 340, band = 54;
    var cards = [
      { lab: "لمریز", day: east(D.j.day), dayC: "#fff", yr: east(D.j.year), mon: SM[D.j.month - 1], monC: OR, id: "dDateIn" },
      { lab: "سپوږمیز", day: east(D.h.day), dayC: OR, yr: east(D.h.year), mon: HM[D.h.month - 1] || "", monC: "#fff", id: "hijSeg" },
      { lab: "زېږدیز", day: String(D.g.day), dayC: "#fff", yr: String(D.g.year), mon: GM[D.g.month - 1], monC: OR, id: "dDateIn", ltr: true }
    ];
    cards.forEach(function (c, i) {
      var x = W - mg - w - i * (w + gap);
      navyCard(x, y0, w, h, 26);
      ctx.save(); rr(x, y0, w, h, 26); ctx.clip();
      ctx.fillStyle = "rgba(255,255,255,0.22)"; ctx.fillRect(x, y0 + h - band, w, band);
      ctx.fillStyle = "rgba(255,255,255,0.3)"; ctx.fillRect(x, y0 + h - band, w, 1.5);
      ctx.restore();
      var pw = 124, ph = 40;
      ctx.save(); ctx.shadowColor = "rgba(245,114,32,0.35)"; ctx.shadowBlur = 12; ctx.shadowOffsetY = 3;
      rr(x + (w - pw) / 2, y0 + 30, pw, ph, 8); ctx.fillStyle = OR; ctx.fill(); ctx.restore();
      font("700", 26); text(c.lab, x + w / 2, y0 + 30 + ph / 2 + 2, "center", "#fff");
      font("700", 112); text(c.day, x + w / 2, y0 + 150, "center", c.dayC, c.ltr ? "ltr" : "rtl");
      font("700", 40); text(c.yr, x + w / 2, y0 + 240, "center", "#fff", c.ltr ? "ltr" : "rtl");
      fitFont(c.mon, "700", 30, w - 24); text(c.mon, x + w / 2, y0 + h - band / 2 + 2, "center", c.monC);
      hits.push({ x: x, y: y0 + oy, w: w, h: h, id: c.id });
    });
    ctx.restore();

    // social row
    var fy = H - Math.max(56, oy * 0.55 + 56), isz = 34, ig = 10;
    font("700", 30); var nW = ctx.measureText("النبراس").width;
    font("400", 28); var hW = ctx.measureText("@al_nibras").width;
    var tot = SOC.length * isz + (SOC.length - 1) * ig + 24 + hW + 40 + nW, sx = (W - tot) / 2;
    SOC.forEach(function (ic) {
      rr(sx, fy - isz / 2, isz, isz, 8); ctx.fillStyle = "rgba(32,176,192,0.3)"; ctx.fill();
      paintIcon(ctx, ic, sx + 5, fy - isz / 2 + 5, isz - 10);
      sx += isz + ig;
    });
    sx += 24 - ig;
    text("@al_nibras", sx, fy + 1, "left", "#fff", "ltr"); sx += hW + 20;
    ctx.fillStyle = "rgba(255,255,255,0.4)"; ctx.fillRect(sx - 1, fy - 14, 2, 28); sx += 20;
    font("700", 30); text("النبراس", sx, fy + 1, "left", OR, "ltr");
  }

  function draw() {
    if (S.type === "date") { drawDate(); return; }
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
    var srcs = [];
    if (fx.length && fxSource()) srcs.push(fxSource());
    if (cities.length) srcs.push(WX_SRC);
    if (srcs.length) {
      var sl = srcs.join("  •  ");
      fitFont(sl, "400", 24, W - 2 * P); text(sl, W / 2, bottom + 8, "center", "rgba(255,255,255,0.6)");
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
        var mnW = ctx.measureText(mn).width, maxTempW, hasP = v.p != null, ty = hasP ? cy - ch * 0.13 : cy;
        text(mn, left + 18, ty, "left", TEAL, "ltr");
        font("400", npx * 0.6); text("/", left + 18 + mnW + 10, ty, "left", "rgba(255,255,255,0.5)", "ltr");
        var sw = ctx.measureText("/").width; font("700", npx * 0.95);
        text(mx, left + 18 + mnW + 20 + sw, ty, "left", "#fff", "ltr");
        if (hasP) {
          var ppx = Math.max(13, Math.min(24, ch * 0.24)), py = cy + ch * 0.27;
          paintIcon(ctx, v.k === "snow" ? FLAKEI : UMBI, left + 18, py - ppx * 0.55, ppx);
          font("400", ppx); text(pct(v.p), left + 24 + ppx, py, "left", "rgba(255,255,255,0.82)", "ltr");
          font("700", npx * 0.95);
        }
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
    c.className = "x-switch x-switch--sm";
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
      var nm = el("span", "x-name"); nm.appendChild(svgIcon(FLAG[x.c], 16)); nm.appendChild(el("span", "", x.n)); if (x.u) nm.appendChild(el("small", "", x.u)); r.appendChild(nm);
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
    L.appendChild(head(["", "ښار", "حالت", "لوړه", "ټیټه", "٪", ""]));
    CITY.forEach(function (c, i) {
      var v = wxVal(i), key = i + "_" + S.day, o = S.wov[key] || {}, r = el("div", "x-item x-item--wx");
      r.appendChild(check(S.cityOn[i], c[0], function (on) { S.cityOn[i] = on; commit(); }));
      var wn = el("span", "x-name");
      if (v.k && WXI[v.k]) wn.appendChild(svgIcon(WXI[v.k], 24)); else wn.appendChild(el("span", "x-ico-blank"));
      wn.appendChild(el("span", "", c[0])); r.appendChild(wn);
      var s = el("select", "x-in" + (o.k ? " is-edited" : "")); s.setAttribute("aria-label", c[0] + " حالت");
      if (!v.k) s.appendChild(el("option", "", "—"));
      Object.keys(COND).forEach(function (k) { var op = el("option", "", COND[k][1]); op.value = k; if (k === v.k) op.selected = true; s.appendChild(op); });
      s.addEventListener("change", function () { S.wov[key] = S.wov[key] || {}; S.wov[key].k = s.value; commit(true); });
      r.appendChild(s);
      function set(field) { return function (n) { S.wov[key] = S.wov[key] || {}; if (n == null) delete S.wov[key][field]; else S.wov[key][field] = n; commit(true); }; }
      r.appendChild(numInput("wx-" + i + "-max", v.max == null ? "" : Math.round(v.max), o.max != null, c[0] + " لوړه", set("max")));
      r.appendChild(numInput("wx-" + i + "-min", v.min == null ? "" : Math.round(v.min), o.min != null, c[0] + " ټیټه", set("min")));
      r.appendChild(numInput("wx-" + i + "-p", v.p == null ? "" : Math.round(v.p), o.p != null, c[0] + " د باران/واورې چانس ٪", function (n) {
        set("p")(n == null ? null : Math.max(0, Math.min(100, n)));
      }));
      var b = el("button", "x-btn x-btn--sm", "اصلي"); b.type = "button";
      b.disabled = !o.k && o.max == null && o.min == null && o.p == null;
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
    var isDate = S.type === "date";
    segs("sizeSeg", isDate ? S.dSize : S.size, function (v) { if (S.type === "date") S.dSize = v; else S.size = v; commit(); });
    segs("hijSeg", S.hAdj || 0, function (v) { S.hAdj = +v; commit(); });
    $("dateGroup").hidden = !isDate; $("titleGroup").hidden = isDate;
    if (isDate) {
      var di = dateInfo();
      if (document.activeElement !== $("dDateIn")) $("dDateIn").value = di.iso;
      $("dWdIn").placeholder = di.wd + " (پخپله)";
      if (document.activeElement !== $("dWdIn")) $("dWdIn").value = S.dWd || "";
      if (document.activeElement !== $("dSubIn")) $("dSubIn").value = S.dSub || "";
    }
    segs("digitSeg", S.digits, function (v) { S.digits = v; commit(); });
    segs("daySeg", S.day, function (v) { S.day = +v; commit(true); });
    $("titleIn").value = S.titles[S.type] || "";
    $("solarCk").checked = S.solar; $("gregCk").checked = S.greg; $("logoCk").checked = S.logoOn;
    $("spreadIn").value = S.spread;
    if (document.activeElement !== $("sourceIn")) $("sourceIn").value = fxSource();
    $("staleNote").hidden = !ratesStale();
    $("fxGroup").hidden = S.type === "wx" || isDate; $("wxGroup").hidden = S.type === "fx" || isDate;
  }
  function commit(rebuild) { save(); syncUI(); if (rebuild) { buildFx(); buildWx(); } draw(); }

  $("titleIn").addEventListener("input", function () { S.titles[S.type] = this.value; save(); draw(); });
  $("sourceIn").addEventListener("input", function () { S.source = this.value; S.srcAuto = !this.value.trim(); save(); draw(); });
  $("sourceIn").addEventListener("change", function () { if (S.srcAuto) this.value = autoSource(); });
  $("spreadIn").addEventListener("change", function () { var n = toNum(this.value); S.spread = n == null ? 0 : n; commit(true); });
  $("solarCk").addEventListener("change", function () { S.solar = this.checked; commit(); });
  $("gregCk").addEventListener("change", function () { S.greg = this.checked; commit(); });
  $("logoCk").addEventListener("change", function () { S.logoOn = this.checked; commit(); });
  $("dDateIn").addEventListener("change", function () {
    var v = this.value; S.dDate = !v || v === todayISO() ? "" : v; S.dWd = ""; commit();
  });
  $("dTodayBtn").addEventListener("click", function () { S.dDate = ""; S.dWd = ""; commit(); });
  $("dWdIn").addEventListener("input", function () { S.dWd = this.value.trim(); save(); draw(); });
  $("dSubIn").addEventListener("input", function () { S.dSub = this.value; save(); draw(); });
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
        var inp = $(h.id); if (inp) { inp.scrollIntoView({ block: "center", behavior: "smooth" }); setTimeout(function () { if (inp.focus) inp.focus(); if (inp.select) inp.select(); }, 350); }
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
  // Kabul Sarai Shahzada (sarafi.af), refreshed on the site every 30 min
  function perOf(per, x) {
    var n = typeof per === "number" ? per : parseFloat(String(per == null ? "" : per).replace(/[^0-9.]/g, ""));
    return n > 0 ? n : (x.d || 1);
  }
  // rates.json lives beside the published site; static artifact/preview hosts (S3) don't carry it
  var HAS_DATA = !/amazonaws\.com$/i.test(location.hostname) && location.protocol !== "file:";
  function fetchSarai() {
    if (!HAS_DATA) return Promise.reject(new Error("no data folder on this host"));
    return getJSON("../data/rates.json").then(function (j) {
      var s = (j && j.sarai) || {}, out = {}, n = 0;
      CUR.forEach(function (x) {
        var r = s[x.c]; if (!r) return;
        var b = toNum(r.buy == null ? "" : r.buy), se = toNum(r.sell == null ? "" : r.sell);
        if (b == null || b <= 0) return;
        var k = (x.d || 1) / perOf(r.per, x);
        out[x.c] = { buy: b * k, sell: se != null && se > 0 ? se * k : null };
        n++;
      });
      if (!n) throw new Error("no sarai rates");
      S.sarai = out; S.saraiAt = Date.parse(j.updated) || Date.now();
      return true;
    });
  }
  function fetchRates() {
    return Promise.all([fetchSarai().catch(function () { return false; }), fetchCalc().catch(function () { return false; })])
      .then(function (r) { if (!r[0] && !r[1]) throw new Error("no rates"); return true; });
  }
  function fetchCalc() {
    return getJSON("https://open.er-api.com/v6/latest/USD")
      .then(function (j) { return fromRates(function (c) { return j.rates && j.rates[c]; }); })
      .catch(function () {
        var fb = function (u) { return getJSON(u).then(function (j) { return fromRates(function (c) { return j.usd && j.usd[c.toLowerCase()]; }); }); };
        return fb("https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json")
          .catch(function () { return fb("https://latest.currency-api.pages.dev/v1/currencies/usd.json"); });
      })
      .then(function (r) { S.rates = r; S.ratesAt = Date.now(); return true; });
  }
  // multi-model ensemble: median temps/precip/snow, mean chance, rule-based icon
  var MODELS = ["ecmwf_ifs025", "icon_seamless", "gfs_seamless"];
  function vals(a) { return a.filter(function (v) { return v != null && isFinite(v); }); }
  function median(a) {
    a = vals(a).sort(function (x, y) { return x - y; }); var n = a.length;
    return !n ? null : n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2;
  }
  function mean(a) { a = vals(a); return a.length ? a.reduce(function (s, v) { return s + v; }, 0) / a.length : null; }
  function series(d, v, k) {
    var out = MODELS.map(function (m) { var a = d[v + "_" + m]; return a ? a[k] : null; });
    if (!vals(out).length && d[v]) out = [d[v][k]];
    return out;
  }
  function cover(c) {
    if (c == null) return "cloud";
    if (c <= 1) return "clear"; if (c === 2) return "part"; if (c === 45 || c === 48) return "fog";
    return "cloud";
  }
  // hours of the day that matter: today = from now to 21:00, tomorrow = 06:00-21:00 (Kabul)
  function kabulHour() { return +new Date().toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Kabul" }) % 24; }
  function winSeries(h, v, k, agg) {
    if (!h || !h.time) return [null];
    var from = k === 0 ? Math.max(6, kabulHour()) : 6, to = 21;
    return MODELS.map(function (m) {
      var a = h[v + "_" + m] || (m === MODELS[0] ? h[v] : null); if (!a) return null;
      var acc = null;
      for (var i = k * 24 + from; i <= k * 24 + to && i < a.length; i++) {
        var x = a[i]; if (x == null || !isFinite(x)) continue;
        acc = acc == null ? x : agg === "max" ? Math.max(acc, x) : acc + x;
      }
      return acc;
    });
  }
  function decide(d, k, h) {
    var mx = median(series(d, "temperature_2m_max", k)), mn = median(series(d, "temperature_2m_min", k));
    var prs = winSeries(h, "precipitation", k, "sum"), sns = winSeries(h, "snowfall", k, "sum");
    var pr = median(prs), sn = median(sns);
    var pps = vals(winSeries(h, "precipitation_probability", k, "max"));
    var pp = pps.length ? median(pps) : mean(series(d, "precipitation_probability_max", k));
    if (pr == null) pr = median(series(d, "precipitation_sum", k));
    if (sn == null) sn = median(series(d, "snowfall_sum", k));
    var wetModels = vals(prs).filter(function (x) { return x >= 1; }).length;
    var codes = vals(series(d, "weather_code", k)).sort(function (x, y) { return x - y; });
    var mid = codes.length ? codes[Math.floor((codes.length - 1) / 2)] : null, kk;
    var wet = pr != null && pr >= 1 && wetModels >= 2 && (pp == null || pp >= 50);
    if (pr == null && pp == null) kk = mid == null ? null : wmo(mid);
    else if (!wet) kk = cover(mid >= 51 ? 3 : mid);
    else if (codes.filter(function (c) { return c >= 95; }).length >= 2) kk = "storm";
    else if (sn != null && sn >= 0.5 && mx != null && mx <= 6) kk = "snow";
    else if (sn != null && sn > 0.2 && mx != null && mx <= 9) kk = "mix";
    else kk = "rain";
    if (!wet && pp != null) pp = Math.min(pp, 30);
    return { k: kk, max: mx, min: mn, p: pp == null ? null : Math.round(pp) };
  }
  function fetchWx() {
    var url = "https://api.open-meteo.com/v1/forecast?latitude=" + CITY.map(function (c) { return c[1]; }).join(",") +
      "&longitude=" + CITY.map(function (c) { return c[2]; }).join(",") +
      "&models=" + MODELS.join(",") +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,snowfall_sum,rain_sum" +
      "&hourly=precipitation,precipitation_probability,snowfall" +
      "&timezone=Asia%2FKabul&forecast_days=2";
    return getJSON(url).then(function (j) {
      var arr = Array.isArray(j) ? j : [j];
      S.wx = arr.map(function (loc) {
        var d = loc.daily || {};
        var h = loc.hourly || null;
        return [0, 1].map(function (k) { return decide(d, k, h); });
      });
      S.wxAt = Date.now(); return true;
    });
  }
  function refresh() {
    var btn = $("refreshBtn"); btn.disabled = true;
    status("د نرخونو او هوا د راوړلو په حال کې…");
    Promise.all([fetchRates().catch(function () { return false; }), fetchWx().catch(function () { return false; })]).then(function (r) {
      btn.disabled = false; save(); syncUI(); buildFx(); buildWx(); draw();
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
