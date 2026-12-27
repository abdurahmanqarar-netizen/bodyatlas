/* Al-Nibras: clip sequence — videos and photos on one timeline, trim, split, crossfade */
(function () {
  var S = NB.S, $ = function (id) { return document.getElementById(id); };
  var vid = $("vid");
  var X = 0.4, KB = 0.08, IMG_LEN = 4;
  var HIDE = "position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:0;pointer-events:none";
  var L = [], trans = "cross", sel = 0, uid = 0, kbDir = 1, tr = null, hit = null;
  var pos = 0, playing = false, pos0 = 0, wall0 = 0, last = 0, freeze0 = 0, lastFix = 0;
  var AC = null, bus = null, base = 1, lastLive = -2, lastHead = "";
  function noop() {}
  function A() { return NB.app; }
  function redraw() { if (A()) A().redraw(); }
  function fa(n) { return NB.fa(n); }
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function r1(v) { return Math.round(v * 10) / 10; }

  /* ---------- timeline math ---------- */
  function len(c) { return Math.max(0.1, c.out - c.in); }
  function total() { var d = 0; L.forEach(function (c) { d += len(c); }); return d; }
  function startOf(i) { var s = 0; for (var k = 0; k < i && k < L.length; k++) s += len(L[k]); return s; }
  function locate(q) {
    var s = 0;
    for (var i = 0; i < L.length; i++) {
      var l = len(L[i]);
      if (q < s + l || i === L.length - 1) return { i: i, c: L[i], start: s, local: cl(q - s, 0, l) };
      s += l;
    }
    return null;
  }
  function seqT(t) {
    var D = total(); if (!D) return 0;
    if (S.hasAudio) return ((t % D) + D) % D;
    return cl(t, 0, D);
  }

  /* ---------- media elements and audio ---------- */
  function hook(el) {
    if (el._nb) return; el._nb = true;
    ["seeked", "loadeddata"].forEach(function (ev) { el.addEventListener(ev, redraw); });
    route(el);
  }
  function makeVideo(src) {
    var v = document.createElement("video");
    v.playsInline = true; v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", "");
    v.preload = "auto"; v.style.cssText = HIDE; v.src = src;
    document.body.appendChild(v);
    hook(v);
    return v;
  }
  function makeImage(src) { var im = new Image(); im.onload = redraw; im.src = src; return im; }
  function loadVideo(src) {
    return new Promise(function (res, rej) {
      var v = makeVideo(src);
      v.addEventListener("loadedmetadata", function () {
        if (isFinite(v.duration) && v.duration > 0) res(v); else rej(new Error("duration"));
      }, { once: true });
      v.addEventListener("error", function () { rej(new Error("load")); }, { once: true });
    });
  }
  function loadImage(src) {
    return new Promise(function (res, rej) {
      var im = new Image();
      im.onload = function () { res(im); redraw(); };
      im.onerror = function () { rej(new Error("load")); };
      im.src = src;
    });
  }
  function route(el) {
    if (!AC || !bus || !el || el.tagName !== "VIDEO" || el._g) return;
    try { var g = AC.createGain(); AC.createMediaElementSource(el).connect(g); g.connect(bus); el._g = g; }
    catch (e) { console.warn(e); }
  }
  function connect(ac, b) { AC = ac; bus = b; route(vid); L.forEach(function (c) { route(c.el); if (c.b) route(c.b.el); }); }
  function setBase(v) { base = v; redraw(); }
  function level(c, on) {
    var g = on && !c.muted ? c.vol : 0, el = c.el;
    if (el._g) { el.muted = false; el.volume = 1; el._g.gain.value = g; }
    else { var v = cl(g * base, 0, 1); el.muted = v === 0; el.volume = v; }
  }
  function pauseAll() {
    L.forEach(function (c) {
      if (c.type === "video" && !c.el.paused) c.el.pause();
      if (c.b && c.b.type === "video" && !c.b.el.paused) c.b.el.pause();
    });
    if (!vid.paused) vid.pause();
  }

  /* ---------- clock: follows the playing video, falls back to the wall clock ---------- */
  function time() {
    if (!playing) return pos;
    var D = total(), nowMs = performance.now();
    var tw = Math.min(D, pos0 + (nowMs - wall0) / 1000), f = locate(tw);
    if (f && f.c.type === "video" && !S.hasAudio) {
      var el = f.c.el;
      if (f.c.in + f.local < f.c.out - 0.05 && !el.paused) {
        if (el.seeking || el.readyState < 3) {
          if (!freeze0) freeze0 = nowMs;
          if (nowMs - freeze0 < 4000) { pos0 = last; wall0 = nowMs; return last; }
        } else {
          freeze0 = 0;
          var tv = f.start + (el.currentTime - f.c.in);
          if (Math.abs(tv - tw) < 0.5 && tv >= last - 0.05) { pos0 = tv; wall0 = nowMs; last = tv; return tv; }
        }
      }
    }
    last = tw;
    return tw;
  }

  /* drives the elements to the timeline; called every rendered frame */
  function sync(t) {
    var D = total(); if (!D) return;
    var q = seqT(t), f = locate(q), nowMs = performance.now();
    var nextI = f.i + 1 < L.length && len(f.c) - f.local < 1.2 ? f.i + 1 : -1;
    if (S.hasAudio && f.i === L.length - 1 && len(f.c) - f.local < 1.2 && L.length > 1) nextI = 0;
    L.forEach(function (c, i) {
      syncB(c, i === f.i, f.local, i === nextI, nowMs);
      if (c.type !== "video") return;
      var el = c.el;
      if (i === f.i) {
        var want = c.in + f.local;
        level(c, true);
        if (playing) {
          if (want >= c.out - 0.03) { if (!el.paused) el.pause(); return; }
          if (el.paused) {
            if (Math.abs(el.currentTime - want) > 0.15) el.currentTime = want;
            var p = el.play(); if (p && p.catch) p.catch(noop);
          } else if (!el.seeking && Math.abs(el.currentTime - want) > 0.35 && nowMs - lastFix > 1000) {
            el.currentTime = want; lastFix = nowMs;
          }
        } else {
          if (!el.paused) el.pause();
          if (!el.seeking && Math.abs(el.currentTime - want) > 0.05) el.currentTime = want;
        }
      } else {
        level(c, false);
        if (!el.paused) el.pause();
        if (i === nextI && !el.seeking && Math.abs(el.currentTime - c.in) > 0.05) el.currentTime = c.in;
      }
    });
    if (f.i !== lastLive) {
      lastLive = f.i;
      Array.prototype.forEach.call(list.children, function (li, i) { li.classList.toggle("live", i === f.i); });
    }
    headMark(q);
    if (playing && !S.hasAudio && q >= D - 0.02) {
      pos = D; playing = false; pauseAll();
      if (api.onEnd) api.onEnd();
    }
  }
  /* the second half of a split clip plays from its own in-point, in step with the clip */
  function syncB(c, on, local, pre, nowMs) {
    var b = c.b; if (!b || b.type !== "video") return;
    var el = b.el, act = on && c.lay !== "full";
    if (!act) {
      level(b, false);
      if (!el.paused) el.pause();
      if (pre && c.lay !== "full" && !el.seeking && Math.abs(el.currentTime - b.in) > 0.05) el.currentTime = b.in;
      return;
    }
    var end = Math.max(b.in, (b.dur || el.duration || 0) - 0.05), want = Math.min(b.in + local, end);
    level(b, true);
    if (playing && want < end) {
      if (el.paused) {
        if (Math.abs(el.currentTime - want) > 0.15) el.currentTime = want;
        var p = el.play(); if (p && p.catch) p.catch(noop);
      } else if (!el.seeking && Math.abs(el.currentTime - want) > 0.35 && nowMs - (b.fix || 0) > 1000) {
        el.currentTime = want; b.fix = nowMs;
      }
    } else {
      if (!el.paused) el.pause();
      if (!el.seeking && Math.abs(el.currentTime - want) > 0.05) el.currentTime = want;
    }
  }
  function play() {
    var D = total();
    if (!S.hasAudio && pos >= D - 0.02) pos = 0;
    playing = true; pos0 = last = pos; wall0 = performance.now(); freeze0 = 0;
    sync(S.hasAudio && A() ? A().now() : pos);
    return Promise.resolve();
  }
  function pause() { if (playing) pos = time(); playing = false; pauseAll(); redraw(); }
  function seek(t) {
    pos = cl(t, 0, total());
    pos0 = last = pos; wall0 = performance.now(); freeze0 = 0;
    sync(t);
  }
  function elAt(t) { var f = locate(seqT(t)); return f ? f.c.el : null; }

  /* ---------- frames ---------- */
  function frameAt(t) {
    if (!L.length) return null;
    var f = locate(seqT(t)), r = { el: f.c.el, clip: f.c, t: f.local, index: f.i };
    tr = null;
    if (trans !== "cut" && f.i + 1 < L.length) {
      var rem = len(f.c) - f.local;
      if (rem < X) {
        var n = L[f.i + 1], mix = 1 - rem / X;
        if (trans === "cross") { r.next = { el: n.el, clip: n, t: 0 }; r.mix = mix; }
        else tr = { c: f.c, local: f.local, n: n, mix: mix, kind: trans };
      }
    }
    return r;
  }
  /* cover-fit one source into a rect; returns its spare width and height for panning */
  function cover(ctx, el, type, R, z, px, py, kb, p) {
    var vw, vh;
    if (type === "video") { if (el.readyState < 2 || !el.videoWidth) return null; vw = el.videoWidth; vh = el.videoHeight; }
    else { if (!el.complete || !el.naturalWidth) return null; vw = el.naturalWidth; vh = el.naturalHeight; }
    if (type === "image") {
      z *= 1 + KB * p;
      px = cl(px + kb * (p - 0.5) * 0.8, -1, 1);
      py = cl(py + kb * (p - 0.5) * 0.4, -1, 1);
    }
    var sc = Math.max(R[2] / vw, R[3] / vh) * z, dw = vw * sc, dh = vh * sc, ex = dw - R[2], ey = dh - R[3];
    ctx.drawImage(el, R[0] - ex / 2 + (px * ex) / 2, R[1] - ey / 2 + (py * ey) / 2, dw, dh);
    return { ex: ex, ey: ey };
  }
  function divW(W, H) { return Math.max(2, 6 * Math.min(W, H) / 1080); }
  function rects(c, W, H) {
    var g = divW(W, H) / 2;
    if (c.lay === "lr") return { a: [W / 2 + g, 0, W / 2 - g, H], b: [0, 0, W / 2 - g, H], d: [W / 2 - g, 0, 2 * g, H] };
    return { a: [0, 0, W, H / 2 - g], b: [0, H / 2 + g, W, H / 2 - g], d: [0, H / 2 - g, W, 2 * g] };
  }
  function clipRect(ctx, R) { ctx.beginPath(); ctx.rect(R[0], R[1], R[2], R[3]); ctx.clip(); }
  function drawClip(ctx, W, H, c, local, main) {
    var p = cl(local / len(c), 0, 1);
    if (c.lay === "full" || !c.lay || !c.b) {
      var r = cover(ctx, c.el, c.type, [0, 0, W, H], S.zoom, S.panX, S.panY, c.kb, p);
      if (main) { hit = null; if (r) { S._ex = r.ex; S._ey = r.ey; } }
      return !!r;
    }
    var R = rects(c, W, H), b = c.b, ra, rb;
    ctx.save(); clipRect(ctx, R.a); ra = cover(ctx, c.el, c.type, R.a, c.ha.z, c.ha.x, c.ha.y, c.kb, p); ctx.restore();
    ctx.save(); clipRect(ctx, R.b); rb = cover(ctx, b.el, b.type, R.b, b.z, b.x, b.y, b.kb, p); ctx.restore();
    ctx.save(); ctx.fillStyle = "#fff"; ctx.fillRect(R.d[0], R.d[1], R.d[2], R.d[3]); ctx.restore();
    if (main) { S._ex = S._ey = 0; hit = { c: c, a: R.a, b: R.b, ea: ra, eb: rb }; }
    return true;
  }
  function scaled(ctx, W, H, s) { ctx.translate(W / 2, H / 2); ctx.scale(s, s); ctx.translate(-W / 2, -H / 2); }
  function paint(ctx, W, H, c, local, main) {
    if (!(main && tr && tr.c === c && tr.local === local)) return drawClip(ctx, W, H, c, local, main);
    var e = tr.mix * tr.mix * (3 - 2 * tr.mix), a = ctx.globalAlpha;
    if (tr.kind === "slide") {
      ctx.save(); ctx.translate(e * W, 0); drawClip(ctx, W, H, c, local, true); ctx.restore();
      ctx.save(); ctx.translate(-(1 - e) * W, 0); drawClip(ctx, W, H, tr.n, 0, false); ctx.restore();
    } else {
      ctx.save(); scaled(ctx, W, H, 1 + 0.25 * e); drawClip(ctx, W, H, c, local, true); ctx.restore();
      ctx.save(); ctx.globalAlpha = a * e; scaled(ctx, W, H, 1.25 - 0.25 * e); drawClip(ctx, W, H, tr.n, 0, false); ctx.restore();
    }
    hit = null;
    return true;
  }

  /* ---------- list changes ---------- */
  function dims(c) { return c.type === "video" ? [c.el.videoWidth, c.el.videoHeight] : [c.el.naturalWidth, c.el.naturalHeight]; }
  function changed(keepSel) {
    L.forEach(function (c) { if (!c.lay) c.lay = "full"; if (!c.ha) c.ha = { x: 0, y: 0, z: 1 }; });
    S.hasVideo = L.length > 0;
    sel = cl(sel, 0, Math.max(0, L.length - 1));
    if (L[0]) {
      var d = dims(L[0]);
      if (d[0] && d[1]) { var r = d[0] / d[1], af = r > 1.2 ? "16:9" : r < 0.83 ? "9:16" : "1:1"; if (af !== S.autoFrame) { S.autoFrame = af; if (A() && A().resize) A().resize(); } }
    }
    pos = cl(pos, 0, total());
    if (A()) { if (!S.hasAudio) NB.retime(A().dur()); A().renderChunks(); }
    lastLive = -2;
    render();
    redraw();
  }
  function srcUsed(src, except) {
    return src === (vid.currentSrc || vid.src) || L.some(function (c) { return (c !== except && c.src === src) || (c.b && c.b !== except && c.b.src === src); });
  }
  function drop(c) {
    if (c.type === "video") {
      c.el.pause();
      if (c.el !== vid) { c.el.removeAttribute("src"); try { c.el.load(); } catch (e) {} if (c.el.parentNode) c.el.parentNode.removeChild(c.el); }
    }
    if (c.src && c.src.indexOf("blob:") === 0 && !srcUsed(c.src, c)) URL.revokeObjectURL(c.src);
    if (c.b) dropB(c.b);
  }
  function dropB(b) {
    if (b.type === "video") { b.el.pause(); b.el.removeAttribute("src"); try { b.el.load(); } catch (e) {} if (b.el.parentNode) b.el.parentNode.removeChild(b.el); }
    if (b.src && b.src.indexOf("blob:") === 0 && !srcUsed(b.src, b)) URL.revokeObjectURL(b.src);
  }
  function cloneB(b) {
    var n = { type: b.type, src: b.src, in: b.in, dur: b.dur, vol: b.vol, muted: b.muted, name: b.name, own: b.own, from: b.from, x: b.x, y: b.y, z: b.z, kb: b.kb };
    n.el = b.type === "video" ? makeVideo(b.src) : makeImage(b.src);
    return n;
  }
  function clone(c) {
    var n = { id: ++uid, type: c.type, src: c.src, in: c.in, out: c.out, vol: c.vol, muted: c.muted, name: c.name, dur: c.dur, kb: -c.kb };
    n.el = c.type === "video" ? makeVideo(c.src) : makeImage(c.src);
    n.lay = c.lay || "full";
    n.ha = c.ha ? { x: c.ha.x, y: c.ha.y, z: c.ha.z } : { x: 0, y: 0, z: 1 };
    if (c.b) n.b = cloneB(c.b);
    return n;
  }
  /* second half taken from another clip: its own element, starting at that clip's in-point */
  function halfFrom(o) {
    return { type: o.type, src: o.src, in: o.type === "video" ? o.in : 0, dur: o.dur, vol: 1, muted: true, name: o.name, own: false, from: o.id, x: 0, y: 0, z: 1, kb: -o.kb,
      el: o.type === "video" ? makeVideo(o.src) : makeImage(o.src) };
  }
  function setB(c, nb) { var old = c.b; c.b = nb; if (old) dropB(old); changed(); }
  function stopIfPlaying() { if (A() && playing) A().seek(A().tnow()); if (playing && NB.app) { var b = $("playBtn"); if (b) b.click(); } }

  function move(i, d) { var j = i + d; if (j < 0 || j >= L.length) return; stopIfPlaying(); var t = L[i]; L[i] = L[j]; L[j] = t; sel = j; changed(); }
  function del(i) { stopIfPlaying(); var c = L.splice(i, 1)[0]; if (c) drop(c); if (sel >= L.length) sel = L.length - 1; changed(); }
  function dup(i) { stopIfPlaying(); var n = clone(L[i]); L.splice(i + 1, 0, n); sel = i + 1; changed(); }
  function split() {
    if (!L.length || !A()) return;
    stopIfPlaying();
    var q = seqT(A().now()), f = locate(q), i = f.i;
    var s = L[sel] ? startOf(sel) : 0;
    if (L[sel] && q > s && q < s + len(L[sel])) { i = sel; f = { c: L[sel], local: q - s }; }
    var c = f.c, at = f.local;
    if (at < 0.1 || len(c) - at < 0.1) { msg("پلې‌هېډ د کلیپ منځ ته یوسئ، بیا یې پرې کړئ."); return; }
    var n = clone(c);
    n.kb = c.kb;
    c.out = r1(c.in + at) === c.in ? c.in + at : c.in + at;
    n.in = c.out;
    if (c.type === "image") { n.in = 0; n.out = Math.max(0.1, n.out - at); }
    if (n.b && n.b.type === "video") n.b.in = Math.min(n.b.in + at, Math.max(0, (n.b.dur || 0) - 0.1));
    L.splice(i + 1, 0, n);
    sel = i + 1;
    msg("کلیپ په دوو برخو ووېشل شو.");
    changed();
  }
  function msg(t) { $("clipMsg").textContent = t; }

  /* ---------- adding files ---------- */
  function nameOf(f) { return (f.name || "").replace(/\.[^.]+$/, "") || "کلیپ"; }
  $("clipFile").addEventListener("change", function () {
    var files = Array.prototype.slice.call(this.files || []);
    this.value = "";
    if (!files.length) return;
    msg("کلیپونه پورته کېږي…");
    var chain = Promise.resolve(), added = 0, failed = 0;
    files.forEach(function (f) {
      chain = chain.then(function () {
        var src = URL.createObjectURL(f), isImg = /^image\//.test(f.type);
        var p = isImg ? loadImage(src) : loadVideo(src);
        return p.then(function (el) {
          var c = { id: ++uid, type: isImg ? "image" : "video", el: el, src: src, in: 0, out: isImg ? IMG_LEN : el.duration, vol: 1, muted: isImg, name: nameOf(f), dur: isImg ? 0 : el.duration, kb: kbDir };
          kbDir = -kbDir;
          L.push(c); sel = L.length - 1; added++;
          changed();
        }, function () { failed++; URL.revokeObjectURL(src); });
      });
    });
    chain.then(function () {
      msg(failed ? fa(failed) + " فایل پرانیستل نه شو." : fa(added) + " کلیپ زیات شو.");
    });
  });

  /* the video tab's video is clip 1 */
  vid.addEventListener("loadedmetadata", function () {
    var d = vid.duration; if (!isFinite(d) || d <= 0) return;
    hook(vid);
    var src = vid.currentSrc || vid.src, c = null;
    L.forEach(function (x) { if (x.el === vid) c = x; });
    var nm = ($("videoName").textContent || "").replace(/\.[^.]+$/, "") || "وېډيو";
    if (c) { if (c.src !== src) { c.src = src; c.in = 0; c.out = d; c.dur = d; c.name = nm; } }
    else { L.unshift({ id: ++uid, type: "video", el: vid, src: src, in: 0, out: d, vol: 1, muted: false, name: nm, dur: d, kb: 1 }); sel = 0; }
    changed();
  });

  /* ---------- UI ---------- */
  var list = $("clipList");
  function btn(txt, label, fn) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "x-clip-b"; b.textContent = txt; b.setAttribute("aria-label", label);
    b.onclick = function (e) { e.stopPropagation(); fn(); };
    return b;
  }
  function render() {
    list.innerHTML = "";
    $("clipEmpty").hidden = L.length > 0;
    L.forEach(function (c, i) {
      var li = document.createElement("li");
      if (i === sel) li.className = "sel";
      var n = document.createElement("span"); n.className = "x-clip-n"; n.textContent = fa(i + 1);
      var tx = document.createElement("span"); tx.className = "x-clip-x";
      var nm = document.createElement("b"); nm.textContent = c.name;
      var sm = document.createElement("small"); sm.textContent = (c.type === "video" ? "وېډيو" : "انځور") + " · " + fa(len(c).toFixed(1)) + " ث" + (c.lay && c.lay !== "full" && c.b ? " · دوه برخې" : "");
      tx.appendChild(nm); tx.appendChild(sm);
      li.appendChild(n); li.appendChild(tx);
      var up = btn("↑", "پورته", function () { move(i, -1); }), dn = btn("↓", "ښکته", function () { move(i, 1); });
      up.disabled = i === 0; dn.disabled = i === L.length - 1;
      li.appendChild(up); li.appendChild(dn);
      li.appendChild(btn("⧉", "دوه ګونی کول", function () { dup(i); }));
      li.appendChild(btn("✕", "ړنګول", function () { del(i); }));
      li.onclick = function () { sel = i; if (!playing && A()) A().seek(startOf(i) + 0.01); render(); };
      list.appendChild(li);
    });
    editor();
  }
  function editor() {
    var c = L[sel], box = $("clipEdit");
    box.hidden = !c;
    if (!c) return;
    $("clipEditTitle").textContent = "کلیپ " + fa(sel + 1) + " — " + c.name;
    var isV = c.type === "video";
    $("trimWrap").hidden = !isV; $("imgLenWrap").hidden = isV; $("clipAudio").hidden = !isV;
    if (isV) {
      $("clipIn").value = c.in.toFixed(1); $("clipOut").value = c.out.toFixed(1);
      $("clipIn").max = c.dur.toFixed(1); $("clipOut").max = c.dur.toFixed(1);
      $("trimDur").textContent = fa(c.dur.toFixed(1)) + " ث";
      bar();
      $("clipVol").value = Math.round(c.vol * 100);
      $("clipVolLbl").textContent = fa(Math.round(c.vol * 100)) + "٪";
      $("clipMute").checked = c.muted;
    } else $("clipLen").value = len(c).toFixed(1);
    halfUI(c);
    lastHead = "";
  }
  function opt(sel, v, t) { var o = document.createElement("option"); o.value = v; o.textContent = t; sel.appendChild(o); }
  function halfUI(c) {
    var lay = c.lay || "full", b = c.b;
    $("layoutSeg").querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x.dataset.v === lay); });
    $("halfWrap").hidden = lay === "full";
    if (lay === "full") return;
    var pk = $("halfPick"), cur = "";
    pk.innerHTML = "";
    if (!b) opt(pk, "", "— انتخاب کړئ —");
    else if (b.own || !L.some(function (o) { return o.id === b.from; })) { opt(pk, "cur", b.name + (b.type === "video" ? " (وېډيو)" : " (انځور)")); cur = "cur"; }
    L.forEach(function (o, i) {
      if (o === c) return;
      opt(pk, "c:" + o.id, "کلیپ " + fa(i + 1) + " — " + o.name);
      if (b && !b.own && b.from === o.id) cur = "c:" + o.id;
    });
    opt(pk, "new", "+ نوی فایل");
    pk.value = cur;
    var isV = !!b && b.type === "video";
    $("halfInWrap").hidden = !isV;
    if (isV) { $("halfIn").value = b.in.toFixed(1); $("halfIn").max = Math.max(0, b.dur - 0.1).toFixed(1); $("halfMute").checked = b.muted; }
    $("zoomA").value = Math.round(c.ha.z * 100); $("zoomALbl").textContent = fa(Math.round(c.ha.z * 100)) + "٪";
    $("zoomB").disabled = !b;
    var zb = b ? Math.round(b.z * 100) : 100;
    $("zoomB").value = zb; $("zoomBLbl").textContent = fa(zb) + "٪";
  }
  function seekSel() { if (A() && !playing && L[sel]) A().seek(startOf(sel) + 0.01); redraw(); }
  $("layoutSeg").querySelectorAll("button").forEach(function (x) {
    x.addEventListener("click", function () {
      var c = L[sel]; if (!c) return;
      c.lay = x.dataset.v;
      if (c.lay !== "full" && !c.b) {
        var o = null; L.forEach(function (k) { if (!o && k !== c) o = k; });
        if (o) c.b = halfFrom(o);
      }
      changed(); seekSel();
    });
  });
  var halfFor = null;
  $("halfPick").addEventListener("change", function () {
    var c = L[sel], v = this.value; if (!c) return;
    if (v === "new") { halfFor = c; halfUI(c); $("halfFile").click(); return; }
    if (v.indexOf("c:") === 0) {
      var id = +v.slice(2), o = null;
      L.forEach(function (k) { if (k.id === id) o = k; });
      if (o) { setB(c, halfFrom(o)); seekSel(); }
    }
  });
  $("halfFile").addEventListener("change", function () {
    var f = (this.files || [])[0], c = halfFor;
    this.value = ""; halfFor = null;
    if (!f || !c) return;
    var src = URL.createObjectURL(f), isImg = /^image\//.test(f.type);
    msg("دویمه برخه پورته کېږي…");
    (isImg ? loadImage(src) : loadVideo(src)).then(function (el) {
      if (L.indexOf(c) < 0) { if (!isImg) dropB({ type: "video", el: el, src: src }); else URL.revokeObjectURL(src); return; }
      var nb = { type: isImg ? "image" : "video", el: el, src: src, in: 0, dur: isImg ? 0 : el.duration, vol: 1, muted: true, name: nameOf(f), own: true, from: 0, x: 0, y: 0, z: 1, kb: kbDir };
      kbDir = -kbDir;
      setB(c, nb); seekSel();
      msg("دویمه برخه زیاته شوه.");
    }, function () { URL.revokeObjectURL(src); msg("فایل پرانیستل نه شو."); });
  });
  $("halfIn").addEventListener("change", function () {
    var c = L[sel], b = c && c.b; if (!b || b.type !== "video") return;
    b.in = cl(r1(parseFloat(this.value) || 0), 0, Math.max(0, b.dur - 0.1));
    this.value = b.in.toFixed(1);
    seekSel();
  });
  $("halfMute").addEventListener("change", function () { var c = L[sel]; if (c && c.b) { c.b.muted = this.checked; redraw(); } });
  $("zoomA").addEventListener("input", function () { var c = L[sel]; if (!c) return; c.ha.z = this.value / 100; $("zoomALbl").textContent = fa(this.value) + "٪"; redraw(); });
  $("zoomB").addEventListener("input", function () { var c = L[sel]; if (!c || !c.b) return; c.b.z = this.value / 100; $("zoomBLbl").textContent = fa(this.value) + "٪"; redraw(); });

  /* per-half pan: drag a half on the preview while paused (runs before the page's own pan drag) */
  var cv = $("cv"), hd = null;
  function inR(R, x, y) { return x >= R[0] && x <= R[0] + R[2] && y >= R[1] && y <= R[1] + R[3]; }
  cv.addEventListener("pointerdown", function (e) {
    if (playing || !hit || !hit.c || hit.c.lay === "full" || !hit.c.b) return;
    var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * (cv.width / r.width), y = (e.clientY - r.top) * (cv.height / r.height);
    var w = inR(hit.a, x, y) ? "a" : inR(hit.b, x, y) ? "b" : null;
    if (!w) return;
    e.stopImmediatePropagation(); e.preventDefault();
    hd = { w: w, c: hit.c, x: e.clientX, y: e.clientY };
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    cv.style.cursor = "grabbing";
  }, true);
  cv.addEventListener("pointermove", function (e) {
    if (!hd) return;
    e.stopImmediatePropagation();
    var k = cv.width / cv.getBoundingClientRect().width, dx = (e.clientX - hd.x) * k, dy = (e.clientY - hd.y) * k;
    hd.x = e.clientX; hd.y = e.clientY;
    var h = hd.w === "a" ? hd.c.ha : hd.c.b, ex = hit && hit.c === hd.c ? (hd.w === "a" ? hit.ea : hit.eb) : null;
    if (!h || !ex) return;
    if (ex.ex > 1) h.x = cl(h.x + dx / (ex.ex / 2), -1, 1);
    if (ex.ey > 1) h.y = cl(h.y + dy / (ex.ey / 2), -1, 1);
    redraw();
  }, true);
  ["pointerup", "pointercancel"].forEach(function (ev) { cv.addEventListener(ev, function () { if (hd) { hd = null; cv.style.cursor = "grab"; } }, true); });
  function bar() {
    var c = L[sel]; if (!c || c.type !== "video" || !c.dur) return;
    $("trimSel").style.right = ((c.in / c.dur) * 100).toFixed(2) + "%";
    $("trimSel").style.width = (((c.out - c.in) / c.dur) * 100).toFixed(2) + "%";
  }
  function headMark(q) {
    var c = L[sel], h = $("trimHead");
    if (!c || c.type !== "video" || !c.dur) return;
    var s = startOf(sel), on = q >= s && q <= s + len(c), key = on ? ((c.in + q - s) / c.dur).toFixed(3) : "off";
    if (key === lastHead) return;
    lastHead = key;
    h.hidden = !on;
    if (on) h.style.right = (+key * 100).toFixed(2) + "%";
  }
  function setIn(v) { var c = L[sel]; c.in = cl(r1(v), 0, c.out - 0.1); }
  function setOut(v) { var c = L[sel]; c.out = cl(r1(v), c.in + 0.1, c.dur); }
  function trimDone(which) {
    var c = L[sel]; if (!c) return;
    if (A() && !playing) A().seek(startOf(sel) + (which === "out" ? len(c) - 0.05 : 0.01));
    changed();
  }
  $("clipIn").addEventListener("change", function () { if (!L[sel]) return; setIn(parseFloat(this.value) || 0); trimDone("in"); });
  $("clipOut").addEventListener("change", function () { if (!L[sel]) return; setOut(parseFloat(this.value) || 0); trimDone("out"); });
  $("clipLen").addEventListener("change", function () {
    var c = L[sel]; if (!c) return;
    c.in = 0; c.out = cl(r1(parseFloat(this.value) || IMG_LEN), 0.5, 60);
    changed();
  });
  $("clipVol").addEventListener("input", function () {
    var c = L[sel]; if (!c) return;
    c.vol = this.value / 100; $("clipVolLbl").textContent = fa(this.value) + "٪"; redraw();
  });
  $("clipMute").addEventListener("change", function () { var c = L[sel]; if (c) { c.muted = this.checked; redraw(); } });
  $("splitBtn").onclick = split;

  /* drag the trim bar's ends */
  var tb = $("trimBar"), tdrag = null;
  function frac(e) { var r = tb.getBoundingClientRect(); return cl((r.right - e.clientX) / r.width, 0, 1); }
  tb.addEventListener("pointerdown", function (e) {
    var c = L[sel]; if (!c || c.type !== "video") return;
    var v = frac(e) * c.dur;
    tdrag = Math.abs(v - c.in) <= Math.abs(v - c.out) ? "in" : "out";
    tb.setPointerCapture(e.pointerId);
    tmove(e);
  });
  function tmove(e) {
    if (!tdrag) return;
    var c = L[sel], v = frac(e) * c.dur;
    if (tdrag === "in") setIn(v); else setOut(v);
    $("clipIn").value = c.in.toFixed(1); $("clipOut").value = c.out.toFixed(1);
    bar();
    if (A() && !playing) A().seek(startOf(sel) + (tdrag === "out" ? len(c) - 0.05 : 0.01));
  }
  tb.addEventListener("pointermove", tmove);
  ["pointerup", "pointercancel"].forEach(function (ev) { tb.addEventListener(ev, function () { if (tdrag) { var w = tdrag; tdrag = null; trimDone(w); } }); });
  tb.addEventListener("keydown", function (e) {
    var c = L[sel]; if (!c || c.type !== "video") return;
    var k = e.key, d = k === "ArrowLeft" ? 0.1 : k === "ArrowRight" ? -0.1 : 0;
    if (!d) return;
    e.preventDefault();
    if (e.shiftKey) setOut(c.out + d); else setIn(c.in + d);
    trimDone(e.shiftKey ? "out" : "in");
  });

  var xs = $("xfadeSeg");
  xs.querySelectorAll("button").forEach(function (b) {
    b.addEventListener("click", function () {
      xs.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); });
      trans = b.dataset.v; redraw();
    });
  });

  /* rebuild the list from a saved project (projects.js); each item has a blob URL in src */
  function restore(arr) {
    var map = {}, made = [];
    arr.forEach(function (o) {
      if (!o || !o.src) return;
      var c = { id: ++uid, type: o.type, src: o.src, in: o.in, out: o.out, vol: o.vol, muted: o.muted, name: o.name, dur: o.dur, kb: o.kb || 1,
        lay: o.lay || "full", ha: o.ha || { x: 0, y: 0, z: 1 } };
      c.el = c.type === "video" ? makeVideo(c.src) : makeImage(c.src);
      map[o.id] = c.id; L.push(c); made.push([c, o.b]);
    });
    made.forEach(function (p) {
      var b = p[1]; if (!b || !b.src) return;
      p[0].b = { type: b.type, src: b.src, in: b.in || 0, dur: b.dur, vol: b.vol, muted: b.muted, name: b.name, own: b.own, from: map[b.from] || 0, x: b.x || 0, y: b.y || 0, z: b.z || 1, kb: b.kb || 1,
        el: b.type === "video" ? makeVideo(b.src) : makeImage(b.src) };
    });
    sel = 0;
    changed();
  }

  var api = (window.Clips = {
    restore: restore,
    list: L, duration: total, time: time, play: play, pause: pause, seek: seek, sync: sync,
    frameAt: frameAt, paint: paint, elAt: elAt, connect: connect, setBase: setBase,
    startOf: startOf, isPlaying: function () { return playing; }, onEnd: null
  });
  window.NBSeq = { duration: total };
  render();
})();
