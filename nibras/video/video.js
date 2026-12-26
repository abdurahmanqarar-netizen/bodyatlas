/* Al-Nibras video news maker: state, captions and canvas drawing */
(function () {
  var OR = "#F57220", TE = "#20B0C0", D1 = "#003040", WH = "#ffffff";
  var F = '"Bahij Janna", Tahoma, "Segoe UI", sans-serif';

  var S = (window.NBS = {
    frame: "auto", autoFrame: "16:9", quality: 720,
    zoom: 1, panX: 0, panY: 0, _ex: 0, _ey: 0,
    text: "", headline: "", place: "", date: "", dateOn: true,
    capScale: 1, capPos: "bottom", headPos: "bottom", breaking: true, footer: true,
    logoOn: true, corner: "tr", logoScale: 1, logo: null,
    hasVideo: false, hasAudio: false, mixOrig: false,
    tokens: [], chunks: [], starts: [], scroll: 0, version: 0
  });

  /* ---------- digits and Afghan solar date ---------- */
  function fa(s) { return String(s).replace(/\d/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹"[d]; }); }
  function g2j(gy, gm, gd) {
    var gdm = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
    var gy2 = gm > 2 ? gy + 1 : gy;
    var days = 355666 + 365 * gy + ~~((gy2 + 3) / 4) - ~~((gy2 + 99) / 100) + ~~((gy2 + 399) / 400) + gd + gdm[gm - 1];
    var jy = -1595 + 33 * ~~(days / 12053); days %= 12053;
    jy += 4 * ~~(days / 1461); days %= 1461;
    if (days > 365) { jy += ~~((days - 1) / 365); days = (days - 1) % 365; }
    var jm, jd;
    if (days < 186) { jm = 1 + ~~(days / 31); jd = 1 + (days % 31); }
    else { jm = 7 + ~~((days - 186) / 30); jd = 1 + ((days - 186) % 30); }
    return [jy, jm, jd];
  }
  var MONTHS = ["حمل", "ثور", "جوزا", "سرطان", "اسد", "سنبله", "میزان", "عقرب", "قوس", "جدي", "دلو", "حوت"];
  function solarToday() {
    var d = new Date(), j = g2j(d.getFullYear(), d.getMonth() + 1, d.getDate());
    return fa(j[2]) + " " + MONTHS[j[1] - 1] + " " + fa(j[0]) + " ل";
  }

  /* ---------- text → tokens → caption chunks ---------- */
  var BREAK = /[.،؟!?؛;,۔:]["»”)]*$/;
  function tokenize(text) {
    var out = [], orange = false;
    String(text).replace(/\r/g, "").split("\n").forEach(function (line) {
      var words = line.split(/\s+/).filter(Boolean), added = false;
      words.forEach(function (w) {
        var on = orange || w.charAt(0) === "*";
        var n = (w.match(/\*/g) || []).length;
        if (n % 2) orange = !orange;
        var clean = w.replace(/\*/g, "");
        if (!clean) return;
        out.push({ t: clean, o: on, br: BREAK.test(clean), nl: false });
        added = true;
      });
      if (added) { out[out.length - 1].br = true; out[out.length - 1].nl = true; }
    });
    return out;
  }
  function makeChunks(tokens) {
    var segs = [], cur = [];
    tokens.forEach(function (t) { cur.push(t); if (t.br) { segs.push(cur); cur = []; } });
    if (cur.length) segs.push(cur);
    var chunks = [];
    segs.forEach(function (seg) {
      var n = Math.ceil(seg.length / 7);
      for (var k = 0; k < n; k++) {
        var a = Math.round((k * seg.length) / n), b = Math.round(((k + 1) * seg.length) / n);
        if (b > a) chunks.push(seg.slice(a, b));
      }
    });
    return chunks;
  }
  function weight(ch) {
    var w = 0;
    ch.forEach(function (t) { w += t.t.length + 1; });
    if (ch.length && ch[ch.length - 1].br) w += 2;
    return w;
  }
  function chunkText(ch) { return ch.map(function (t) { return t.t; }).join(" "); }

  /* times chunks i..n-1 proportionally across [from, D] */
  function retime(D, i, from) {
    var c = S.chunks, tot = 0, k;
    i = i || 0; from = from || 0;
    for (k = i; k < c.length; k++) tot += weight(c[k]);
    var acc = 0, span = Math.max(0, D - from);
    for (k = i; k < c.length; k++) { S.starts[k] = from + (tot ? (span * acc) / tot : 0); acc += weight(c[k]); }
    S.starts.length = c.length;
  }
  function setText(text, D) {
    var oldN = S.chunks.length;
    S.text = text;
    S.tokens = tokenize(text);
    S.chunks = makeChunks(S.tokens);
    S.version++;
    if (S.chunks.length !== oldN || S.starts.length !== S.chunks.length) window.NB.retime(D);
  }
  function chunkAt(t) {
    var idx = -1;
    for (var i = 0; i < S.starts.length; i++) { if (S.starts[i] <= t + 0.001) idx = i; else break; }
    return idx;
  }

  /* ---------- canvas helpers ---------- */
  function rr(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  function font(ctx, w, px) { ctx.font = w + " " + Math.round(px) + "px " + F; }
  function wrap(ctx, tokens, maxW, honorNl) {
    var sp = ctx.measureText(" ").width, lines = [], cur = [], cw = 0;
    tokens.forEach(function (tk, i) {
      var w = ctx.measureText(tk.t).width, it = { t: tk.t, o: tk.o, w: w, i: i };
      var nw = cur.length ? cw + sp + w : w;
      if (cur.length && nw > maxW) { lines.push({ items: cur, w: cw }); cur = [it]; cw = w; }
      else { cur.push(it); cw = nw; }
      if (honorNl && tk.nl) { lines.push({ items: cur, w: cw }); cur = []; cw = 0; }
    });
    if (cur.length) lines.push({ items: cur, w: cw });
    lines.sp = sp;
    return lines;
  }
  function drawItems(ctx, items, xRight, y, sp, upto) {
    var x = xRight;
    ctx.textAlign = "right";
    for (var k = 0; k < items.length; k++) {
      var it = items[k];
      if (upto != null && it.i >= upto) break;
      ctx.fillStyle = it.o ? OR : WH;
      ctx.fillText(it.t, x, y);
      x -= it.w + sp;
    }
  }
  var wrapCache = { key: "", lines: null };

  /* ---------- the frame ---------- */
  function draw(ctx, W, H, t, D, vid) {
    var u = Math.min(W, H) / 1080, m = 40 * u, gap = 18 * u;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.direction = "rtl";
    ctx.textBaseline = "middle";

    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#004050"); g.addColorStop(1, D1);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    if (vid && S.hasVideo && vid.readyState >= 2 && vid.videoWidth) {
      var vw = vid.videoWidth, vh = vid.videoHeight, sc = Math.max(W / vw, H / vh) * S.zoom;
      var dw = vw * sc, dh = vh * sc, ex = dw - W, ey = dh - H;
      S._ex = ex; S._ey = ey;
      ctx.drawImage(vid, -ex / 2 + (S.panX * ex) / 2, -ey / 2 + (S.panY * ey) / 2, dw, dh);
    } else if (!S.hasVideo) {
      var phC = "rgba(255,255,255,.55)";
      if (S.hasAudio) {
        var mS = 110 * u; NBI.draw(ctx, "mic", W / 2 - mS / 2, H * 0.4 - mS / 2, mS, phC, 1.6);
      } else {
        var vS = 96 * u; NBI.draw(ctx, "video", W / 2 - vS / 2, H * 0.4 - vS - 10 * u, vS, phC, 1.6);
        font(ctx, 700, 54 * u); ctx.fillStyle = phC; ctx.textAlign = "center";
        ctx.fillText("وېډيو انتخاب کړئ", W / 2, H * 0.4 + 36 * u);
      }
    }

    /* footer strip */
    var yBottom = H;
    if (S.footer) {
      var fh = 58 * u;
      ctx.fillStyle = "rgba(0,48,64,.9)"; ctx.fillRect(0, H - fh, W, fh);
      ctx.fillStyle = TE; ctx.fillRect(0, H - fh, W, 4 * u);
      var fy = H - fh / 2 + 2 * u;
      font(ctx, 400, 28 * u); ctx.fillStyle = WH; ctx.direction = "ltr"; ctx.textAlign = "left";
      ctx.fillText("@al_nibras", m, fy);
      ctx.direction = "rtl"; font(ctx, 700, 30 * u); ctx.textAlign = "right";
      ctx.fillText("النبراس", W - m, fy);
      yBottom = H - fh;
    }

    /* logo */
    var logo = S.logo, logoH = 0, logoTop = S.corner.charAt(0) === "t";
    if (S.logoOn && logo && logo.complete && logo.naturalWidth) {
      var box = 170 * u * S.logoScale, lr = logo.naturalWidth / logo.naturalHeight;
      var lw = lr >= 1 ? box : box * lr; logoH = lr >= 1 ? box / lr : box;
      var lx = S.corner.charAt(1) === "r" ? W - m - lw : m;
      var ly = logoTop ? m : yBottom - gap - logoH;
      ctx.drawImage(logo, lx, ly, lw, logoH);
    }

    /* meta chips: place and date */
    var top = m, metaH = 0, chips = [];
    if (S.place.trim()) chips.push({ t: S.place.trim(), icon: "map-pin" });
    if (S.dateOn && S.date.trim()) chips.push({ t: S.date.trim() });
    if (chips.length) {
      metaH = 56 * u;
      font(ctx, 400, 30 * u);
      var alignLeft = S.logoOn && logoH && S.corner === "tr";
      var cx = alignLeft ? m : W - m;
      var icS = 28 * u, icG = 10 * u;
      chips.forEach(function (c) {
        var tw = ctx.measureText(c.t).width, bw = tw + (c.icon ? icS + icG : 0);
        var cw = bw + 40 * u;
        var x0 = alignLeft ? cx : cx - cw;
        ctx.fillStyle = "rgba(0,48,64,.85)"; rr(ctx, x0, m, cw, metaH, 12 * u); ctx.fill();
        ctx.fillStyle = TE; ctx.fillRect(alignLeft ? x0 : x0 + cw - 5 * u, m + 10 * u, 5 * u, metaH - 20 * u);
        var bR = x0 + cw / 2 + bw / 2;
        if (c.icon) NBI.draw(ctx, c.icon, bR - icS, m + (metaH - icS) / 2, icS, TE, 2.2);
        ctx.fillStyle = WH; ctx.textAlign = "right"; ctx.fillText(c.t, bR - (c.icon ? icS + icG : 0), m + metaH / 2 + 2 * u);
        cx = alignLeft ? cx + cw + 12 * u : cx - cw - 12 * u;
      });
    }
    var topUsed = Math.max(metaH, logoTop ? logoH : 0);
    if (topUsed) top = m + topUsed + gap;

    var yb = yBottom - gap;
    if (!logoTop && logoH) yb -= logoH + gap;

    /* headline bar with breaking tag */
    var head = S.headline.trim();
    if (head || S.breaking) {
      var bh = 92 * u, bw = W - 2 * m, by;
      font(ctx, 700, 38 * u);
      var tagTxt = "تازه خبر", tagW = S.breaking ? ctx.measureText(tagTxt).width + 48 * u : 0;
      if (!head) bw = tagW;
      if (S.headPos === "top") { by = top; top += bh + gap; }
      else { by = yb - bh; yb = by - gap; }
      var bx = W - m - bw;
      ctx.save();
      rr(ctx, bx, by, bw, bh, 12 * u); ctx.clip();
      ctx.fillStyle = "rgba(0,48,64,.95)"; ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = OR; ctx.fillRect(bx, by + bh - 6 * u, bw, 6 * u);
      if (S.breaking) {
        ctx.fillStyle = OR; ctx.fillRect(W - m - tagW, by, tagW, bh);
        ctx.fillStyle = WH; ctx.textAlign = "center"; ctx.fillText(tagTxt, W - m - tagW / 2, by + bh / 2);
      } else {
        ctx.fillStyle = OR; ctx.fillRect(W - m - 12 * u, by, 12 * u, bh);
      }
      if (head) {
        var avail = bw - tagW - (S.breaking ? 0 : 12 * u) - 52 * u, hs = 46 * u;
        font(ctx, 700, hs);
        while (ctx.measureText(head).width > avail && hs > 26 * u) { hs -= 2 * u; font(ctx, 700, hs); }
        ctx.fillStyle = WH; ctx.textAlign = "right";
        ctx.fillText(head, W - m - Math.max(tagW, 12 * u) - 26 * u, by + bh / 2 - 2 * u);
      }
      ctx.restore();
    }

    /* captions */
    S.scrolling = false;
    if (!S.tokens.length) return;
    var fs = (W > H ? 52 : 58) * u * S.capScale;
    font(ctx, 700, fs);
    var lh = fs * 1.5, pad = 22 * u, padX = 36 * u, bar = 10 * u;

    function placeBox(h) {
      if (S.capPos === "top") return top;
      if (S.capPos === "middle") return Math.max(top, Math.min(yb - h, H / 2 - h / 2));
      return Math.max(top, yb - h);
    }

    if (S.hasAudio || S.capMode !== "word") {
      var ci = chunkAt(t);
      if (ci < 0) { S._ci = -1; return; }
      var alpha = 0.35 + 0.65 * Math.min(1, Math.max(0, t - S.starts[ci]) / 0.15), dy = 0;
      if (!S.hasAudio) {
        /* sentence mode: quick fade and slide-in on each change */
        var nowMs = performance.now();
        if (ci !== S._ci) { S._ci = ci; S._ct = nowMs; }
        var p = Math.min(1, (nowMs - S._ct) / 260), e = 1 - Math.pow(1 - p, 3);
        alpha = e; dy = (1 - e) * 18 * u;
        S.scrolling = p < 1;
      }
      var lines = wrap(ctx, S.chunks[ci], W * 0.84 - 2 * padX - bar, false);
      var maxW = 0; lines.forEach(function (l) { maxW = Math.max(maxW, l.w); });
      var boxW = maxW + 2 * padX + bar, boxH = lines.length * lh + 2 * pad;
      var x0 = (W - boxW) / 2, y0 = placeBox(boxH) + dy;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(0,48,64,.84)"; rr(ctx, x0, y0, boxW, boxH, 18 * u); ctx.fill();
      ctx.fillStyle = OR; rr(ctx, x0 + boxW - bar, y0, bar, boxH, bar / 2); ctx.fill();
      var cxm = x0 + (boxW - bar) / 2;
      lines.forEach(function (l, k) {
        drawItems(ctx, l.items, cxm + l.w / 2, y0 + pad + lh * k + lh / 2, lines.sp);
      });
      ctx.globalAlpha = 1;
      return;
    }

    /* no audio: typewriter reveal in a lower panel */
    var pw = W - 2 * m, inner = pw - 2 * padX - bar;
    var key = S.version + "|" + Math.round(fs) + "|" + Math.round(inner);
    if (wrapCache.key !== key) { wrapCache.key = key; wrapCache.lines = wrap(ctx, S.tokens, inner, true); }
    var all = wrapCache.lines, n = S.tokens.length;
    var maxLines = H > W ? 5 : 3, shown = Math.min(maxLines, all.length);
    var k = n;
    if (D > 0) {
      var tEnd = D - Math.min(1, D * 0.1);
      k = t >= tEnd ? n : Math.min(n, Math.floor((t / tEnd) * n) + 1);
    }
    var curLine = 0;
    for (var li = 0; li < all.length; li++) {
      var its = all[li].items;
      if (its.length && its[0].i < k) curLine = li;
    }
    var target = Math.max(0, curLine - maxLines + 1);
    if (Math.abs(target - S.scroll) > 1.5) S.scroll = target;
    else S.scroll += (target - S.scroll) * 0.18;
    if (Math.abs(target - S.scroll) < 0.01) S.scroll = target;
    S.scrolling = S.scroll !== target;

    var ph = shown * lh + 2 * pad, px = m, py = placeBox(ph);
    ctx.fillStyle = "rgba(0,48,64,.84)"; rr(ctx, px, py, pw, ph, 18 * u); ctx.fill();
    ctx.fillStyle = OR; rr(ctx, px + pw - bar, py, bar, ph, bar / 2); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.rect(px, py + pad * 0.5, pw, ph - pad); ctx.clip();
    var xr = px + pw - bar - padX;
    for (var j = 0; j < all.length; j++) {
      var yy = py + pad + (j - S.scroll) * lh + lh / 2;
      if (yy < py - lh || yy > py + ph + lh) continue;
      drawItems(ctx, all[j].items, xr, yy, all.sp, k);
    }
    ctx.restore();
  }

  window.NB = {
    S: S, fa: fa, solarToday: solarToday, setText: setText, retime: retime,
    chunkAt: chunkAt, chunkText: chunkText, draw: draw,
    dims: function () {
      var q = S.quality, r = S.frame === "auto" ? S.autoFrame : S.frame;
      if (r === "9:16") return [q, Math.round((q * 16) / 9)];
      if (r === "1:1") return [q, q];
      return [Math.round((q * 16) / 9), q];
    }
  };
})();
