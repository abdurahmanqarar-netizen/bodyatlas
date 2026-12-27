/* reel.js — Al-Nibras news reel render engine. window.Reel */
(function () {
  "use strict";
  var W = 1080, H = 1920;
  var ORANGE = "#F57220", NAVY = "#0b2545", BG = "#003040";
  var XFADE = 0.5, EXIT = 0.45, M = 60;
  var FONT = '"Bahij Janna", "Noto Naskh Arabic", Tahoma, sans-serif';

  var ctx = null, canvas = null, logo = null, icon = null, map = null;
  var items = [], total = 0, storyEnd = 0, outroOn = true, playing = false;
  var PLACEHOLDER = { text: "خپل خبر دلته ولیکئ", media: null, loc: "ځای", placeholder: true };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function easeOut(x) { x = clamp(x, 0, 1); return 1 - Math.pow(1 - x, 3); }
  function easeInOut(x) { x = clamp(x, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function easeBack(x) { x = clamp(x, 0, 1); var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ready(img) { return img && img.complete && img.naturalWidth > 0; }

  function rr(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wordCount(text) { return (text || "").replace(/\*/g, "").trim().split(/\s+/).filter(Boolean).length; }
  function durFor(text) { return clamp(3.5 + 0.12 * wordCount(text), 5, 9); }

  function parseWords(text) {
    var out = [], star = false;
    (text || "").trim().split(/\s+/).forEach(function (tok) {
      if (!tok) return;
      var s = star;
      if (tok.charAt(0) === "*") { s = true; tok = tok.slice(1); }
      var ends = tok.length && tok.charAt(tok.length - 1) === "*";
      if (ends) tok = tok.slice(0, -1);
      tok = tok.replace(/\*/g, "");
      if (tok) out.push({ t: tok, star: s });
      star = ends ? false : s;
    });
    return out;
  }

  function setStories(stories) {
    var list = stories && stories.length ? stories : [PLACEHOLDER];
    var t = 0;
    items = list.map(function (s, i) {
      var d = s.dur || durFor(s.text);
      var it = { story: s, start: t, dur: d, words: parseWords(s.text), index: i };
      t += d - XFADE;
      return it;
    });
    var last = items[items.length - 1];
    storyEnd = last.start + last.dur;
    total = storyEnd + (outroOn && window.Outro ? Outro.DUR : 0);
    return total;
  }

  function setOutro(on) {
    outroOn = !!on;
    total = storyEnd + (outroOn && window.Outro ? Outro.DUR : 0);
    return total;
  }

  function mediaSize(m) {
    if (!m) return null;
    if (m.tagName === "VIDEO") return m.readyState >= 2 && m.videoWidth ? [m.videoWidth, m.videoHeight] : null;
    return ready(m) ? [m.naturalWidth, m.naturalHeight] : null;
  }

  /* ---------- layers ---------- */
  function drawMedia(it, lt, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    var m = it.story.media, sz = mediaSize(m);
    if (!sz) {
      var g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, "#5b6670");
      g.addColorStop(1, "#22292f");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    } else {
      var f = fit(it.story, sz, lt, it.dur);
      ctx.drawImage(m, f.x, f.y, f.w, f.h);
    }
    ctx.restore();
  }

  /* cover-fit into the fixed 1080×1920 frame, with the story's zoom and pan (ox, oy in -1..1 of the overflow) */
  function fit(s, sz, lt, dur) {
    var k = (1 + 0.1 * clamp(lt / dur, 0, 1)) * clamp(s.zoom || 1, 1, 2);
    var sc = Math.max(W / sz[0], H / sz[1]) * k;
    var w = sz[0] * sc, h = sz[1] * sc;
    var ex = (w - W) / 2, ey = (h - H) / 2;
    return { x: -ex + clamp(s.ox || 0, -1, 1) * ex, y: -ey + clamp(s.oy || 0, -1, 1) * ey, w: w, h: h, ex: ex, ey: ey };
  }

  /* overflow in canvas px for the story on screen at t, so a drag can map to ox/oy */
  function panRange(t) {
    var act = active(t);
    if (!act.length) return null;
    var it = act[act.length - 1];
    if (it.story.placeholder) return null;
    var sz = mediaSize(it.story.media);
    if (!sz) return null;
    var f = fit(it.story, sz, t - it.start, it.dur);
    return { story: it.story, ex: f.ex, ey: f.ey };
  }

  function drawGradient() {
    var y0 = H * 0.52;
    var g = ctx.createLinearGradient(0, y0, 0, H);
    g.addColorStop(0, "rgba(0,64,80,0)");
    g.addColorStop((0.72 - 0.52) / 0.48, "rgba(0,64,80,0.85)");
    g.addColorStop(1, BG);
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, W, H - y0);
  }

  function drawMap(t) {
    if (!ready(map)) return;
    var w = W * 1.3, h = w * map.naturalHeight / map.naturalWidth;
    var y = H * 0.6;
    var off = (t * 12) % w;
    ctx.save();
    ctx.globalAlpha = 0.1;
    for (var x = -off; x < W; x += w) ctx.drawImage(map, x, y, w, h);
    ctx.restore();
  }

  function drawLogo() {
    if (!ready(logo)) return;
    var ar = logo.naturalWidth / logo.naturalHeight;
    var w = W * 0.22, h = w / ar;
    if (h > 150) { h = 150; w = h * ar; }
    ctx.drawImage(logo, M, M, w, h);
  }

  function drawTicker(t) {
    var unit = "AL-NIBRAS • ";
    ctx.save();
    ctx.font = "400 24px " + FONT;
    ctx.direction = "ltr";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    if ("letterSpacing" in ctx) ctx.letterSpacing = "6px";
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    var seg = ctx.measureText(unit).width;
    var str = "";
    var n = Math.ceil(W / seg) + 2;
    for (var i = 0; i < n; i++) str += unit;
    var off = (t * 70) % seg;
    ctx.fillText(str, -off, H - 56);
    ctx.restore();
  }

  function drawPin(cx, cy, s) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.bezierCurveTo(-4, 8, -11, 1, -11, -5);
    ctx.arc(0, -5, 11, Math.PI, 0, false);
    ctx.bezierCurveTo(11, 1, 4, 8, 0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = ORANGE;
    ctx.beginPath();
    ctx.arc(0, -5, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPill(it, lt, alpha) {
    var loc = (it.story.loc || "").trim();
    if (!loc) return;
    var r = 34, cy = M + 52, cx = W - M - r;
    var pop = easeBack(lt / 0.25);
    if (lt <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = "700 34px " + FONT;
    ctx.direction = "rtl";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    var tw = ctx.measureText(loc).width;
    var full = tw + r * 2 + 36 + 28;
    var ex = easeOut((lt - 0.25) / 0.4);
    if (ex > 0) {
      var w = lerp(r * 2, full, ex), ph = 68;
      var x = cx + r - w;
      rr(x, cy - ph / 2, w, ph, ph / 2);
      ctx.fillStyle = NAVY;
      ctx.fill();
      ctx.save();
      rr(x, cy - ph / 2, w, ph, ph / 2);
      ctx.clip();
      ctx.globalAlpha = alpha * clamp((lt - 0.4) / 0.3, 0, 1);
      ctx.fillStyle = "#fff";
      ctx.fillText(loc, cx - r - 18, cy + 2);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, r * pop, 0, Math.PI * 2);
    ctx.fillStyle = ORANGE;
    ctx.fill();
    if (pop > 0.3) drawPin(cx, cy + 1, clamp(pop, 0, 1.2) * 1.05);
    ctx.restore();
  }

  function layout(words, maxW, firstW, hs) {
    var size = Math.round(64 * clamp(hs || 1, 0.7, 1.5)), lines, minS = 24;
    for (; size >= minS; size -= 2) {
      ctx.font = "700 " + size + "px " + FONT;
      var sp = ctx.measureText(" ").width;
      lines = [[]];
      var used = 0;
      for (var i = 0; i < words.length; i++) {
        var w = ctx.measureText(words[i].t).width;
        var lim = lines.length === 1 ? firstW : maxW;
        var need = used ? used + sp + w : w;
        if (used && need > lim) { lines.push([]); used = w; }
        else used = need;
        lines[lines.length - 1].push({ t: words[i].t, star: words[i].star, w: w, i: i });
      }
      if (lines.length <= 3) break;
    }
    return { size: Math.max(size, minS), lines: lines, sp: ctx.measureText(" ").width };
  }

  function drawHeadline(it, lt, alpha) {
    if (!it.words.length) return;
    /* S: white badge size; BH: icon height on it (70%); B: badge width taken from the first line */
    var S = 84, BH = Math.round(S * 0.7), B = S, gap = 20, right = W - M;
    var maxW = W - M * 2;
    ctx.save();
    ctx.direction = "rtl";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    var L = layout(it.words, maxW, maxW - B - gap, it.story.hs);
    var lh = L.size * 1.35;
    /* first line is tall enough for the badge, so line 2 never touches it */
    var lh1 = Math.max(lh, S + 22);
    var blockH = lh1 + lh * (L.lines.length - 1);
    var top = H * 0.8 - blockH / 2;
    var y1 = top + lh1 / 2;

    ctx.globalAlpha = alpha;
    /* full logo → icon badge */
    var bcx = right - S / 2, bcy = y1;
    /* the white rounded square pops in (0.6 → 1, 0.2s) as the shrinking logo lands */
    var BADGE_T = 0.7, bp = clamp((lt - BADGE_T) / 0.2, 0, 1);
    if (bp > 0) {
      var bs = S * lerp(0.6, 1, easeBack(bp));
      ctx.save();
      ctx.globalAlpha = alpha * clamp(bp * 2.5, 0, 1);
      ctx.shadowColor = "rgba(0,0,0,0.28)";
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 6;
      rr(bcx - bs / 2, bcy - bs / 2, bs, bs, bs * 0.22);
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    if (lt < 0.75) {
      ctx.shadowColor = "rgba(0,0,0,0.55)";
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 4;
      /* logo-480: the icon spans rows 4–265 (h 261) of 400, centred at (150.5, 134.5) */
      var FH0 = 340, FH1 = BH * 400 / 261;
      var app = 0.85 + 0.15 * easeOut(lt / 0.35), fadeIn = clamp(lt / 0.35, 0, 1);
      var k = easeInOut((lt - 0.35) / 0.4);
      var fh = lerp(FH0 * app, FH1, k);
      var ar0 = ready(logo) ? logo.naturalWidth / logo.naturalHeight : 305 / 400;
      var fw = fh * ar0;
      /* icon anchor: starts where the icon sits with the full logo centred over the headline area */
      var ax0 = W / 2 + (150.5 / 305 - 0.5) * fw, ay0 = H * 0.8 + (134.5 / 400 - 0.5) * fh;
      var ax = lerp(ax0, bcx, k), ay = lerp(ay0, bcy, k);
      var lx = ax - fw * 150.5 / 305, ly = ay - fh * 134.5 / 400;
      if (ready(logo) && k < 1) {
        ctx.globalAlpha = alpha * fadeIn * (1 - k);
        ctx.drawImage(logo, lx, ly, fw, fh);
      }
      if (ready(icon) && k > 0) {
        var ih = fh * 261 / 400;
        ctx.globalAlpha = alpha * k;
        ctx.drawImage(icon, ax - ih * 127.5 / 256, ay - ih / 2, ih, ih);
      }
    } else if (ready(icon)) {
      ctx.drawImage(icon, bcx - BH * 127.5 / 256, bcy - BH / 2, BH, BH);
    }
    ctx.restore();

    /* words, right → left */
    ctx.font = "700 " + L.size + "px " + FONT;
    ctx.textAlign = "right";
    for (var li = 0; li < L.lines.length; li++) {
      var x = li === 0 ? right - B - gap : right;
      var y = li === 0 ? y1 : top + lh1 + lh * (li - 1) + lh / 2;
      var line = L.lines[li];
      for (var wi = 0; wi < line.length; wi++) {
        var wd = line[wi];
        var a = easeOut((lt - 0.75 - wd.i * 0.07) / 0.35);
        if (a > 0) {
          ctx.globalAlpha = alpha * a;
          ctx.fillStyle = wd.star ? ORANGE : "#fff";
          ctx.fillText(wd.t, x + (1 - a) * 40, y + 2);
        }
        x -= wd.w + L.sp;
      }
    }
    ctx.restore();
  }

  function drawNun(cx, cy) {
    ctx.save();
    ctx.fillStyle = "#fff";
    ctx.font = "700 30px " + FONT;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.direction = "rtl";
    ctx.fillText("ن", cx, cy + 1);
    ctx.restore();
  }

  function mix(a, b, k) {
    var pa = [1, 3, 5].map(function (i) { return parseInt(a.substr(i, 2), 16); });
    var pb = [1, 3, 5].map(function (i) { return parseInt(b.substr(i, 2), 16); });
    return "rgb(" + pa.map(function (v, i) { return Math.round(lerp(v, pb[i], k)); }).join(",") + ")";
  }

  function active(t) {
    return items.filter(function (it) { return t >= it.start && t < it.start + it.dur; });
  }

  function syncVideos(t) {
    items.forEach(function (it) {
      var v = it.story.media;
      if (!v || v.tagName !== "VIDEO") return;
      var lt = t - it.start;
      var on = lt >= 0 && lt < it.dur;
      if (!on) { if (!v.paused) v.pause(); return; }
      if (!v.duration || !isFinite(v.duration)) return;
      var want = lt % v.duration;
      if (playing) {
        if (v.paused) { v.currentTime = want; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else if (Math.abs(v.currentTime - want) > 0.35) v.currentTime = want;
      } else {
        if (!v.paused) v.pause();
        if (Math.abs(v.currentTime - want) > 0.05) v.currentTime = want;
      }
    });
  }

  function draw(t) {
    if (!ctx) return;
    t = clamp(t, 0, Math.max(0, total - 0.0001));
    if (outroOn && window.Outro && t >= storyEnd) {
      drawStories(storyEnd - 0.001);
      Outro.draw(ctx, t - storyEnd, canvas, { logo: logo, map: map });
      return;
    }
    drawStories(t);
  }

  function drawStories(t) {
    syncVideos(t);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, W, H);
    var act = active(t);
    if (!act.length && items.length) act = [items[items.length - 1]];
    act.forEach(function (it) {
      var lt = t - it.start;
      var a = it.index === 0 ? 1 : clamp(lt / XFADE, 0, 1);
      drawMedia(it, lt, a);
    });
    drawGradient();
    drawMap(t);
    drawLogo();
    drawTicker(t);
    act.forEach(function (it) {
      var lt = t - it.start;
      var out = clamp((it.dur - lt) / EXIT, 0, 1);
      drawPill(it, lt, out);
      drawHeadline(it, lt, out);
    });
    ctx.restore();
  }

  function init(cv, assets) {
    canvas = cv;
    canvas.width = W;
    canvas.height = H;
    ctx = canvas.getContext("2d");
    logo = assets && assets.logo;
    icon = assets && assets.icon;
    map = assets && assets.map;
    setStories([]);
  }

  window.Reel = {
    W: W, H: H,
    init: init,
    setStories: setStories,
    draw: draw,
    durFor: durFor,
    parseWords: parseWords,
    setPlaying: function (p) { playing = !!p; },
    setOutro: setOutro,
    get outroOn() { return outroOn && !!window.Outro; },
    get storyEnd() { return storyEnd; },
    get duration() { return total; },
    get timeline() { return items.map(function (it) { return { start: it.start, dur: it.dur, story: it.story }; }); },
    panRange: panRange,
    storyAt: function (t) { var a = active(t); return a.length ? a[a.length - 1].index : -1; }
  };
})();
