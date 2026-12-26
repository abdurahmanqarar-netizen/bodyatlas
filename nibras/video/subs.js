/* Al-Nibras: subtitle tab — style presets, position, alignment, animation, drag on preview */
(function () {
  var S = NB.S, $ = function (id) { return document.getElementById(id); };
  var cv = $("cv"), stage = document.querySelector(".stage");
  function redraw() { if (NB.app) NB.app.redraw(); }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  /* pick one button in a group */
  function pick(id, fn) {
    var box = $(id);
    box.querySelectorAll("button").forEach(function (b) {
      b.addEventListener("click", function () {
        box.querySelectorAll("button").forEach(function (x) {
          x.classList.toggle("on", x === b);
          if (x.hasAttribute("role")) x.setAttribute("aria-checked", x === b ? "true" : "false");
        });
        fn(b.dataset.v); redraw();
      });
    });
  }

  /* style presets with mini previews */
  var presets = Array.prototype.slice.call(document.querySelectorAll("#capStyleList .x-preset"));
  function drawPreviews() {
    presets.forEach(function (b) {
      var c = b.querySelector("canvas");
      try { NB.capPreview(c.getContext("2d"), c.width, c.height, b.dataset.v); } catch (e) {}
      b.setAttribute("aria-checked", b.classList.contains("on") ? "true" : "false");
    });
  }
  pick("capStyleList", function (v) { S.capStyle = v; });
  drawPreviews();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawPreviews);
  if (document.fonts && document.fonts.load) document.fonts.load('700 40px "Bahij Janna"').then(drawPreviews, function () {});

  /* position */
  $("capPosSeg").querySelectorAll("button").forEach(function (b) {
    b.addEventListener("click", function () { S.capY = null; redraw(); });
  });
  var yr = $("capYRange"), yrActive = false;
  yr.addEventListener("input", function () { yrActive = true; S.capY = +yr.value; redraw(); });
  yr.addEventListener("change", function () { yrActive = false; });
  setInterval(function () {
    if (yrActive || capDrag) return;
    var v = S.capY != null ? S.capY : S._capCY;
    if (v != null && Math.abs(+yr.value - v) > 0.004) yr.value = v.toFixed(3);
  }, 200);

  pick("capAlignSeg", function (v) { S.capAlign = v; S.capX = null; });

  /* animation */
  pick("animList", function (v) { S.anim = v; S._ci = -2; });
  pick("animSpeedSeg", function (v) { S.animSpeed = v; S._ci = -2; });

  /* drag the caption on the preview */
  var capDrag = null;
  function pt(e) {
    var r = cv.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * cv.width) / r.width, y: ((e.clientY - r.top) * cv.height) / r.height, k: cv.height / r.height };
  }
  function hit(p) {
    var R = S._capRect, g = 10 * p.k;
    return R && p.x >= R.x - g && p.x <= R.x + R.w + g && p.y >= R.y - g && p.y <= R.y + R.h + g;
  }
  function busy() { return $("app").classList.contains("busy"); }
  stage.addEventListener("pointerdown", function (e) {
    if (e.target !== cv || busy()) return;
    var p = pt(e);
    if (!hit(p)) return;
    e.stopPropagation(); e.preventDefault();
    var R = S._capRect;
    capDrag = { dx: p.x - (R.x + R.w / 2), dy: p.y - (R.y + R.h / 2) };
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    cv.style.cursor = "grabbing";
  }, true);
  stage.addEventListener("pointermove", function (e) {
    if (!capDrag) {
      if (e.target === cv && !busy() && e.pointerType === "mouse") cv.style.cursor = hit(pt(e)) ? "move" : "grab";
      return;
    }
    e.stopPropagation();
    var p = pt(e);
    S.capY = clamp((p.y - capDrag.dy) / cv.height);
    if (S.capStyle !== "strip") S.capX = clamp((p.x - capDrag.dx) / cv.width);
    redraw();
  }, true);
  ["pointerup", "pointercancel"].forEach(function (ev) {
    stage.addEventListener(ev, function (e) {
      if (!capDrag) return;
      e.stopPropagation();
      capDrag = null; cv.style.cursor = "grab";
    }, true);
  });
})();
