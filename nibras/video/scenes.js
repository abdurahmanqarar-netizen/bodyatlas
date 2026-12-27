/* Al-Nibras: sentence-by-sentence captions matched to detected video scenes (no-audio mode) */
(function () {
  var S = NB.S, A = NB.app, $ = function (id) { return document.getElementById(id); };
  var vid = $("vid");
  S.capMode = "sentence";
  S.scenes = [];

  var origRetime = NB.retime;
  function sceneMode() { return !S.hasAudio && S.capMode === "sentence"; }
  function wt(ch) {
    var w = 0;
    ch.forEach(function (t) { w += t.t.length + 1; });
    if (ch.length && ch[ch.length - 1].br) w += 2;
    return w;
  }
  function setStarts(arr) { S.starts.length = 0; arr.forEach(function (v) { S.starts.push(v); }); }

  /* ---------- sentences → scenes ---------- */
  function assign(D) {
    var n = S.chunks.length;
    if (!n || !D) { origRetime(D); return; }
    var cuts = S.scenes.filter(function (t) { return t > 0.05 && t < D - 0.3; });
    if (!cuts.length) { origRetime(D); return; }
    var w = S.chunks.map(wt), tot = 0, cum = [], st = [0], i, j, k;
    w.forEach(function (v) { cum.push(tot); tot += v; });
    if (n <= cuts.length + 1) {
      /* each sentence takes one or more whole scenes: pick the cut nearest its proportional start */
      var prev = -1;
      for (i = 1; i < n; i++) {
        var ideal = (D * cum[i]) / tot, lo = prev + 1, hi = cuts.length - (n - i), best = lo;
        for (j = lo; j <= hi; j++) if (Math.abs(cuts[j] - ideal) < Math.abs(cuts[best] - ideal)) best = j;
        st[i] = cuts[best]; prev = best;
      }
    } else {
      /* more sentences than scenes: every scene opens a sentence, the longer scenes get split */
      var b = [0].concat(cuts, [D]), m = b.length - 1, cnt = [], extra = n - m;
      for (k = 0; k < m; k++) cnt.push(1);
      while (extra-- > 0) {
        var bk = 0, bv = -1;
        for (k = 0; k < m; k++) { var v = (b[k + 1] - b[k]) / (cnt[k] + 1); if (v > bv) { bv = v; bk = k; } }
        cnt[bk]++;
      }
      i = 0; st = [];
      for (k = 0; k < m; k++) {
        var a = b[k], span = b[k + 1] - a, sw = 0, acc = 0, q;
        for (q = 0; q < cnt[k]; q++) sw += w[i + q];
        for (q = 0; q < cnt[k]; q++) { st[i + q] = a + (sw ? (span * acc) / sw : 0); acc += w[i + q]; }
        i += cnt[k];
      }
    }
    setStarts(st);
  }
  NB.retime = function (D, i, from) {
    if (!i && !from && sceneMode()) assign(D);
    else origRetime(D, i, from);
  };

  /* ---------- status, ticks, UI ---------- */
  function status(t) { document.querySelectorAll(".x-scenemsg").forEach(function (e) { e.textContent = t; }); }
  function ticks() {
    var box = $("sceneTicks"), D = A.dur();
    box.innerHTML = "";
    if (S.hasAudio || !D) return;
    S.scenes.forEach(function (t) {
      if (t <= 0.05 || t >= D) return;
      var s = document.createElement("span");
      s.style.right = ((t / D) * 100).toFixed(2) + "%";
      box.appendChild(s);
    });
  }
  function refresh() {
    if (!S.hasAudio) NB.retime(A.dur());
    A.renderChunks(); A.redraw(); ticks();
  }
  function ui() {
    $("capModeField").hidden = S.hasAudio;
    $("sceneTools").hidden = S.hasAudio;
    $("markHint").textContent = S.hasAudio
      ? "اوډيو واورئ او د هرې برخې په پیل کې تڼۍ ووهئ."
      : "وېډيو وګورئ او د هرې جملې په پیل کې تڼۍ ووهئ.";
    ticks();
  }
  NB.onAudioUI = ui;

  var modeBox = $("capModeSeg");
  modeBox.querySelectorAll("button").forEach(function (b) {
    b.onclick = function () {
      modeBox.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); });
      S.capMode = b.dataset.v;
      refresh();
    };
  });

  $("equalSplit").onclick = function () {
    var D = A.dur(), n = S.chunks.length, st = [];
    for (var i = 0; i < n; i++) st.push((D * i) / n);
    setStarts(st);
    A.renderChunks(); A.redraw();
  };
  $("redetect").onclick = function () { detect(); };

  /* ---------- scene detection ---------- */
  var token = 0;
  function finish(my, cuts, failed) {
    if (my !== token) return;
    $("redetect").disabled = false;
    S.scenes = [0].concat(cuts);
    if (cuts.length) status(NB.fa(cuts.length + 1) + " صحنې وموندل شوې.");
    else status(failed ? "صحنې ونه پېژندل شوې؛ جملې د اوږدوالي له مخې ویشل شوې." : "هېڅ پرې کېدنه ونه موندل شوه؛ جملې د اوږدوالي له مخې ویشل شوې.");
    refresh();
  }
  function seekTo(el, t) {
    return new Promise(function (res) {
      var done = false;
      function fin() { if (done) return; done = true; el.removeEventListener("seeked", fin); res(); }
      el.addEventListener("seeked", fin);
      setTimeout(fin, 2500);
      el.currentTime = t;
    });
  }
  function detect() {
    var my = ++token;
    S.scenes = []; ticks();
    var c0 = window.Clips && Clips.list[0];
    var src = vid.currentSrc || vid.src || (c0 && c0.type === "video" ? c0.src : "");
    if (!S.hasVideo || !src) { status(""); return; }
    $("redetect").disabled = true;
    status("صحنې پېژندل کېږي… ۰٪");
    var sv = document.createElement("video");
    sv.muted = true; sv.playsInline = true; sv.setAttribute("playsinline", ""); sv.preload = "auto";
    var c = document.createElement("canvas"); c.width = 64; c.height = 36;
    var g = c.getContext("2d", { willReadFrequently: true });
    var started = false;
    function cleanup() { sv.removeAttribute("src"); try { sv.load(); } catch (e) {} }
    var guard = setTimeout(function () { if (!started) { cleanup(); finish(my, [], true); } }, 15000);
    sv.onerror = function () { if (!started) { clearTimeout(guard); cleanup(); finish(my, [], true); } };
    sv.addEventListener("loadeddata", function () {
      if (started) return;
      started = true; clearTimeout(guard);
      run(my, sv, g).then(function (cuts) { cleanup(); finish(my, cuts, false); },
        function () { cleanup(); finish(my, [], true); });
    });
    sv.src = src;
    sv.load();
  }
  function sample(g, sv) {
    g.drawImage(sv, 0, 0, 64, 36);
    var d = g.getImageData(0, 0, 64, 36).data, N = 64 * 36, lum = new Float32Array(N), hist = new Float32Array(64);
    for (var p = 0, q = 0; p < N; p++, q += 4) {
      var r = d[q], gg = d[q + 1], b = d[q + 2];
      lum[p] = 0.299 * r + 0.587 * gg + 0.114 * b;
      hist[((r >> 6) << 4) | ((gg >> 6) << 2) | (b >> 6)]++;
    }
    return { lum: lum, hist: hist, N: N };
  }
  function diff(a, b) {
    var ld = 0, hd = 0, k;
    for (k = 0; k < a.N; k++) ld += Math.abs(a.lum[k] - b.lum[k]);
    for (k = 0; k < 64; k++) hd += Math.abs(a.hist[k] - b.hist[k]);
    return 0.5 * (ld / a.N / 255) + 0.5 * (hd / (2 * a.N));
  }
  async function run(my, sv, g) {
    var D = sv.duration;
    if (!isFinite(D) || D <= 0) throw new Error("no duration");
    var step = Math.max(0.25, D / 1600), MIN = 1.2, cuts = [], hist = [], prev = null, last = 0, lastPct = -1;
    for (var t = 0.05; t < D - 0.05; t += step) {
      if (my !== token) return [];
      await seekTo(sv, t);
      if (my !== token) return [];
      var cur = sample(g, sv);
      if (prev) {
        var d = diff(prev, cur), isCut = false;
        if (hist.length >= 4) {
          var mean = 0, vs = 0;
          hist.forEach(function (x) { mean += x; }); mean /= hist.length;
          hist.forEach(function (x) { vs += (x - mean) * (x - mean); });
          var sd = Math.sqrt(vs / hist.length);
          isCut = d > Math.max(mean + 2.5 * sd, 0.1);
        } else isCut = d > 0.3;
        if (isCut && t - last >= MIN && D - t >= MIN) { cuts.push(t); last = t; }
        else if (!isCut) { hist.push(d); if (hist.length > 24) hist.shift(); }
      }
      prev = cur;
      var pct = Math.round((t / D) * 100);
      if (pct !== lastPct) { lastPct = pct; status("صحنې پېژندل کېږي… " + NB.fa(pct) + "٪"); }
    }
    return cuts;
  }

  vid.addEventListener("loadedmetadata", function () {
    S.scenes = [];
    if (!S.hasAudio) NB.retime(A.dur());
    detect();
  });

  ui();
})();
