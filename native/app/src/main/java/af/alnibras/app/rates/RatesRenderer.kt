package af.alnibras.app.rates

import android.graphics.Bitmap
import android.graphics.Canvas
import af.alnibras.app.common.Ctx2D
import af.alnibras.app.common.Dates
import af.alnibras.app.common.Fonts
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

class Hit(val x: Float, val y: Float, val w: Float, val h: Float, val id: String)

/** Native port of nibras/rates/app.js draw() and drawDate(). */
class RatesRenderer(private val fonts: Fonts) {
    private lateinit var ctx: Ctx2D
    private lateinit var S: RatesState
    private lateinit var L: RatesLogic
    private var hits = ArrayList<Hit>()
    private val OR = "#F57220"; private val TEAL = "#20B0C0"

    companion object {
        val SIZES = mapOf("sq" to intArrayOf(1080, 1080), "story" to intArrayOf(1080, 1920), "post" to intArrayOf(1080, 1350))
        val WD = listOf("یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه")
        val SM = listOf("حمل", "ثور", "جوزا", "سرطان", "اسد", "سنبله", "میزان", "عقرب", "قوس", "جدي", "دلو", "حوت")
        val GM = listOf("جنوري", "فبروري", "مارچ", "اپرېل", "می", "جون", "جولای", "اګست", "سپتمبر", "اکتوبر", "نومبر", "دسمبر")
        val HM = listOf("محرم الحرام", "صفر المظفر", "ربیع الاول", "ربیع الثاني", "جمادی الاولی", "جمادی الثانیه", "رجب المرجب", "شعبان المعظم", "رمضان المبارک", "شوال المکرم", "ذوالقعده", "ذوالحجه")
        fun size(s: RatesState): IntArray = if (s.type == "date") SIZES[s.dSize] ?: SIZES["sq"]!! else SIZES[s.size] ?: SIZES["sq"]!!
        fun todayISO(): String { val t = Dates.todayKabul(); return Dates.iso(t[0], t[1], t[2]) }
        class DI(val iso: String, val wd: String, val g: IntArray, val j: IntArray, val h: IntArray)
        fun dateInfo(S: RatesState): DI {
            val iso = if (Regex("^\\d{4}-\\d{2}-\\d{2}$").matches(S.dDate)) S.dDate else todayISO()
            val p = iso.split("-").map { it.toInt() }
            val ms = Dates.utcNoon(p[0], p[1], p[2])
            val j = Dates.solar(p[0], p[1], p[2])
            val h = Dates.hijri(ms + S.hAdj * 86400000L)
            return DI(iso, WD[Dates.weekday(p[0], p[1], p[2])], intArrayOf(p[0], p[1], p[2]), j, h)
        }
    }

    private fun east(n: Int) = Dates.fa(n)
    private fun rr(x: Number, y: Number, w: Number, h: Number, r: Number) = ctx.roundRect(x, y, w, h, r)
    private fun font(w: String, px: Number) = ctx.font(w, px.toFloat().roundToInt())
    private fun text(s: String, x: Number, y: Number, align: String, color: String, dir: String = "rtl") {
        ctx.direction = dir; ctx.textAlign = align; ctx.fillStyle = color; ctx.fillText(s, x, y)
    }
    private fun fitFont(s: String, w: String, px0: Number, maxW: Number): Float {
        var px = px0.toFloat(); font(w, px)
        while (px > 14 && ctx.measureText(s) > maxW.toFloat()) { px -= 2; font(w, px) }
        return px
    }

    private fun dates(): Pair<String, String> {
        val g = Dates.todayKabul()
        val j = Dates.solar(g[0], g[1], g[2])
        val wd = Dates.weekday(g[0], g[1], g[2])
        return (WD[wd] + " " + L.dg(j[2]) + " " + SM[j[1] - 1] + " " + L.dg(j[0]) + " ل") to (L.dg(g[2]) + " " + GM[g[1] - 1] + " " + L.dg(g[0]) + " م")
    }

    /** renders into bmp (sized by size()) and returns the tap targets */
    fun render(state: RatesState, bmp: Bitmap, logo: Bitmap?, bgImg: Bitmap?): List<Hit> {
        S = state; L = RatesLogic(state)
        bmp.eraseColor(0)
        ctx = Ctx2D(Canvas(bmp), fonts)
        hits = ArrayList()
        if (S.type == "date") drawDate(logo, bgImg) else draw(logo, bgImg)
        return hits
    }

    private fun background(W: Float, H: Float, bgImg: Bitmap?) {
        ctx.textBaseline = "middle"
        val g = ctx.createLinearGradient(0, 0, W * 0.4f, H)
        g.addColorStop(0, "#003040"); g.addColorStop(1, "#004050")
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
        if (bgImg != null) {
            val k = max(W / bgImg.width, H / bgImg.height); val iw = bgImg.width * k; val ih = bgImg.height * k
            ctx.drawImage(bgImg, (W - iw) / 2, (H - ih) / 2, iw, ih)
            ctx.fillStyle = "rgba(0,40,54,0.82)"; ctx.fillRect(0, 0, W, H)
        }
    }

    private fun stripe(x: Float, y: Float, w: Float, h: Float, sk: Float) {
        ctx.beginPath(); ctx.moveTo(x + sk, y); ctx.lineTo(x + w + sk, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath()
        ctx.fillStyle = OR; ctx.fill()
    }
    private fun outlineStar(cx: Float, cy: Float, r: Float) {
        ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 1.6; ctx.lineJoin = "round"
        ctx.stroke(Ctx2D.path2D(RI.star(cx.toDouble(), cy.toDouble(), r.toDouble())))
    }
    private fun navyCard(x: Float, y: Float, w: Float, h: Float, r: Float) {
        val g = ctx.createLinearGradient(0, y, 0, y + h)
        g.addColorStop(0, "#0d5566"); g.addColorStop(1, "#012a38")
        ctx.save(); ctx.shadowColor = "rgba(0,10,16,0.5)"; ctx.shadowBlur = 36; ctx.shadowOffsetY = 14
        rr(x, y, w, h, r); ctx.fillStyle = g; ctx.fill(); ctx.restore()
        rr(x, y, w, h, r); ctx.strokeStyle = "rgba(32,176,192,0.25)"; ctx.lineWidth = 1.5; ctx.stroke()
    }

    // ---------- date poster (نېټه) ----------
    private fun drawDate(logoImg: Bitmap?, bgImg: Bitmap?) {
        val sz = SIZES[S.dSize] ?: SIZES["sq"]!!; val W = sz[0].toFloat(); val H = sz[1].toFloat()
        background(W, H, bgImg)
        val glow = ctx.createRadialGradient(W / 2, H * 0.42f, 0, W / 2, H * 0.42f, W * 0.6f)
        glow.addColorStop(0, "rgba(32,176,192,0.14)"); glow.addColorStop(1, "rgba(32,176,192,0)")
        ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H)

        val D = dateInfo(S); val oy = (H - 1080) / 2; val top = max(0f, oy * 0.55f)
        // logo and subtitle
        var sy = top + 120
        if (S.logoOn && logoImg != null && logoImg.width > 0) {
            var lh = 150f; var lw = lh * logoImg.width / logoImg.height
            if (lw > 340) { lw = 340f; lh = lw * logoImg.height / logoImg.width }
            ctx.drawImage(logoImg, (W - lw) / 2, top + 50, lw, lh)
            sy = top + 50 + lh + 34
        }
        if (S.dSub.isNotEmpty()) { fitFont(S.dSub, "400", 32, W - 200); text(S.dSub, W / 2, sy, "center", "rgba(255,255,255,0.9)") }

        ctx.save(); ctx.translate(0, oy)
        // weekday card with brackets, stars and orange stripes
        val cx = 240f; val cyy = 310f; val cw = 600f; val chh = 130f
        ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 1.5
        ctx.beginPath(); ctx.moveTo(cx, cyy + 30); ctx.lineTo(166, cyy + 30); ctx.lineTo(166, cyy + 100); ctx.lineTo(cx, cyy + 100); ctx.stroke()
        ctx.beginPath(); ctx.moveTo(cx + cw, cyy + 30); ctx.lineTo(914, cyy + 30); ctx.lineTo(914, cyy + 100); ctx.lineTo(cx + cw, cyy + 100); ctx.stroke()
        outlineStar(216f, cyy + 100, 9f); outlineStar(864f, cyy + 100, 9f)
        navyCard(cx, cyy, cw, chh, 16f)
        stripe(486f, cyy - 16, 110f, 30f, 22f)
        stripe(470f, cyy + chh - 14, 104f, 30f, 22f)
        val wd = S.dWd.trim().ifEmpty { D.wd }
        fitFont(wd, "700", 86, cw - 80); text(wd, W / 2, cyy + chh / 2 + 4, "center", "#fff")
        hits.add(Hit(cx, cyy + oy, cw, chh, "dWdIn"))

        // three date cards, right to left: solar, lunar, gregorian
        val mg = 82f; val gap = 78f; val w = (W - 2 * mg - 2 * gap) / 3; val y0 = 520f; val h = 340f; val band = 54f
        class Card(val lab: String, val day: String, val dayC: String, val yr: String, val mon: String, val monC: String, val id: String, val ltr: Boolean = false)
        val cards = listOf(
            Card("لمریز", east(D.j[2]), "#fff", east(D.j[0]), SM[D.j[1] - 1], OR, "dDateIn"),
            Card("سپوږمیز", east(D.h[2]), OR, east(D.h[0]), HM.getOrElse(D.h[1] - 1) { "" }, "#fff", "hijSeg"),
            Card("زېږدیز", D.g[2].toString(), "#fff", D.g[0].toString(), GM[D.g[1] - 1], OR, "dDateIn", true)
        )
        cards.forEachIndexed { i, c ->
            val x = W - mg - w - i * (w + gap)
            navyCard(x, y0, w, h, 26f)
            ctx.save(); rr(x, y0, w, h, 26); ctx.clip()
            ctx.fillStyle = "rgba(255,255,255,0.22)"; ctx.fillRect(x, y0 + h - band, w, band)
            ctx.fillStyle = "rgba(255,255,255,0.3)"; ctx.fillRect(x, y0 + h - band, w, 1.5)
            ctx.restore()
            val pw = 124f; val ph = 40f
            ctx.save(); ctx.shadowColor = "rgba(245,114,32,0.35)"; ctx.shadowBlur = 12; ctx.shadowOffsetY = 3
            rr(x + (w - pw) / 2, y0 + 30, pw, ph, 8); ctx.fillStyle = OR; ctx.fill(); ctx.restore()
            font("700", 26); text(c.lab, x + w / 2, y0 + 30 + ph / 2 + 2, "center", "#fff")
            font("700", 112); text(c.day, x + w / 2, y0 + 150, "center", c.dayC, if (c.ltr) "ltr" else "rtl")
            font("700", 40); text(c.yr, x + w / 2, y0 + 240, "center", "#fff", if (c.ltr) "ltr" else "rtl")
            fitFont(c.mon, "700", 30, w - 24); text(c.mon, x + w / 2, y0 + h - band / 2 + 2, "center", c.monC)
            hits.add(Hit(x, y0 + oy, w, h, c.id))
        }
        ctx.restore()

        // social row
        val fy = H - max(56f, oy * 0.55f + 56); val isz = 34f; val ig = 10f
        font("700", 30); val nW = ctx.measureText("النبراس")
        font("400", 28); val hW = ctx.measureText("@al_nibras")
        val tot = RI.SOC.size * isz + (RI.SOC.size - 1) * ig + 24 + hW + 40 + nW; var sx = (W - tot) / 2
        RI.SOC.forEach { ic ->
            rr(sx, fy - isz / 2, isz, isz, 8); ctx.fillStyle = "rgba(32,176,192,0.3)"; ctx.fill()
            RI.paintIcon(ctx, ic, sx + 5, fy - isz / 2 + 5, isz - 10)
            sx += isz + ig
        }
        sx += 24 - ig
        text("@al_nibras", sx, fy + 1, "left", "#fff", "ltr"); sx += hW + 20
        ctx.fillStyle = "rgba(255,255,255,0.4)"; ctx.fillRect(sx - 1, fy - 14, 2, 28); sx += 20
        font("700", 30); text("النبراس", sx, fy + 1, "left", OR, "ltr")
    }

    private fun draw(logoImg: Bitmap?, bgImg: Bitmap?) {
        val sz = SIZES[S.size] ?: SIZES["sq"]!!; val W = sz[0].toFloat(); val H = sz[1].toFloat()
        background(W, H, bgImg)
        // decoration: rings and dot grid
        ctx.strokeStyle = "rgba(32,176,192,0.14)"; ctx.lineWidth = 3
        listOf(floatArrayOf(W + 40, -40f, 260f), floatArrayOf(W + 40, -40f, 340f), floatArrayOf(-80f, H + 60, 300f), floatArrayOf(-80f, H + 60, 390f)).forEach { c ->
            ctx.beginPath(); ctx.arc(c[0], c[1], c[2], 0, Math.PI * 2); ctx.stroke()
        }
        ctx.fillStyle = "rgba(32,176,192,0.16)"
        for (a in 0 until 6) for (b in 0 until 4) { ctx.beginPath(); ctx.arc(W - 80 - a * 26, H * 0.5f + b * 26, 4, 0, 7); ctx.fill() }
        for (a in 0 until 5) for (b in 0 until 3) { ctx.beginPath(); ctx.arc(70 + a * 26, H * 0.32f + b * 26, 4, 0, 7); ctx.fill() }

        val P = 56f; var y: Float
        // logo
        var lw = 0f
        if (S.logoOn && logoImg != null && logoImg.width > 0) {
            var lh = 130f; lw = lh * logoImg.width / logoImg.height
            if (lw > 260) { lw = 260f; lh = lw * logoImg.height / logoImg.width }
            ctx.drawImage(logoImg, P, P - 6, lw, lh)
            lw += 30
        }
        // title
        val title = S.titles[S.type] ?: TITLES[S.type] ?: ""
        val tpx = fitFont(title, "700", 66, W - 2 * P - lw)
        y = P + tpx * 0.6f
        text(title, W - P, y, "right", "#fff")
        y += tpx * 0.65f + 12
        ctx.fillStyle = OR; rr(W - P - 130, y, 130, 9, 4.5); ctx.fill()
        ctx.fillStyle = TEAL; rr(W - P - 162, y, 22, 9, 4.5); ctx.fill()
        y += 9
        val dt = dates(); val dl = ArrayList<String>()
        if (S.solar) dl.add(dt.first)
        if (S.greg) dl.add(dt.second)
        if (dl.isNotEmpty()) { val dpx = fitFont(dl.joinToString("  •  "), "400", 32, W - 2 * P - lw); y += 14 + dpx * 0.6f; text(dl.joinToString("  •  "), W - P, y, "right", "rgba(255,255,255,0.86)"); y += dpx * 0.6f }
        val top = max(y + 28, if (S.logoOn && lw > 0) P + 150 else 0f)

        // footer
        val fy = H - P - 18
        ctx.fillStyle = "rgba(32,176,192,0.35)"; ctx.fillRect(P, fy - 38, W - 2 * P, 2)
        font("700", 34); text("النبراس", W - P, fy, "right", OR)
        font("400", 30); text("@al_nibras", P, fy, "left", "#fff", "ltr")
        var bottom = fy - 60

        val showFx = S.type != "wx"; val showWx = S.type != "fx"
        val fx = if (showFx) CUR.filter { S.fxOn[it.c] == true } else emptyList()
        val cities = if (showWx) CITY.indices.filter { S.cityOn[it] == true } else emptyList()
        val srcs = ArrayList<String>()
        if (fx.isNotEmpty() && L.fxSource().isNotEmpty()) srcs.add(L.fxSource())
        if (cities.isNotEmpty()) srcs.add(WX_SRC)
        if (srcs.isNotEmpty()) {
            val sl = srcs.joinToString("  •  ")
            fitFont(sl, "400", 24, W - 2 * P); text(sl, W / 2, bottom + 8, "center", "rgba(255,255,255,0.6)")
            bottom -= 34
        }
        if (fx.isEmpty() && cities.isEmpty()) { font("400", 36); text("هېڅ توکی نه دی ټاکل شوی", W / 2, (top + bottom) / 2, "center", "rgba(255,255,255,0.7)"); return }

        val avail = bottom - top; val HU = 0.8f; val GAP = 26f; val MAX = 118f
        val gaps = if (fx.isNotEmpty() && cities.isNotEmpty()) GAP else 0f
        fun calc(cols: Int): Float {
            val u = (if (fx.isNotEmpty()) fx.size + HU else 0f) + (if (cities.isNotEmpty()) ceil(cities.size / cols.toFloat()) + HU else 0f)
            return min(MAX, (avail - gaps) / u)
        }
        var cols = 1; var rowH = calc(1)
        if (cities.size > 1 && rowH < 84) { cols = 2; rowH = calc(2) }
        val used = (if (fx.isNotEmpty()) fx.size + HU else 0f) * rowH + (if (cities.isNotEmpty()) (ceil(cities.size / cols.toFloat()) + HU) * rowH else 0f) + gaps
        y = top + max(0f, (avail - used) / 2)
        val cw = W - 2 * P; val ch = rowH * 0.84f; val rad = min(20f, rowH * 0.26f); val hh = rowH * HU
        val npx = min(46f, rowH * 0.44f); val tpx2 = min(40f, rowH * 0.38f)

        if (fx.isNotEmpty()) {
            val colW = min(230f, cw * 0.22f); val xBuy = P + colW * 1.5f; val xSell = P + colW * 0.5f
            val hpx = min(34f, hh * 0.55f)
            font("700", hpx); text("د اسعارو نرخ", W - P - 6, y + hh / 2, "right", OR)
            val lab = min(30f, hh * 0.5f)
            font("700", lab); text("پېر", xBuy, y + hh / 2, "center", "#fff"); text("پلور", xSell, y + hh / 2, "center", OR)
            y += hh
            fx.forEach { x ->
                val v = L.fxVal(x.c); val cy = y + rowH / 2
                ctx.fillStyle = "rgba(255,255,255,0.07)"; rr(P, cy - ch / 2, cw, ch, rad); ctx.fill()
                ctx.strokeStyle = "rgba(32,176,192,0.2)"; ctx.lineWidth = 1.5; ctx.stroke()
                ctx.fillStyle = OR; rr(W - P - 6, cy - ch * 0.3f, 6, ch * 0.6f, 3); ctx.fill()
                font("400", tpx2 * 1.05f); text(x.f, W - P - 26, cy, "right", "#fff")
                val fw = ctx.measureText(x.f)
                font("700", tpx2); val nx = W - P - 40 - fw
                text(x.n, nx, cy, "right", "#fff")
                if (x.u != null) { val w1 = ctx.measureText(x.n); font("400", tpx2 * 0.62f); text("(" + L.dg(x.u) + ")", nx - w1 - 10, cy, "right", "rgba(255,255,255,0.65)") }
                ctx.fillStyle = "rgba(0,0,0,0.18)"; rr(xSell - colW / 2 + 6, cy - ch * 0.36f, colW * 2 - 12, ch * 0.72f, rad * 0.7f); ctx.fill()
                font("700", npx)
                text(L.dg(L.f2(v.buy)), xBuy, cy, "center", "#fff", "ltr")
                text(L.dg(L.f2(v.sell)), xSell, cy, "center", OR, "ltr")
                hits.add(Hit(P, cy - ch / 2, cw, ch, "fx-" + x.c + "-buy"))
                y += rowH
            }
            y += gaps
        }
        if (cities.isNotEmpty()) {
            val hp2 = min(34f, hh * 0.55f)
            font("700", hp2); text(if (S.day != 0) "د سبا هوا" else "د نن هوا", W - P - 6, y + hh / 2, "right", OR)
            font("400", min(26f, hh * 0.45f)); text(L.dg("لوړه / ټیټه °C"), P + 6, y + hh / 2, "left", "rgba(255,255,255,0.75)")
            y += hh
            val gx = 18f; val cellW = (cw - gx * (cols - 1)) / cols
            cities.forEachIndexed { n, i ->
                val col = n % cols; val row = n / cols; val right = W - P - col * (cellW + gx); val left = right - cellW
                val cy = y + row * rowH + rowH / 2; val v = L.wxVal(i); val cd = v.k?.let { COND[it] } ?: ("·" to "—")
                ctx.fillStyle = "rgba(255,255,255,0.07)"; rr(left, cy - ch / 2, cellW, ch, rad); ctx.fill()
                ctx.strokeStyle = "rgba(32,176,192,0.2)"; ctx.lineWidth = 1.5; ctx.stroke()
                val ipx = min(52f, ch * 0.62f)
                font("400", ipx); text(cd.first, right - 16 - ipx * 0.6f, cy, "center", "#fff")
                val tx = right - 26 - ipx * 1.2f; val cpx = min(40f, rowH * 0.36f)
                // temps
                font("700", npx * 0.95f)
                val mx = if (v.max == null) "—" else L.dg(v.max!!.roundToInt()) + "°"; val mn = if (v.min == null) "—" else L.dg(v.min!!.roundToInt()) + "°"
                val mnW = ctx.measureText(mn); val hasP = v.p != null; val ty = if (hasP) cy - ch * 0.13f else cy
                text(mn, left + 18, ty, "left", TEAL, "ltr")
                font("400", npx * 0.6f); text("/", left + 18 + mnW + 10, ty, "left", "rgba(255,255,255,0.5)", "ltr")
                val sw = ctx.measureText("/"); font("700", npx * 0.95f)
                text(mx, left + 18 + mnW + 20 + sw, ty, "left", "#fff", "ltr")
                if (hasP) {
                    val ppx = max(13f, min(24f, ch * 0.24f)); val py = cy + ch * 0.27f
                    RI.paintIcon(ctx, if (v.k == "snow") RI.FLAKEI else RI.UMBI, left + 18, py - ppx * 0.55f, ppx)
                    font("400", ppx); text(L.pct(v.p!!), left + 24 + ppx, py, "left", "rgba(255,255,255,0.82)", "ltr")
                    font("700", npx * 0.95f)
                }
                val maxTempW = mnW + 20 + sw + ctx.measureText(mx) + 30
                val room = tx - (left + 18 + maxTempW)
                if (rowH >= 92) {
                    font("700", cpx); text(CITY[i].name, tx, cy - ch * 0.17f, "right", "#fff")
                    font("400", cpx * 0.72f); text(cd.second, tx, cy + ch * 0.22f, "right", OR)
                } else {
                    val px = fitFont(CITY[i].name, "700", cpx, room * 0.62f)
                    text(CITY[i].name, tx, cy, "right", "#fff")
                    val w2 = ctx.measureText(CITY[i].name)
                    fitFont(cd.second, "400", px * 0.72f, room - w2 - 12)
                    text(cd.second, tx - w2 - 12, cy + 2, "right", OR)
                }
                hits.add(Hit(left, cy - ch / 2, cellW, ch, "wx-" + i + "-max"))
            }
        }
    }
}
