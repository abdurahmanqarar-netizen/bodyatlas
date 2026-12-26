/* outro.js — 4.5s Al-Nibras ending, drawn after the last story. window.Outro */
(function () {
  "use strict";
  var W = 1080, H = 1920, DUR = 4.5;
  var HANDLE = "@al_nibras";
  var FONT = '"Bahij Janna", "Noto Naskh Arabic", Tahoma, sans-serif';

  var small = document.createElement("canvas");
  var sctx = small.getContext("2d");
  var sil = null, silFor = null;
  var work = document.createElement("canvas");
  var wctx = work.getContext("2d");

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function easeOut(x) { x = clamp(x, 0, 1); return 1 - Math.pow(1 - x, 3); }
  function easeInOut(x) { x = clamp(x, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function easeBack(x) { x = clamp(x, 0, 1); var c1 = 1.2, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ready(img) { return img && img.complete && img.naturalWidth > 0; }

  /* white silhouette of the logo, built once */
  function silhouette(logo) {
    if (sil && silFor === logo) return sil;
    sil = document.createElement("canvas");
    sil.width = logo.naturalWidth;
    sil.height = logo.naturalHeight;
    var c = sil.getContext("2d");
    c.drawImage(logo, 0, 0);
    c.globalCompositeOperation = "source-in";
    c.fillStyle = "#fff";
    c.fillRect(0, 0, sil.width, sil.height);
    silFor = logo;
    return sil;
  }

  function background(ctx, lt, map) {
    var g = ctx.createRadialGradient(W / 2, H * 0.44, 0, W / 2, H * 0.44, H * 0.75);
    g.addColorStop(0, "#003040");
    g.addColorStop(1, "#001a2b");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if (ready(map)) {
      var w = W * 1.7, h = w * map.naturalHeight / map.naturalWidth;
      ctx.save();
      ctx.globalAlpha = 0.09;
      ctx.drawImage(map, (W - w) / 2 - lt * 10, H * 0.44 - h / 2, w, h);
      ctx.restore();
    }
  }

  /* last story frame, blurred out by drawing it small and scaling back up */
  function blurOut(ctx, lt, src) {
    var k = easeInOut(lt / 0.9);
    var a = 1 - easeInOut((lt - 0.15) / 0.75);
    if (a <= 0) return;
    var s = lerp(1, 1 / 48, k);
    var sw = Math.max(2, Math.round(W * s)), sh = Math.max(2, Math.round(H * s));
    small.width = sw; small.height = sh;
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = "high";
    sctx.drawImage(src, 0, 0, sw, sh);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(small, 0, 0, sw, sh, 0, 0, W, H);
    ctx.restore();
  }

  function drawLogo(ctx, lt, logo) {
    if (!ready(logo)) return;
    var lh = 560, lw = lh * logo.naturalWidth / logo.naturalHeight;
    var cx = W / 2, cy = H * 0.42;
    var sc = lt < 0.6 ? 1.04 : lerp(1.04, 1, easeOut((lt - 0.6) / 0.8));
    var w = lw * sc, h = lh * sc, x = cx - w / 2, y = cy - h / 2;
    var S = silhouette(logo);

    /* 0–0.6s: four slices slide in and snap together */
    var cross = easeInOut((lt - 0.6) / 0.35);
    if (cross < 1) {
      var offs = [-420, 360, -300, 460];
      ctx.save();
      for (var i = 0; i < 4; i++) {
        var p = clamp((lt - i * 0.06) / 0.42, 0, 1);
        if (p <= 0) continue;
        var e = easeBack(p);
        var sy = S.height * i / 4, sh = S.height / 4;
        ctx.globalAlpha = clamp(p * 2.5, 0, 1) * (1 - cross);
        ctx.drawImage(S, 0, sy, S.width, sh, x + offs[i] * (1 - e), y + h * i / 4, w, h / 4 + 0.5);
      }
      ctx.restore();
    }
    if (cross <= 0) return;

    /* 0.6s on: cross to the real logo with a white shine band */
    work.width = Math.ceil(w); work.height = Math.ceil(h);
    wctx.clearRect(0, 0, work.width, work.height);
    wctx.drawImage(logo, 0, 0, w, h);
    var sp = (lt - 0.65) / 0.6;
    if (sp > 0 && sp < 1) {
      var bx = lerp(-w * 0.6, w * 1.6, easeInOut(sp));
      var g = wctx.createLinearGradient(bx - 90, 0, bx + 90, h * 0.35);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.5, "rgba(255,255,255,0.85)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      wctx.globalCompositeOperation = "source-atop";
      wctx.fillStyle = g;
      wctx.fillRect(0, 0, work.width, work.height);
      wctx.globalCompositeOperation = "source-over";
    }
    ctx.save();
    ctx.globalAlpha = cross;
    ctx.drawImage(work, x, y, w, h);
    ctx.restore();
  }

  function globe(ctx, cx, cy, r) {
    ctx.save();
    ctx.strokeStyle = "#F57220";
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.45, r, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - r * 0.87, cy - r * 0.5); ctx.lineTo(cx + r * 0.87, cy - r * 0.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - r * 0.87, cy + r * 0.5); ctx.lineTo(cx + r * 0.87, cy + r * 0.5); ctx.stroke();
    ctx.restore();
  }

  function handle(ctx, lt) {
    var t = lt - 1.2;
    if (t < 0) return;
    var cy = H * 0.42 + 280 + 70;
    ctx.save();
    ctx.font = "400 46px " + FONT;
    ctx.direction = "ltr";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    var full = ctx.measureText(HANDLE).width;
    var r = 22, gap = 18, total = r * 2 + gap + full;
    var x0 = (W - total) / 2;
    var gp = easeBack(t / 0.3);
    ctx.globalAlpha = clamp(t / 0.2, 0, 1);
    ctx.save();
    ctx.translate(x0 + r, cy);
    ctx.scale(gp, gp);
    globe(ctx, 0, 0, r);
    ctx.restore();
    var n = clamp(Math.floor((t - 0.15) / 0.07) + 1, 0, HANDLE.length);
    var str = HANDLE.slice(0, n);
    ctx.fillStyle = "#e6f0f2";
    ctx.fillText(str, x0 + r * 2 + gap, cy + 2);
    if (n < HANDLE.length || Math.floor(t * 2.5) % 2 === 0) {
      if (t < 2.6) {
        var cx = x0 + r * 2 + gap + ctx.measureText(str).width + 4;
        ctx.fillStyle = "#F57220";
        ctx.fillRect(cx, cy - 24, 3, 48);
      }
    }
    ctx.restore();
  }

  function draw(ctx, lt, src, assets) {
    lt = clamp(lt, 0, DUR);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    /* src is the canvas itself: snapshot before painting over it */
    blurPrep(src);
    background(ctx, lt, assets && assets.map);
    blurOut(ctx, lt, snap);
    drawLogo(ctx, lt, assets && assets.logo);
    handle(ctx, lt);
    ctx.restore();
  }

  var snap = document.createElement("canvas");
  snap.width = W / 2; snap.height = H / 2;
  var snctx = snap.getContext("2d");
  function blurPrep(src) {
    snctx.clearRect(0, 0, snap.width, snap.height);
    snctx.drawImage(src, 0, 0, snap.width, snap.height);
  }

  window.Outro = { DUR: DUR, draw: draw };
})();
