/* Al-Nibras logo outro: a 3.5 s end card appended after the content */
(function () {
  var DUR = 3.5, LAND = 1.6, SHINE = 0.75, LINES = 1.6, HANDLE = 2.2;
  var OR = "#F57220", TL = "#20B0C0";
  var $ = function (id) { return document.getElementById(id); };
  var sting = $("logo-sting"), box = $("outroOn");
  var pos = -1, t0 = null;            // pos: outro time when paused (-1 = not in outro); t0: running clock origin
  var ctxA = null, gain = null, outs = [], routed = false;
  var off = null, offCtx = null;

  function enabled() { return !!(box && box.checked); }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function easeOut(p) { return 1 - Math.pow(1 - p, 3); }
  function easeInOut(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function back(p) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); }

  /* ---------- clock ---------- */
  function time() {
    if (t0 !== null) return Math.min(DUR, (performance.now() - t0) / 1000);
    return pos;
  }
  function stingAt(t, run) {
    if (!sting) return;
    if (sting.preload === "none") { sting.preload = "auto"; sting.load(); }
    var go = function () { try { sting.currentTime = Math.max(0, t); } catch (e) {} };
    if (sting.readyState >= 1) go(); else sting.addEventListener("loadedmetadata", go, { once: true });
    if (run && (!sting.duration || t < sting.duration)) { var p = sting.play(); if (p && p.catch) p.catch(function () {}); }
    else sting.pause();
  }
  function start(t) {
    t = Math.max(0, Math.min(DUR, t || 0));
    if (ctxA && ctxA.state === "suspended") ctxA.resume();
    pos = t; t0 = performance.now() - t * 1000;
    stingAt(t, true);
  }
  function pause() { if (t0 !== null) { pos = time(); t0 = null; } if (sting) sting.pause(); }
  function resume() { if (pos >= 0 && pos < DUR) start(pos); }
  function stop() { pos = -1; t0 = null; if (sting) sting.pause(); }
  function seek(t, run) { t = Math.max(0, Math.min(DUR, t)); if (run) start(t); else { pos = t; t0 = null; stingAt(t, false); } }

  /* ---------- audio: the sting joins the app's graph and export destination ---------- */
  function connect(dest) {
    if (!sting || !dest || !dest.context) return;
    if (!ctxA) {
      ctxA = dest.context;
      gain = ctxA.createGain(); gain.gain.value = 0.9;
      gain.connect(ctxA.destination);
    }
    if (!routed) { try { ctxA.createMediaElementSource(sting).connect(gain); routed = true; } catch (e) { console.warn(e); } }
    if (enabled() && sting.preload === "none") { sting.preload = "auto"; sting.load(); }
    if (dest.context !== ctxA || dest === ctxA.destination || outs.indexOf(dest) >= 0) return;
    outs.push(dest); gain.connect(dest);
  }

  if (box) box.addEventListener("change", function () {
    if (!box.checked) stop();
    if (window.NB && NB.app) NB.app.redraw();
  });

  /* ---------- drawing ---------- */
  function draw(ctx, t, W, H) {
    t = Math.max(0, Math.min(DUR, t));
    var u = Math.min(W, H) / 1080, cx = W / 2, cy = H / 2;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    ctx.filter && (ctx.filter = "none");

    // background: radial #004050 centre to #003040 edge
    var R = Math.hypot(W, H) / 2;
    var bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
    bg.addColorStop(0, "#004050"); bg.addColorStop(1, "#003040");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // slow diagonal light sweep
    var sp = t / DUR, span = W + H, bx = -0.4 * span + sp * 1.4 * span;
    var sw = ctx.createLinearGradient(bx - 0.25 * span, 0, bx + 0.25 * span, 0);
    sw.addColorStop(0, "rgba(255,255,255,0)");
    sw.addColorStop(0.5, "rgba(255,255,255,0.07)");
    sw.addColorStop(1, "rgba(255,255,255,0)");
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(-Math.PI / 6); ctx.translate(-cx, -cy);
    ctx.fillStyle = sw; ctx.fillRect(-span, -span, W + 2 * span, H + 2 * span);
    ctx.restore();

    // logo: 0.6 → 1 with easeOutBack, landing at 1.6 s
    var S = window.NB && NB.S, img = S && S.logo;
    var logoBottom = cy;
    if (img && (img.naturalWidth || img.width)) {
      var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
      var maxW = Math.min(W * 0.55, 520 * u), maxH = Math.min(H * 0.34, 420 * u);
      var k = Math.min(maxW / iw, maxH / ih), lw = iw * k, lh = ih * k;
      var p = clamp(t / LAND), s = 0.6 + 0.4 * back(p);
      var ly = cy - 60 * u;
      logoBottom = ly + lh / 2;
      var dw = Math.max(1, Math.round(lw)), dh = Math.max(1, Math.round(lh));
      if (!off) { off = document.createElement("canvas"); offCtx = off.getContext("2d"); }
      if (off.width !== dw || off.height !== dh) { off.width = dw; off.height = dh; }
      offCtx.globalCompositeOperation = "source-over";
      offCtx.clearRect(0, 0, dw, dh);
      offCtx.drawImage(img, 0, 0, dw, dh);
      // glossy shine band right after it lands, clipped to the logo
      var sh = (t - LAND) / SHINE;
      if (sh > 0 && sh < 1) {
        var q = easeInOut(sh), bw = dw * 0.35, x = -bw + q * (dw + 2 * bw);
        offCtx.globalCompositeOperation = "source-atop";
        offCtx.save();
        offCtx.translate(x, dh / 2); offCtx.rotate(Math.PI / 8);
        var g = offCtx.createLinearGradient(-bw / 2, 0, bw / 2, 0);
        g.addColorStop(0, "rgba(255,255,255,0)");
        g.addColorStop(0.5, "rgba(255,255,255,0.75)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        offCtx.fillStyle = g; offCtx.fillRect(-bw / 2, -dh * 1.5, bw, dh * 3);
        offCtx.restore();
        offCtx.globalCompositeOperation = "source-over";
      }
      ctx.save();
      ctx.globalAlpha = clamp(t / 0.35);
      ctx.translate(cx, ly); ctx.scale(s, s);
      ctx.drawImage(off, -lw / 2, -lh / 2, lw, lh);
      ctx.restore();
    }

    // thin orange and teal lines growing outward from the centre
    var lineY = logoBottom + 46 * u, half = Math.min(W * 0.32, 340 * u), th = Math.max(2, 3 * u);
    [[OR, 0, 0], [TL, 0.12, th * 2.6]].forEach(function (L) {
      var lp = easeOut(clamp((t - LINES - L[1]) / 0.8));
      if (lp <= 0) return;
      var hw = half * lp;
      ctx.fillStyle = L[0];
      ctx.fillRect(cx - hw, lineY + L[2] - th / 2, hw * 2, th);
    });

    // handle
    var hp = easeOut(clamp((t - HANDLE) / 0.6));
    if (hp > 0) {
      ctx.globalAlpha = hp;
      ctx.direction = "ltr"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = "700 " + Math.round(52 * u) + 'px "Bahij Janna", sans-serif';
      ctx.fillStyle = "#ffffff";
      ctx.fillText("@al_nibras", cx, lineY + 78 * u + (1 - hp) * 16 * u);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  window.NibrasOutro = {
    enabled: enabled, duration: DUR, draw: draw, start: start,
    time: time, pause: pause, resume: resume, stop: stop, seek: seek, connect: connect
  };
})();
