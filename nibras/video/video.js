/* Al-Nibras video news maker: state, captions and canvas drawing */
(function () {
  var OR = "#F57220", TE = "#20B0C0", D1 = "#003040", WH = "#ffffff";
  var F = '"Bahij Janna", Tahoma, "Segoe UI", sans-serif';

  var S = (window.NBS = {
    frame: "auto", autoFrame: "16:9", quality: 720,
    zoom: 1, panX: 0, panY: 0, _ex: 0, _ey: 0,
    text: "", headline: "", place: "", date: "", dateOn: true,
    capScale: 1, capPos: "bottom", headPos: "bottom",
    capStyle: "classic", capAlign: null, capX: null, capY: null, anim: "slide", animSpeed: "normal", _capRect: null, breaking: true, footer: true,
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

  /* ---------- caption styles and animation ---------- */
  var ST = {
    classic: { box: "rgba(0,48,64,.84)", r: 18, bar: true, ink: WH, hi: OR },
    outline: { ink: WH, hi: OR, stroke: "rgba(0,0,0,.92)", sw: 0.16, shadow: true },
    yellow: { ink: "#FFD60A", hi: WH, stroke: "#000000", sw: 0.18 },
    pill: { box: OR, pill: true, ink: WH, hi: D1 },
    glass: { box: "rgba(0,64,80,.34)", r: 24, glass: true, ink: WH, hi: OR },
    strip: { box: "rgba(0,40,54,.93)", full: true, edge: true, ink: WH, hi: OR },
    karaoke: { box: "rgba(0,0,0,.5)", r: 16, ink: WH, hi: WH, kar: true }
  };
  var HAS_FILTER = (function () { try { var c = document.createElement("canvas").getContext("2d"); return !!c && "filter" in c; } catch (e) { return false; } })();
  var SPEED = { fast: 0.6, normal: 1, slow: 1.8 };
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(p) { return 1 - Math.pow(1 - p, 3); }
  function back(p) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); }

  function capBox(ctx, st, x, y, w, h, u, bar) {
    if (!st.box) return;
    var r = st.pill ? h / 2 : st.full ? 0 : st.r * u;
    if (st.glass) {
      if (HAS_FILTER) {
        ctx.save(); rr(ctx, x, y, w, h, r); ctx.clip();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.filter = "blur(" + Math.max(2, Math.round(16 * u)) + "px)";
        ctx.drawImage(ctx.canvas, 0, 0);
        ctx.restore();
      }
      ctx.fillStyle = st.box; rr(ctx, x, y, w, h, r); ctx.fill();
      var gg = ctx.createLinearGradient(0, y, 0, y + h);
      gg.addColorStop(0, "rgba(255,255,255,.24)"); gg.addColorStop(1, "rgba(255,255,255,.06)");
      ctx.fillStyle = gg; rr(ctx, x, y, w, h, r); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.42)"; ctx.lineWidth = Math.max(1, 1.6 * u); rr(ctx, x, y, w, h, r); ctx.stroke();
      return;
    }
    ctx.fillStyle = st.box; rr(ctx, x, y, w, h, r); ctx.fill();
    if (st.bar) { ctx.fillStyle = OR; rr(ctx, x + w - bar, y, bar, h, bar / 2); ctx.fill(); }
    if (st.edge) { ctx.fillStyle = OR; ctx.fillRect(x, y, w, 6 * u); }
  }
  function capWord(ctx, st, txt, x, y, fs, color) {
    if (st.stroke) {
      ctx.lineJoin = "round"; ctx.miterLimit = 2; ctx.lineWidth = fs * st.sw; ctx.strokeStyle = st.stroke;
      if (st.shadow) { ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = fs * 0.25; ctx.shadowOffsetY = fs * 0.06; }
      ctx.strokeText(txt, x, y);
      ctx.shadowColor = "rgba(0,0,0,0)"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    }
    ctx.fillStyle = color; ctx.fillText(txt, x, y);
  }
  /* vis(it) → false hides a word; {t, a, s, c} changes its text, alpha, scale, color */
  function capLines(ctx, lines, st, fs, align, inL, inR, y0, lh, vis) {
    ctx.textAlign = "right";
    lines.forEach(function (l, k) {
      var x = align === "right" ? inR : align === "left" ? inL + l.w : (inL + inR) / 2 + l.w / 2;
      var y = y0 + lh * k + lh / 2;
      l.items.forEach(function (it) {
        var v = vis ? vis(it) : null;
        if (v !== false) {
          var col = v && v.c ? v.c : it.o ? st.hi : st.ink;
          var txt = v && v.t != null ? v.t : it.t;
          if (v && (v.s != null || v.a != null)) {
            ctx.save();
            ctx.globalAlpha *= v.a == null ? 1 : v.a;
            if (v.s != null && v.s !== 1) { ctx.translate(x - it.w / 2, y); ctx.scale(v.s, v.s); capWord(ctx, st, txt, it.w / 2, 0, fs, col); }
            else capWord(ctx, st, txt, x, y, fs, col);
            ctx.restore();
          } else capWord(ctx, st, txt, x, y, fs, col);
        }
        x -= it.w + lines.sp;
      });
    });
  }

  /* small sample for the style chips */
  var SAMPLE = null;
  function capPreview(c, W, H, key) {
    var st = ST[key] || ST.classic, u = H / 330;
    if (!SAMPLE) SAMPLE = { a: tokenize("دا *تازه* خبر دی"), k: tokenize("دا تازه خبر دی") };
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.direction = "rtl"; c.textBaseline = "middle";
    var g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#2a6f7c"); g.addColorStop(0.55, "#0d4656"); g.addColorStop(1, "#5a3a2a");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = "rgba(255,255,255,.18)"; c.beginPath(); c.arc(W * 0.25, H * 0.3, H * 0.22, 0, 7); c.fill();
    var fs = 50 * u, pad = 16 * u, padX = 26 * u, bar = st.bar ? 9 * u : 0, lh = fs * 1.45;
    font(c, 700, fs);
    var toks = st.kar ? SAMPLE.k : SAMPLE.a;
    var lines = wrap(c, toks, W * 0.9 - 2 * padX - bar, false);
    var mw = 0; lines.forEach(function (l) { mw = Math.max(mw, l.w); });
    var bw = st.full ? W : mw + 2 * padX + bar, bh = lines.length * lh + 2 * pad;
    var x0 = st.full ? 0 : (W - bw) / 2, y0 = H - bh - (st.full ? 18 * u : 26 * u);
    capBox(c, st, x0, y0, bw, bh, u, bar);
    capLines(c, lines, st, fs, "center", st.full ? 30 * u : x0 + padX, st.full ? W - 30 * u : x0 + bw - bar - padX, y0 + pad, lh,
      st.kar ? function (it) { return it.i === 1 ? { c: OR } : null; } : null);
  }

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

    var CL = window.Clips, fr = CL && CL.list.length ? CL.frameAt(t) : null;
    if (fr) {
      CL.paint(ctx, W, H, fr.clip, fr.t, true);
      if (fr.next && fr.mix > 0) { ctx.globalAlpha = fr.mix; CL.paint(ctx, W, H, fr.next.clip, fr.next.t, false); ctx.globalAlpha = 1; }
    } else if (vid && S.hasVideo && vid.readyState >= 2 && vid.videoWidth) {
      var vw = vid.videoWidth, vh = vid.videoHeight, sc = Math.max(W / vw, H / vh) * S.zoom;
      var dw = vw * sc, dh = vh * sc, ex = dw - W, ey = dh - H;
      S._ex = ex; S._ey = ey;
      ctx.drawImage(vid, -ex / 2 + (S.panX * ex) / 2, -ey / 2 + (S.panY * ey) / 2, dw, dh);
    } else if (!S.hasVideo) {
      font(ctx, 700, 54 * u); ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.textAlign = "center";
      ctx.fillText(S.hasAudio ? "🎙" : "🎬 وېډيو انتخاب کړئ", W / 2, H * 0.4);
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
    if (S.place.trim()) chips.push("📍 " + S.place.trim());
    if (S.dateOn && S.date.trim()) chips.push(S.date.trim());
    if (chips.length) {
      metaH = 56 * u;
      font(ctx, 400, 30 * u);
      var alignLeft = S.logoOn && logoH && S.corner === "tr";
      var cx = alignLeft ? m : W - m;
      chips.forEach(function (c) {
        var cw = ctx.measureText(c).width + 40 * u;
        var x0 = alignLeft ? cx : cx - cw;
        ctx.fillStyle = "rgba(0,48,64,.85)"; rr(ctx, x0, m, cw, metaH, 12 * u); ctx.fill();
        ctx.fillStyle = TE; ctx.fillRect(alignLeft ? x0 : x0 + cw - 5 * u, m + 10 * u, 5 * u, metaH - 20 * u);
        ctx.fillStyle = WH; ctx.textAlign = "center"; ctx.fillText(c, x0 + cw / 2, m + metaH / 2 + 2 * u);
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
    var lh = fs * 1.5, pad = 22 * u, padX = 36 * u;
    var st = ST[S.capStyle] || ST.classic, bar = st.bar ? 10 * u : 0;

    function placeBox(h) {
      if (S.capY != null) return Math.max(m, Math.min(H - m - h, S.capY * H - h / 2));
      if (S.capPos === "top") return top;
      if (S.capPos === "middle") return Math.max(top, Math.min(yb - h, H / 2 - h / 2));
      return Math.max(top, yb - h);
    }
    function placeX(w, align) {
      if (st.full) return 0;
      if (S.capX != null) return Math.max(m, Math.min(W - m - w, S.capX * W - w / 2));
      return align === "right" ? W - m - w : align === "left" ? m : (W - w) / 2;
    }

    if (S.hasAudio || S.capMode !== "word") {
      var ci = chunkAt(t);
      if (ci < 0) { S._ci = -1; S._capRect = null; return; }
      var nowMs = performance.now();
      if (ci !== S._ci) { S._ci = ci; S._ct = nowMs; }
      var ch = S.chunks[ci], t0 = S.starts[ci];
      var t1 = ci + 1 < S.starts.length ? S.starts[ci + 1] : D > 0 ? D : t0 + 9999;
      /* media time drives the export; the wall clock finishes the entrance while paused */
      var el = Math.max(D > 0 ? t - t0 : 0, (nowMs - S._ct) / 1000);
      var sk = SPEED[S.animSpeed] || 1, ad = 0.26 * sk, an = S.anim || "slide";
      var p = an === "none" ? 1 : clamp(el / ad), e = ease(p), busy = p < 1;
      var align = S.capAlign || "center";

      var lines = wrap(ctx, ch, (st.full ? W - 2 * m : W * 0.84) - 2 * padX - bar, false);
      var maxW = 0; lines.forEach(function (l) { maxW = Math.max(maxW, l.w); });
      var boxW = st.full ? W : maxW + 2 * padX + bar, boxH = lines.length * lh + 2 * pad;
      var x0 = placeX(boxW, align), y0 = placeBox(boxH);
      S._capRect = { x: x0, y: y0, w: boxW, h: boxH };
      S._capCY = (y0 + boxH / 2) / H;

      var alpha = 1, dy = 0, sc = 1, blur = 0, vis = null;
      if (an === "fade") alpha = e;
      else if (an === "slide") { alpha = e; dy = (1 - e) * 18 * u; }
      else if (an === "pop") { alpha = clamp(p * 2.5); sc = 0.6 + 0.4 * back(p); }
      else if (an === "blur") { alpha = e; blur = (1 - e) * 16 * u; }
      else if (an === "type") {
        var total = 0, cum = [];
        ch.forEach(function (tk) { cum.push(total); total += tk.t.length; });
        var span = Math.max(0.05, Math.min(total * 0.035 * sk, Math.max(0.3, (t1 - t0) * 0.8)));
        var shown = Math.floor(total * clamp(el / span));
        busy = el < span;
        vis = function (it) {
          var n = shown - cum[it.i];
          if (n <= 0) return false;
          return n >= ch[it.i].t.length ? null : { t: ch[it.i].t.slice(0, n) };
        };
      } else if (an === "word") {
        var step = Math.min(0.12 * sk, Math.max(0.2, (t1 - t0) * 0.7) / ch.length);
        busy = el < step * ch.length + ad;
        vis = function (it) {
          var q = clamp((el - it.i * step) / ad);
          if (q <= 0) return false;
          return q >= 1 ? null : { a: clamp(q * 2.5), s: 0.5 + 0.5 * back(q) };
        };
      }
      if (st.kar && D > 0) {
        var wt = 0; ch.forEach(function (tk) { wt += tk.t.length + 1; });
        var f = clamp((t - t0) / Math.max(0.01, (t1 - t0) * 0.92)) * wt, acc = 0, cur = -1;
        for (var wi = 0; wi < ch.length; wi++) { acc += ch[wi].t.length + 1; if (f < acc || wi === ch.length - 1) { cur = wi; break; } }
        var baseVis = vis;
        vis = function (it) {
          var v = baseVis ? baseVis(it) : null;
          if (v === false || it.i !== cur) return v;
          var o = { c: OR }; if (v) { o.t = v.t; o.a = v.a; o.s = v.s; }
          return o;
        };
      }
      /* exit: a quick fade before the next caption */
      if (an !== "none" && D > 0 && ci + 1 < S.starts.length && t1 - t < 0.12) alpha *= clamp((t1 - t) / 0.12);
      S.scrolling = busy;

      ctx.save();
      ctx.globalAlpha = alpha;
      if (blur > 0.3 && HAS_FILTER) ctx.filter = "blur(" + blur.toFixed(1) + "px)";
      ctx.translate(0, dy);
      if (sc !== 1) { var pcx = x0 + boxW / 2, pcy = y0 + boxH / 2; ctx.translate(pcx, pcy); ctx.scale(sc, sc); ctx.translate(-pcx, -pcy); }
      capBox(ctx, st, x0, y0, boxW, boxH, u, bar);
      var inL = st.full ? m + padX : x0 + padX, inR = st.full ? W - m - padX : x0 + boxW - bar - padX;
      capLines(ctx, lines, st, fs, align, inL, inR, y0 + pad, lh, vis);
      ctx.restore();
      ctx.filter = "none";
      return;
    }

    /* no audio: typewriter reveal in a lower panel */
    var palign = S.capAlign || "right";
    var pw = st.full ? W : W - 2 * m, inner = (st.full ? W - 2 * m : pw) - 2 * padX - bar;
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

    var ph = shown * lh + 2 * pad, px = st.full ? 0 : m, py = placeBox(ph);
    S._capRect = { x: px, y: py, w: pw, h: ph };
    S._capCY = (py + ph / 2) / H;
    capBox(ctx, st, px, py, pw, ph, u, bar);
    ctx.save();
    ctx.beginPath(); ctx.rect(px, py + pad * 0.5, pw, ph - pad); ctx.clip();
    var pL = st.full ? m + padX : px + padX, pR = st.full ? W - m - padX : px + pw - bar - padX;
    var j0 = Math.max(0, Math.floor(S.scroll) - 1), j1 = Math.min(all.length, Math.ceil(S.scroll) + shown + 1);
    var vis2 = function (it) { if (it.i >= k) return false; return st.kar && it.i === k - 1 && k < n ? { c: OR } : null; };
    var part = all.slice(j0, j1); part.sp = all.sp;
    capLines(ctx, part, st, fs, palign, pL, pR, py + pad + (j0 - S.scroll) * lh, lh, vis2);
    ctx.restore();
  }

  window.NB = {
    S: S, fa: fa, solarToday: solarToday, setText: setText, retime: retime,
    chunkAt: chunkAt, chunkText: chunkText, draw: draw, capPreview: capPreview,
    dims: function () {
      var q = S.quality, r = S.frame === "auto" ? S.autoFrame : S.frame;
      if (r === "9:16") return [q, Math.round((q * 16) / 9)];
      if (r === "1:1") return [q, q];
      return [Math.round((q * 16) / 9), q];
    }
  };
})();
