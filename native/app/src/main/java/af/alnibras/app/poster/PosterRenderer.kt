package af.alnibras.app.poster

import android.graphics.Bitmap
import android.graphics.Canvas
import af.alnibras.app.common.Ctx2D
import af.alnibras.app.common.Dates
import af.alnibras.app.common.Fonts
import kotlin.math.PI
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Native port of nibras/poster/index.html drawing code. Same sizes, coordinates, colors and order.
 * Function names follow the web so the two can be compared side by side.
 */
class PosterRenderer(private val fonts: Fonts) {
    private lateinit var ctx: Ctx2D
    private lateinit var state: PosterState
    private var cvW = 0f
    private var cvH = 0f
    private val FOOT_H = 100f
    var logoRect: LogoRect? = null
        private set

    data class R(val x: Float, val y: Float, val w: Float, val h: Float)

    fun size(s: PosterState): IntArray = PosterState.SIZES[s.size] ?: intArrayOf(1080, 1080)

    /** draws the poster into [bmp] (must be the poster size) and returns the logo rect used for dragging */
    fun render(s: PosterState, bmp: Bitmap): LogoRect? {
        state = s
        bmp.eraseColor(0)
        ctx = Ctx2D(Canvas(bmp), fonts)
        val sz = size(s)
        val W = sz[0].toFloat(); val H = sz[1].toFloat()
        cvW = W; cvH = H
        ctx.direction = "rtl"
        ctx.textBaseline = "alphabetic"
        ctx.globalAlpha = 1
        logoRect = null
        when (s.template) {
            "half" -> drawHalfPanel(W, H)
            "breaking" -> drawBreaking(W, H)
            "banner" -> drawBanner(W, H)
            "flame" -> drawFlame(W, H)
            else -> drawClassic(W, H)
        }
        return logoRect
    }

    fun newBitmap(s: PosterState): Bitmap { val z = size(s); return Bitmap.createBitmap(z[0], z[1], Bitmap.Config.ARGB_8888) }

    private fun clamp(v: Float, a: Float, b: Float) = max(a, min(b, v))
    private val FONT_PI = PI

    // photo areas: one photo fills the poster; two share the area above the footer
    fun slotRects(s: PosterState, W: Float, H: Float): List<R> {
        if (s.template == "half") return listOf(R(W / 2, 0f, W / 2, H - FOOT_H))
        if (s.template == "banner") {
            val bg = bannerGeo(W, H)
            if (s.layout != 2) return listOf(R(0f, 0f, W, bg.ph))
            return listOf(R(0f, 0f, W, bg.ph), R(bg.cx - bg.cr, bg.cy - bg.cr, bg.cr * 2, bg.cr * 2))
        }
        if (s.template == "breaking" || s.template == "flame" || s.layout == 1) return listOf(R(0f, 0f, W, H))
        val A = H - FOOT_H
        if (s.split == "h") return listOf(R(W / 2, 0f, W / 2, A), R(0f, 0f, W / 2, A))
        return listOf(R(0f, 0f, W, A / 2), R(0f, A / 2, W, A / 2))
    }
    private fun slotRects(W: Float, H: Float) = slotRects(state, W, H)

    class G(val dw: Float, val dh: Float, val ex: Float, val ey: Float, val x: Float, val y: Float)
    // cover-fit, zoomed, with pan px/py in -1..1 of the overflow so edges never show
    fun geom(p: PhotoSlot, r: R): G {
        val img = p.img!!
        val iw = img.width.toFloat(); val ih = img.height.toFloat()
        val sc = max(r.w / iw, r.h / ih) * p.zoom
        val dw = iw * sc; val dh = ih * sc
        val ex = (dw - r.w) / 2; val ey = (dh - r.h) / 2
        return G(dw, dh, ex, ey, r.x + (r.w - dw) / 2 + p.px * ex, r.y + (r.h - dh) / 2 + p.py * ey)
    }

    // ---------- dates ----------
    private val MONTHS = listOf("جنوري", "فبروري", "مارچ", "اپرېل", "مۍ", "جون", "جولای", "اګست", "سپتمبر", "اکتوبر", "نومبر", "دسمبر")
    private fun pickedDate(): IntArray = Dates.parseIso(state.date) ?: Dates.todayLocal()
    private fun solarText(d: IntArray): String { val j = Dates.solar(d[0], d[1], d[2]); return Dates.fa(j[2]) + " " + Dates.SOLAR_MONTHS[j[1] - 1] + " " + Dates.fa(j[0]) + " ل" }
    private fun gregText(d: IntArray): String = Dates.fa(d[2]) + " " + MONTHS[d[1] - 1] + " " + Dates.fa(d[0]) + " م"
    fun dateLine(s: PosterState): String {
        val manual = s.dateManual.trim()
        if (manual.isNotEmpty()) return manual
        val d = Dates.parseIso(s.date) ?: Dates.todayLocal()
        if (s.dateMode == "solar") return solarText(d)
        if (s.dateMode == "greg") return gregText(d)
        return solarText(d) + " | " + gregText(d)
    }
    private fun dateLine() = dateLine(state)

    private fun rr(x: Number, y: Number, w: Number, h: Number, r: Number) = ctx.roundRect(x, y, w, h, r)

    // ---------- rich (two-tone) headline ----------
    data class Seg(val t: String, val hl: Boolean)
    private fun parseRich(text: String): List<List<List<Seg>>> {
        val paras = ArrayList<List<List<Seg>>>()
        var hl = false
        text.split("\n").forEach { para ->
            val words = ArrayList<List<Seg>>()
            var word = ArrayList<Seg>()
            val buf = StringBuilder()
            fun pushSeg() { if (buf.isNotEmpty()) { word.add(Seg(buf.toString(), hl)); buf.setLength(0) } }
            fun pushWord() { pushSeg(); if (word.isNotEmpty()) words.add(word); word = ArrayList() }
            for (c in para) {
                if (c == '*') { pushSeg(); hl = !hl }
                else if (c.isWhitespace()) pushWord()
                else buf.append(c)
            }
            pushWord()
            if (words.isNotEmpty()) paras.add(words)
        }
        return paras
    }
    private fun wordText(w: List<Seg>) = w.joinToString("") { it.t }
    private fun lineText(l: List<List<Seg>>) = l.joinToString(" ") { wordText(it) }
    private fun wrapRich(paras: List<List<List<Seg>>>, maxW: Float): List<List<List<Seg>>> {
        val out = ArrayList<List<List<Seg>>>()
        paras.forEach { words ->
            var line = arrayListOf(words[0])
            for (i in 1 until words.size) {
                if (ctx.measureText(lineText(line + listOf(words[i]))) <= maxW) line.add(words[i])
                else { out.add(line); line = arrayListOf(words[i]) }
            }
            out.add(line)
        }
        return out
    }
    class Fit(val size: Float, val lines: List<List<List<Seg>>>)
    // auto-fit, then apply the A−/A+ scale
    private fun fitRich(text: String, maxW: Float, maxS: Int, minS: Int, maxLines: Int): Fit {
        val paras = parseRich(text)
        var s = maxS
        var lines: List<List<List<Seg>>>
        while (s >= minS) {
            ctx.font(700, s)
            lines = wrapRich(paras, maxW)
            if (lines.size <= maxLines && lines.all { ctx.measureText(lineText(it)) <= maxW }) break
            s -= 2
        }
        if (s < minS) s = minS
        if (state.hScale != 1f) s = max(20, (s * state.hScale).roundToInt())
        ctx.font(700, s)
        return Fit(s.toFloat(), wrapRich(paras, maxW))
    }
    // fit the two-tone headline within a height budget too
    private fun fitRichH(text: String, maxW: Float, maxS: Int, minS: Int, maxLines: Int, maxH: Float): Fit {
        var f: Fit = fitRich(text, maxW, maxS, minS, maxLines)
        var s = maxS
        for (k in 0 until 12) {
            f = fitRich(text, maxW, s, minS, maxLines)
            val bh = (f.lines.size - 1) * (f.size * 1.4f).roundToInt() + f.size
            if (bh <= maxH || s <= minS) break
            s = max(minS, floor(s * 0.9).toInt())
        }
        return f
    }
    // one line, runs drawn right to left, each run one fillText
    private fun drawRichLine(line: List<List<Seg>>, x: Float, y: Float, align: String, base: String) {
        val runs = ArrayList<Pair<StringBuilder, Boolean>>()
        line.forEachIndexed { wi, w ->
            w.forEachIndexed { si, sg ->
                val t = sg.t + (if (wi < line.size - 1 && si == w.size - 1) " " else "")
                val last = runs.lastOrNull()
                if (last != null && last.second == sg.hl) last.first.append(t)
                else runs.add(StringBuilder(t) to sg.hl)
            }
        }
        val total = ctx.measureText(lineText(line))
        var cur = if (align == "center") x + total / 2 else if (align == "left") x + total else x
        ctx.direction = "rtl"
        ctx.textAlign = "right"
        runs.forEach { r ->
            ctx.fillStyle = if (r.second) (state.eColor.ifEmpty { tplColors().second }) else base
            ctx.fillText(r.first.toString(), cur, y)
            cur -= ctx.measureText(r.first.toString())
        }
    }

    private fun drawPin(cx: Float, base: Float, r: Float) {
        // teardrop pin, tip at (cx, base)
        val cy = base - r * 2.1f
        ctx.fillStyle = "#20B0C0"
        ctx.beginPath()
        ctx.arc(cx, cy, r, PI * 0.82, PI * 0.18, false)
        ctx.lineTo(cx, base)
        ctx.closePath()
        ctx.fill()
        ctx.fillStyle = "#003040"
        ctx.beginPath()
        ctx.arc(cx, cy, r * 0.4f, 0, PI * 2)
        ctx.fill()
    }

    // logo contained in a box, scaled about its centre and offset by the user, kept inside the poster;
    // returns the drawn bottom measured from y
    private fun drawLogoBox(x: Float, y: Float, boxW: Float, boxH: Float, align: String, vcenter: Boolean = false): Float {
        val logo = state.logo
        logoRect = null
        if (logo == null || logo.width == 0 || logo.height == 0) return 0f
        val W = cvW; val H = cvH
        val ls = min(boxW / logo.width, boxH / logo.height)
        val dw = logo.width * ls; val dh = logo.height * ls
        val lx = if (align == "center") x + (boxW - dw) / 2 else if (align == "right") x + boxW - dw else x
        val ly = if (vcenter) y + (boxH - dh) / 2 else y
        val s = state.logoScale; val cx = lx + dw / 2; val cy = ly + dh / 2
        var sw = dw * s; var sh = dh * s
        if (sw > W) { sh *= W / sw; sw = W }
        if (sh > H) { sw *= H / sh; sh = H }
        var nx = clamp(cx - sw / 2 + state.logoDx * W, 0f, W - sw)
        var ny = clamp(cy - sh / 2 + state.logoDy * H, 0f, H - sh)
        nx = nx.roundToInt().toFloat(); ny = ny.roundToInt().toFloat(); sw = sw.roundToInt().toFloat(); sh = sh.roundToInt().toFloat()
        ctx.drawImage(logo, nx, ny, sw, sh)
        logoRect = LogoRect(nx, ny, sw, sh, cx - sw / 2, cy - sh / 2)
        return max(1f, ny + sh - y)
    }

    private fun footStrip(W: Float, H: Float, FOOT: Float) {
        ctx.fillStyle = "#004050"
        ctx.fillRect(0, H - FOOT, W, FOOT)
        ctx.fillStyle = "#F57220"
        ctx.fillRect(0, H - FOOT, W, 5)
        drawSocialRow(W / 2, H - FOOT / 2 + 2, min(W * 0.04f, FOOT * 0.5f).roundToInt().toFloat())
    }

    // social row: four icons, the handle, a globe and the name, centered on x
    private fun drawSocialRow(x: Float, y: Float, h: Float) {
        val NAVY = "#003040"; val gap = h * 0.32f; val big = h * 0.6f
        ctx.save()
        ctx.textBaseline = "middle"
        ctx.font(700, (h * 0.72f).roundToInt())
        ctx.direction = "ltr"
        val hw = ctx.measureText("@al_nibras")
        ctx.direction = "rtl"
        val nw = ctx.measureText("النبراس")
        val total = 4 * h + 3 * gap + big + hw + big + h * 0.8f + gap * 0.6f + nw
        var cx = x - total / 2; val top = y - h / 2
        fun P(fx: Float, fy: Float) = floatArrayOf(cx + fx * h, top + fy * h)
        fun line(a: FloatArray, b: FloatArray) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke() }
        fun poly(vararg pts: FloatArray) { ctx.beginPath(); pts.forEachIndexed { k, p -> if (k > 0) ctx.lineTo(p[0], p[1]) else ctx.moveTo(p[0], p[1]) }; ctx.closePath(); ctx.fill() }
        ctx.lineCap = "round"
        ctx.lineJoin = "round"
        for (i in 0 until 4) {
            ctx.fillStyle = "rgba(255,255,255,0.9)"
            rr(cx, top, h, h, h * 0.22f)
            ctx.fill()
            ctx.fillStyle = NAVY
            ctx.strokeStyle = NAVY
            if (i == 0) {
                // X
                ctx.lineWidth = h * 0.1f
                line(P(0.28f, 0.24f), P(0.72f, 0.76f))
                ctx.lineWidth = h * 0.06f
                line(P(0.72f, 0.24f), P(0.28f, 0.76f))
            } else if (i == 1) {
                // Facebook f
                ctx.lineWidth = h * 0.12f
                ctx.lineCap = "butt"
                ctx.beginPath()
                val s = P(0.54f, 0.84f); val m = P(0.54f, 0.4f); val c = P(0.54f, 0.22f); val e = P(0.72f, 0.24f)
                ctx.moveTo(s[0], s[1]); ctx.lineTo(m[0], m[1]); ctx.quadraticCurveTo(c[0], c[1], e[0], e[1])
                ctx.stroke()
                line(P(0.36f, 0.47f), P(0.7f, 0.47f))
                ctx.lineCap = "round"
            } else if (i == 2) {
                // Telegram plane
                poly(P(0.17f, 0.5f), P(0.83f, 0.24f), P(0.68f, 0.79f))
                ctx.strokeStyle = "rgba(255,255,255,0.9)"
                ctx.lineWidth = h * 0.05f
                line(P(0.8f, 0.27f), P(0.44f, 0.58f))
                ctx.fillStyle = NAVY
                poly(P(0.42f, 0.56f), P(0.46f, 0.78f), P(0.57f, 0.66f))
            } else {
                // YouTube
                val r0 = P(0.16f, 0.28f)
                rr(r0[0], r0[1], h * 0.68f, h * 0.44f, h * 0.12f)
                ctx.fill()
                ctx.fillStyle = "rgba(255,255,255,0.95)"
                poly(P(0.43f, 0.39f), P(0.43f, 0.61f), P(0.62f, 0.5f))
            }
            cx += h + (if (i < 3) gap else 0f)
        }
        cx += big
        ctx.fillStyle = "#FFFFFF"
        ctx.direction = "ltr"
        ctx.textAlign = "left"
        ctx.fillText("@al_nibras", cx, y + h * 0.06f)
        cx += hw + big
        // globe
        val gr = h * 0.4f; val gx = cx + gr
        ctx.strokeStyle = "#20B0C0"
        ctx.lineWidth = max(2f, h * 0.06f)
        ctx.beginPath(); ctx.arc(gx, y, gr, 0, PI * 2); ctx.stroke()
        ctx.beginPath(); ctx.ellipse(gx, y, gr * 0.42f, gr); ctx.stroke()
        line(floatArrayOf(gx - gr, y), floatArrayOf(gx + gr, y))
        line(floatArrayOf(gx, y - gr), floatArrayOf(gx, y + gr))
        cx += h * 0.8f + gap * 0.6f
        ctx.fillStyle = "#FFFFFF"
        ctx.direction = "rtl"
        ctx.textAlign = "right"
        ctx.fillText("النبراس", cx + nw, y + h * 0.06f)
        ctx.restore()
        ctx.direction = "rtl"
        ctx.textBaseline = "alphabetic"
    }

    // ---------- decoration pieces, scaled by u (poster width / 1080) ----------
    private fun decoDots(x1: Float, y1: Float, x2: Float, y2: Float, u: Float, color: String? = null) {
        ctx.save()
        ctx.strokeStyle = color ?: "rgba(255,255,255,0.4)"
        ctx.lineWidth = 3 * u
        ctx.lineCap = "round"
        ctx.setLineDash(floatArrayOf(0.1f, 12 * u))
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke()
        ctx.restore()
    }
    private fun decoRing(cx: Float, cy: Float, r: Float, u: Float, color: String? = null) {
        ctx.save()
        ctx.strokeStyle = color ?: "rgba(255,255,255,0.35)"
        ctx.lineWidth = 3 * u
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, PI * 2); ctx.stroke()
        ctx.beginPath(); ctx.arc(cx, cy, r * 0.7f, 0, PI * 2); ctx.globalAlpha = 0.5; ctx.stroke()
        ctx.restore()
    }
    private fun decoCluster(x: Float, y: Float, u: Float) {
        listOf(arrayOf<Any>("#F57220", 0f, 0f, 7f), arrayOf<Any>("#20B0C0", 20f, 6f, 5f), arrayOf<Any>("#F57220", 8f, 22f, 4f)).forEach { d ->
            ctx.fillStyle = d[0]
            ctx.beginPath(); ctx.arc(x + (d[1] as Float) * u, y + (d[2] as Float) * u, (d[3] as Float) * u, 0, PI * 2); ctx.fill()
        }
    }
    // faint diagonal bands in a corner box; dir 1 leans right, -1 left
    private fun decoBands(x: Float, y: Float, w: Float, h: Float, u: Float, dir: Int, color: String? = null) {
        ctx.save()
        ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip()
        ctx.fillStyle = color ?: "rgba(255,255,255,0.08)"
        val b = 34 * u; val step = 70 * u; val x0 = if (dir > 0) x else x + w
        for (k in 0 until 4) {
            val o = dir * (k * step - h * 0.2f)
            ctx.beginPath()
            ctx.moveTo(x0 + o, y + h)
            ctx.lineTo(x0 + o + dir * b, y + h)
            ctx.lineTo(x0 + o + dir * (b + h), y)
            ctx.lineTo(x0 + o + dir * h, y)
            ctx.closePath()
            ctx.fill()
            ctx.globalAlpha = 0.8f - k * 0.15f
        }
        ctx.restore()
    }
    // orange + cyan two-tone bar; align "right" ends at x, "center" centers on x
    private fun accentBar(x: Float, y: Float, u: Float, align: String) {
        if (!state.decor) return
        val ow = 110 * u; val cw = 24 * u; val g = 12 * u; val th = 8 * u; val tw = ow + g + cw
        val r = if (align == "center") x + tw / 2 else x
        ctx.fillStyle = "#F57220"
        rr(r - ow, y, ow, th, th / 2); ctx.fill()
        ctx.fillStyle = "#20B0C0"
        rr(r - tw, y, cw, th, th / 2); ctx.fill()
    }
    private fun drawDecor(t: String, W: Float, H: Float) {
        if (!state.decor) return
        val u = W / 1080f; val F = FOOT_H; val A = H - F; val R = W * 0.17f
        when (t) {
            "classic" -> {
                decoDots(30 * u, H * 0.22f, 30 * u, H * 0.5f, u)
                decoCluster(26 * u, H * 0.54f, u)
                decoRing(W + R * 0.75f, H * 0.4f, R, u)
                decoBands(0f, A - H * 0.22f, W * 0.3f, H * 0.22f, u, 1)
            }
            "half" -> {
                decoDots(20 * u, H * 0.2f, 20 * u, H * 0.62f, u)
                decoRing(W + R * 0.72f, H * 0.38f, R, u)
                decoCluster(W - 60 * u, 50 * u, u)
                decoBands(0f, A - H * 0.2f, W * 0.28f, H * 0.2f, u, 1)
            }
            "breaking" -> {
                decoDots(50 * u, H * 0.22f, 50 * u, H * 0.72f, u)
                decoCluster(64 * u, 56 * u, u)
                decoRing(W + R * 0.8f, A * 0.55f, R, u)
                decoBands(W * 0.7f, A - H * 0.22f, W * 0.3f, H * 0.22f, u, -1)
            }
            "banner" -> {
                val bx = (W * 0.06f).roundToInt().toFloat(); val by = bannerGeo(W, H).ph - 50
                decoRing(W + R * 0.7f, by * 0.5f, R, u)
                decoDots(bx / 2, by + 30 * u, bx / 2, A - 40 * u, u, "rgba(0,48,64,0.35)")
                decoCluster(W - bx / 2 - 10 * u, by + 30 * u, u)
                decoBands(bx, by, W * 0.28f, A - 28 - by, u, 1)
            }
            "flame" -> {
                val m = (W * 0.06f).roundToInt().toFloat()
                val ty = (W * 0.045f).roundToInt() + (W * 0.03f * 1.9f).roundToInt() + 34 * u
                decoDots(m, ty, m + W * 0.2f, ty, u)
                decoRing(W + R * 0.75f, H * 0.42f, R, u)
                decoCluster(m / 2 - 8 * u, H * 0.44f, u)
                decoBands(0f, A - H * 0.2f, W * 0.26f, H * 0.2f, u, 1)
            }
        }
    }
    // each template's own headline and *star* colors, used when the swatch is "auto"
    private fun tplColors(): Pair<String, String> =
        if (state.template == "breaking") "#E3262B" to "#FFFFFF" else "#FFFFFF" to "#F57220"

    private class Head(val raw: String, val text: String, val base: String)
    private fun headText(): Head {
        val raw = state.headline.trim()
        return Head(raw, raw.ifEmpty { "د خبر سرلیک دلته ښکاري" }, if (raw.isNotEmpty()) state.hColor.ifEmpty { tplColors().first } else "rgba(255,255,255,0.45)")
    }

    private fun drawPhotoClipped(i: Int, rc: R) {
        val sp = state.photos[i]
        val img = sp.img ?: return
        val gm = geom(sp, rc)
        ctx.save()
        ctx.beginPath()
        ctx.rect(rc.x, rc.y, rc.w, rc.h)
        ctx.clip()
        ctx.drawImage(img, gm.x, gm.y, gm.dw, gm.dh)
        ctx.restore()
    }

    private fun drawHalfPanel(W: Float, H: Float) {
        val FOOT = FOOT_H; val A = H - FOOT; val PW = W / 2; val P = 44f
        ctx.fillStyle = "#003040"
        ctx.fillRect(0, 0, PW, A)
        val sp = state.photos[0]; val rc = slotRects(W, H)[0]
        if (sp.img != null) {
            drawPhotoClipped(0, rc)
        } else {
            ctx.fillStyle = "#004050"
            ctx.fillRect(PW, 0, PW, A)
        }
        drawDecor("half", W, H)
        // orange slanted ribbon, bottom right over the photo
        val rh = (W * 0.1f).roundToInt().toFloat(); val ry = A - rh - 60; val rx = PW + W * 0.08f
        ctx.fillStyle = "#F57220"
        ctx.beginPath()
        ctx.moveTo(rx + rh * 0.6f, ry)
        ctx.lineTo(W, ry)
        ctx.lineTo(W, ry + rh)
        ctx.lineTo(rx, ry + rh)
        ctx.closePath()
        ctx.fill()
        if (state.tag) {
            ctx.font(700, (rh * 0.46f).roundToInt())
            ctx.fillStyle = "#FFFFFF"
            ctx.textAlign = "right"
            ctx.textBaseline = "middle"
            ctx.fillText("تازه خبر", W - 48, ry + rh / 2 + 3)
            ctx.textBaseline = "alphabetic"
        }
        // logo at the top of the panel
        var top = 48f
        val lh = drawLogoBox(P, top, PW - P * 2, (W * 0.15f).roundToInt().toFloat(), "center")
        if (lh > 0f) top += lh + 36
        // meta at the panel bottom
        val place = state.place.trim(); val date = if (state.dateOn) dateLine() else ""
        var mb = A - 48; val right = PW - P
        ctx.textAlign = "right"
        if (date.isNotEmpty()) {
            ctx.font(400, 28)
            ctx.fillStyle = "#F57220"
            ctx.fillText(date, right, mb, PW - P * 2)
            mb -= 46
        }
        if (place.isNotEmpty()) {
            ctx.font(700, 32)
            ctx.fillStyle = "#FFFFFF"
            ctx.fillText(place, right, mb, PW - P * 2)
            mb -= 46
        }
        // headline, centered vertically in the space left
        val h = headText()
        val f = fitRich(h.text, PW - P * 2, 84, 30, 8)
        val lhh = (f.size * 1.45f).roundToInt(); val n = f.lines.size
        val bottom = mb - 20; val room = bottom - top
        val blockH = (n - 1) * lhh + f.size
        val y0 = top + max(0f, (room - blockH) / 2) + f.size * 0.9f
        ctx.fillStyle = "#F57220"
        ctx.fillRect(right - 90, y0 - f.size - 24, 90, 8)
        if (state.decor) { ctx.fillStyle = "#20B0C0"; ctx.fillRect(right - 124, y0 - f.size - 24, 22, 8) }
        for (i in 0 until n) drawRichLine(f.lines[i], right, y0 + i * lhh, "right", h.base)
        footStrip(W, H, FOOT)
    }

    private fun drawBreaking(W: Float, H: Float) {
        val FOOT = FOOT_H; val A = H - FOOT; val M = 64f
        val g = ctx.createLinearGradient(0, 0, 0, H)
        g.addColorStop(0, "#002630")
        g.addColorStop(1, "#004050")
        ctx.fillStyle = g
        ctx.fillRect(0, 0, W, H)
        val sp = state.photos[0]
        if (sp.img != null) {
            val rc = slotRects(W, H)[0]; val gm = geom(sp, rc)
            ctx.globalAlpha = 0.25
            ctx.drawImage(sp.img!!, gm.x, gm.y, gm.dw, gm.dh)
            ctx.globalAlpha = 1
        }
        // faint diagonal bands
        ctx.save()
        ctx.translate(W / 2, H / 2)
        ctx.rotate(-PI / 5)
        ctx.fillStyle = "rgba(255,255,255,0.04)"
        listOf(-0.7f, -0.25f, 0.3f, 0.75f).forEachIndexed { k, o -> ctx.fillRect(-H * 1.5f, o * H - 40, H * 3, 60 + k * 30) }
        ctx.restore()
        drawDecor("breaking", W, H)
        // logo top right; everything below starts under its drawn bottom
        val logoH = drawLogoBox(W - M - (W * 0.3f).roundToInt(), 48f, (W * 0.3f).roundToInt().toFloat(), (W * 0.15f).roundToInt().toFloat(), "right")
        var minTop = if (logoH > 0f) 48 + logoH + (H * 0.04f).roundToInt() else 0f
        val bs = (W * 0.15f).roundToInt().toFloat(); var by = (A * 0.3f).roundToInt().toFloat()
        val tagUp = max(bs * 0.32f + 44, bs * 0.85f)
        if (logoH > 0f) by = max(by, (minTop + tagUp).roundToInt().toFloat())
        if (state.tag) minTop = by + (bs * 0.28f).roundToInt() + (H * 0.02f).roundToInt()
        // breaking word
        if (state.tag) {
            val dx = W - M - 40
            ctx.strokeStyle = "#F57220"
            ctx.fillStyle = "#F57220"
            ctx.beginPath(); ctx.arc(dx, by - bs * 0.32f, 14, 0, PI * 2); ctx.fill()
            ctx.lineWidth = 4
            listOf(28f, 42f).forEachIndexed { k, r ->
                ctx.globalAlpha = if (k > 0) 0.4 else 0.7
                ctx.beginPath(); ctx.arc(dx, by - bs * 0.32f, r, 0, PI * 2); ctx.stroke()
            }
            ctx.globalAlpha = 1
            ctx.font(700, bs)
            ctx.textAlign = "right"
            ctx.fillText("بېړنی", dx - 70, by)
        }
        // headline inside a corner-bracket frame
        val h = headText(); val fw = W - 2 * 110
        val frameMax = A - 110
        val f = fitRichH(h.text, fw - 80, 92, 34, 5, max(80f, frameMax - minTop - 100 - 40))
        val lhh = (f.size * 1.45f).roundToInt(); val n = f.lines.size
        val blockH = (n - 1) * lhh + f.size * 1.2f
        var cy = if (state.tag) A * 0.6f else A * 0.5f
        cy = max(cy, minTop + 50 + blockH / 2)
        cy = min(cy, frameMax - 50 - blockH / 2)
        val fy = cy - blockH / 2 - 50; val fh = blockH + 100; val fx = 110f
        val c = 56f
        ctx.strokeStyle = "rgba(255,255,255,0.85)"
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.moveTo(fx, fy + c); ctx.lineTo(fx, fy); ctx.lineTo(fx + c, fy)
        ctx.moveTo(fx + fw - c, fy); ctx.lineTo(fx + fw, fy); ctx.lineTo(fx + fw, fy + c)
        ctx.moveTo(fx + fw, fy + fh - c); ctx.lineTo(fx + fw, fy + fh); ctx.lineTo(fx + fw - c, fy + fh)
        ctx.moveTo(fx + c, fy + fh); ctx.lineTo(fx, fy + fh); ctx.lineTo(fx, fy + fh - c)
        ctx.stroke()
        val y0 = cy - blockH / 2 + f.size * 0.95f
        for (i in 0 until n) drawRichLine(f.lines[i], W / 2, y0 + i * lhh, "center", h.base)
        accentBar(W / 2, fy + fh - 4 * (W / 1080f), W / 1080f, "center")
        // place bottom right, date bottom left
        val mb = A - 48; val place = state.place.trim()
        if (place.isNotEmpty()) {
            ctx.font(700, 34)
            ctx.fillStyle = "#FFFFFF"
            ctx.textAlign = "right"
            ctx.fillText(place, W - M, mb, W / 2 - M)
        }
        if (state.dateOn) {
            ctx.font(400, 32)
            ctx.fillStyle = "#F57220"
            ctx.textAlign = "left"
            ctx.fillText(dateLine(), M, mb, W / 2 - M)
        }
        footStrip(W, H, FOOT)
    }

    // shared pieces for پټه and لمبه
    class BG(val ph: Float, val cr: Float, val cx: Float, val cy: Float)
    fun bannerGeo(W: Float, H: Float): BG {
        val ph = (H * 0.58f).roundToInt().toFloat(); val cr = (W * 0.15f).roundToInt().toFloat()
        return BG(ph, cr, (W * 0.06f).roundToInt() + cr, (ph * 0.45f).roundToInt().toFloat())
    }
    private fun photoIn(i: Int, rc: R, fallback: String) {
        val sp = state.photos[i]
        ctx.save()
        ctx.beginPath()
        ctx.rect(rc.x, rc.y, rc.w, rc.h)
        ctx.clip()
        if (sp.img != null) {
            val gm = geom(sp, rc)
            ctx.drawImage(sp.img!!, gm.x, gm.y, gm.dw, gm.dh)
        } else {
            ctx.fillStyle = fallback
            ctx.fillRect(rc.x, rc.y, rc.w, rc.h)
        }
        ctx.restore()
    }
    private fun cornerTab(W: Float, tw: Float, th: Float) {
        val tx = W - tw; val s = th * 0.6f
        ctx.fillStyle = "#F57220"
        ctx.beginPath()
        ctx.moveTo(tx, 0)
        ctx.lineTo(W, 0)
        ctx.lineTo(W, th)
        ctx.lineTo(tx + s, th)
        ctx.closePath()
        ctx.fill()
        val pad = (th * 0.18f).roundToInt().toFloat()
        drawLogoBox(tx + s + pad, pad, tw - s - pad * 2 - 16, th - pad * 2, "right")
    }
    private fun tagPill(W: Float) {
        if (!state.tag) return
        val fs = (W * 0.03f).roundToInt(); val x = (W * 0.06f).roundToInt().toFloat(); val y = (W * 0.045f).roundToInt().toFloat()
        ctx.font(700, fs)
        val tw = ctx.measureText("تازه خبر"); val ph = (fs * 1.9f).roundToInt().toFloat(); val pw = (tw + fs * 1.6f).roundToInt().toFloat()
        ctx.fillStyle = "#F57220"
        rr(x, y, pw, ph, ph / 2)
        ctx.fill()
        ctx.fillStyle = "#FFFFFF"
        ctx.direction = "rtl"
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText("تازه خبر", x + pw / 2, y + ph / 2 + 2)
        ctx.textBaseline = "alphabetic"
    }

    private fun drawBanner(W: Float, H: Float) {
        val FOOT = FOOT_H; val bg = bannerGeo(W, H); val rects = slotRects(W, H)
        ctx.fillStyle = "#FFFFFF"
        ctx.fillRect(0, 0, W, H)
        photoIn(0, rects[0], "#004050")
        // photo 2 as a circle on the left
        if (state.layout == 2 && state.photos[1].img != null) {
            ctx.save()
            ctx.beginPath()
            ctx.arc(bg.cx, bg.cy, bg.cr, 0, PI * 2)
            ctx.clip()
            photoIn(1, rects[1], "#004050")
            ctx.restore()
            ctx.strokeStyle = "#FFFFFF"
            ctx.lineWidth = 6
            ctx.beginPath()
            ctx.arc(bg.cx, bg.cy, bg.cr, 0, PI * 2)
            ctx.stroke()
        }
        cornerTab(W, (W * 0.4f).roundToInt().toFloat(), (W * 0.12f).roundToInt().toFloat())
        tagPill(W)
        // navy box overlapping the photo bottom
        val bx = (W * 0.06f).roundToInt().toFloat(); val bw = W - bx * 2; val by = bg.ph - 50; val bh = H - FOOT - 28 - by; val P = 48f
        ctx.fillStyle = "#003040"
        ctx.fillRect(bx, by, bw, bh)
        ctx.fillStyle = "#F57220"
        ctx.fillRect(bx, by, bw, 6)
        drawDecor("banner", W, H)
        accentBar(bx + bw - P, by + 20, W / 1080f, "right")
        val place = state.place.trim(); val date = if (state.dateOn) dateLine() else ""
        val meta = place.ifEmpty { date }; val metaH = if (meta.isNotEmpty()) 58f else 0f
        val h = headText()
        val f = fitRichH(h.text, bw - P * 2, 76, 28, 4, bh - 88 - metaH)
        val lhh = (f.size * 1.4f).roundToInt(); val n = f.lines.size
        val blockH = (n - 1) * lhh + f.size + metaH
        val y0 = by + max(44f, (bh - blockH) / 2) + f.size * 0.85f; val right = bx + bw - P
        for (i in 0 until n) drawRichLine(f.lines[i], right, y0 + i * lhh, "right", h.base)
        if (meta.isNotEmpty()) {
            val my = y0 + (n - 1) * lhh + metaH + 6; var cur = right
            ctx.direction = "rtl"
            ctx.textAlign = "right"
            ctx.font(400, 30)
            if (place.isNotEmpty()) {
                ctx.fillStyle = "#FFFFFF"
                ctx.fillText(place, cur, my, bw - P * 2)
                cur -= min(ctx.measureText(place), bw - P * 2)
            }
            if (place.isNotEmpty() && date.isNotEmpty()) {
                ctx.fillStyle = "#20B0C0"
                ctx.fillText(" • ", cur, my)
                cur -= ctx.measureText(" • ")
            }
            if (date.isNotEmpty() && cur - (bx + P) > 40) {
                ctx.fillStyle = "#20B0C0"
                ctx.fillText(date, cur, my, cur - (bx + P))
            }
        }
        footStrip(W, H, FOOT)
    }

    private fun drawFlame(W: Float, H: Float) {
        val FOOT = FOOT_H; val M = (W * 0.06f).roundToInt().toFloat()
        photoIn(0, R(0f, 0f, W, H), "#004050")
        // soft white fade at the top
        var g = ctx.createLinearGradient(0, 0, 0, H * 0.18f)
        g.addColorStop(0, "rgba(255,255,255,0.7)")
        g.addColorStop(1, "rgba(255,255,255,0)")
        ctx.fillStyle = g
        ctx.fillRect(0, 0, W, H * 0.18f)
        // navy gradient over the bottom half
        g = ctx.createLinearGradient(0, H * 0.5f, 0, H)
        g.addColorStop(0, "rgba(0,48,64,0)")
        g.addColorStop(1, "rgba(0,48,64,0.95)")
        ctx.fillStyle = g
        ctx.fillRect(0, H * 0.5f, W, H * 0.5f)
        drawDecor("flame", W, H)
        cornerTab(W, (W * 0.32f).roundToInt().toFloat(), (W * 0.1f).roundToInt().toFloat())
        tagPill(W)
        // date chip column on the left
        val date = if (state.dateOn) dateLine() else ""
        val dl = if (date.isNotEmpty()) date.split(" | ") else emptyList()
        val col = if (dl.isNotEmpty()) (W * 0.3f).roundToInt().toFloat() else 0f
        val right = W - M; val tw = W - M * 2 - (if (col > 0f) col + 24 else 0f)
        val place = state.place.trim(); val h = headText()
        val bottom = H - FOOT - 60
        val f = fitRichH(h.text, tw, 84, 30, 5, H * 0.32f)
        val lhh = (f.size * 1.4f).roundToInt(); val n = f.lines.size
        val first = bottom - (n - 1) * lhh; var top = first - f.size
        for (i in 0 until n) drawRichLine(f.lines[i], right, first + i * lhh, "right", h.base)
        if (place.isNotEmpty()) {
            val ly = first - f.size - 28
            ctx.fillStyle = "#F57220"
            ctx.beginPath()
            ctx.arc(right - 11, ly - 11, 11, 0, PI * 2)
            ctx.fill()
            ctx.font(700, 34)
            ctx.fillStyle = "#FFFFFF"
            ctx.direction = "rtl"
            ctx.textAlign = "right"
            ctx.fillText(place, right - 36, ly, tw - 36)
            top = ly - 34
        }
        accentBar(right, top - 22 * (W / 1080f), W / 1080f, "right")
        if (col > 0f) {
            // thin dotted white line
            ctx.save()
            ctx.strokeStyle = "rgba(255,255,255,0.85)"
            ctx.lineWidth = 3
            ctx.lineCap = "round"
            ctx.setLineDash(floatArrayOf(2f, 10f))
            ctx.beginPath()
            ctx.moveTo(M, top)
            ctx.lineTo(M, bottom + 12)
            ctx.stroke()
            ctx.restore()
            // orange-bordered chip with the date
            val fs = 26; val lh2 = 38f; val cx = M + 24; var cw = col - 24
            ctx.font(400, fs)
            var wMax = 0f
            dl.forEach { t -> wMax = max(wMax, ctx.measureText(t)) }
            cw = min(cw, (wMax + 36).roundToInt().toFloat())
            val ch = dl.size * lh2 + 22; val cy = bottom + 12 - ch
            ctx.fillStyle = "rgba(0,48,64,0.6)"
            rr(cx, cy, cw, ch, 12)
            ctx.fill()
            ctx.strokeStyle = "#F57220"
            ctx.lineWidth = 3
            ctx.stroke()
            ctx.fillStyle = "#FFFFFF"
            ctx.direction = "rtl"
            ctx.textAlign = "center"
            dl.forEachIndexed { k, t -> ctx.fillText(t, cx + cw / 2, cy + 11 + lh2 * (k + 1) - 10, cw - 24) }
        }
        footStrip(W, H, FOOT)
    }

    private fun drawClassic(W: Float, H: Float) {
        val M = 64f; val FOOT = 100f
        var g: af.alnibras.app.common.Grad

        // background
        val rects = slotRects(W, H)
        var filled = 0
        for (q in rects.indices) if (state.photos[q].img != null) filled++
        if (filled != rects.size) {
            g = ctx.createLinearGradient(0, 0, W, H)
            g.addColorStop(0, "#004050")
            g.addColorStop(1, "#003040")
            ctx.fillStyle = g
            ctx.fillRect(0, 0, W, H)
            // soft globe stripes as texture
            ctx.save()
            ctx.strokeStyle = "rgba(32,176,192,0.10)"
            ctx.lineWidth = 3
            for (k in 1..6) {
                ctx.beginPath()
                ctx.arc(W * 0.15f, H * 0.35f, k * 110, 0, PI * 2)
                ctx.stroke()
            }
            ctx.restore()
        }
        for (q in rects.indices) {
            if (state.photos[q].img == null) continue
            drawPhotoClipped(q, rects[q])
        }
        if (rects.size == 2) {
            ctx.fillStyle = "#FFFFFF"
            if (state.split == "h") ctx.fillRect(W / 2 - 3, 0, 6, H - FOOT_H)
            else ctx.fillRect(0, (H - FOOT_H) / 2 - 3, W, 6)
        }
        drawDecor("classic", W, H)

        // top shade for logo and tag
        g = ctx.createLinearGradient(0, 0, 0, min(H * 0.3f, 380f))
        g.addColorStop(0, "rgba(0,48,64,0.6)")
        g.addColorStop(1, "rgba(0,48,64,0)")
        ctx.fillStyle = g
        ctx.fillRect(0, 0, W, min(H * 0.3f, 380f))

        // bottom gradient
        g = ctx.createLinearGradient(0, H, 0, H * 0.42f)
        g.addColorStop(0, "rgba(0,48,64,0.95)")
        g.addColorStop(0.45, "rgba(0,48,64,0.82)")
        g.addColorStop(1, "rgba(0,48,64,0)")
        ctx.fillStyle = g
        ctx.fillRect(0, H * 0.42f, W, H * 0.58f)

        // footer strip
        ctx.fillStyle = "#004050"
        ctx.fillRect(0, H - FOOT, W, FOOT)
        ctx.fillStyle = "#F57220"
        ctx.fillRect(0, H - FOOT, W, 5)
        drawSocialRow(W / 2, H - FOOT / 2 + 2, min(W * 0.04f, FOOT * 0.5f).roundToInt().toFloat())

        // meta line: location + date
        val place = state.place.trim()
        val date = if (state.dateOn) dateLine() else ""
        val metaBase = H - FOOT - 50
        val right = W - M
        val hasMeta = place.isNotEmpty() || date.isNotEmpty()
        ctx.textAlign = "right"
        if (hasMeta) {
            var x = right
            if (place.isNotEmpty()) {
                drawPin(right - 16, metaBase - 4, 15f)
                x = right - 46
                ctx.font(400, 38)
                ctx.fillStyle = "#FFFFFF"
                ctx.fillText(place, x, metaBase)
                x -= ctx.measureText(place) + 26
                if (date.isNotEmpty()) {
                    ctx.fillStyle = "#20B0C0"
                    ctx.beginPath()
                    ctx.arc(x, metaBase - 13, 5, 0, PI * 2)
                    ctx.fill()
                    x -= 26
                }
            }
            if (date.isNotEmpty()) {
                ctx.font(400, 36)
                ctx.fillStyle = "rgba(255,255,255,0.9)"
                ctx.fillText(date, x, metaBase)
            }
        }

        // headline
        val raw = state.headline.trim()
        val text = raw.ifEmpty { "د خبر سرلیک دلته ښکاري" }
        val maxS = if (state.size == "story") 112 else if (state.size == "portrait") 104 else 96
        val fit2 = fitRich(text, W - M * 2, maxS, 40, 4)
        val s = fit2.size; val lines = fit2.lines
        val lh = (s * 1.5f).roundToInt()
        val blockBottom = if (hasMeta) metaBase - 62 else H - FOOT - 48
        val lastBase = blockBottom - s * 0.3f
        ctx.shadowColor = "rgba(0,0,0,0.35)"
        ctx.shadowBlur = 12
        for (i in lines.indices) {
            drawRichLine(lines[i], right, lastBase - (lines.size - 1 - i) * lh, "right", if (raw.isNotEmpty()) "#FFFFFF" else "rgba(255,255,255,0.45)")
        }
        ctx.shadowBlur = 0
        ctx.shadowColor = "transparent"
        val blockTop = lastBase - (lines.size - 1) * lh - s * 0.95f

        // accent bar above headline
        ctx.fillStyle = "#F57220"
        rr(right - 150, blockTop - 34, 150, 10, 5)
        ctx.fill()
        ctx.fillStyle = "#20B0C0"
        rr(right - 186, blockTop - 34, 24, 10, 5)
        ctx.fill()

        // logo, top right — contained in a box, aspect ratio kept
        val lh2 = (W * 0.17f).roundToInt().toFloat(); val ly = 44f
        val boxW = (W * 0.32f).roundToInt().toFloat()
        drawLogoBox(right + 6 - boxW, ly, boxW, lh2, "right", true)

        // tag pill, top left
        if (state.tag) {
            ctx.font(700, 38)
            val tag = "تازه خبر"
            val tw = ctx.measureText(tag)
            val ph = 70f; val padX = 30f; val dotGap = 22f
            val pw = tw + padX * 2 + dotGap
            val py = ly + lh2 / 2 - ph / 2
            ctx.fillStyle = "#F57220"
            rr(M, py, pw, ph, ph / 2)
            ctx.fill()
            ctx.fillStyle = "#FFFFFF"
            ctx.beginPath()
            ctx.arc(M + pw - padX - 4, py + ph / 2, 7, 0, PI * 2)
            ctx.fill()
            ctx.textAlign = "right"
            ctx.textBaseline = "middle"
            ctx.fillText(tag, M + pw - padX - dotGap, py + ph / 2 + 3)
            ctx.textBaseline = "alphabetic"
        }
    }
}
