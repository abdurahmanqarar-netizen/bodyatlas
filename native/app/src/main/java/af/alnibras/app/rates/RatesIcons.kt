package af.alnibras.app.rates

import af.alnibras.app.common.Ctx2D
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.roundToLong
import kotlin.math.sin

/** vector icons from app.js — one definition, drawn on the poster canvas and in the panel */
class It(val d: String, val f: String? = null, val s: String? = null, val w: Float = 2f)
class Ic(val vbW: Float, val vbH: Float, val items: List<It>, val clip: String? = null)

object RI {
    private fun f(n: Double): String {
        val r = (n * 100).roundToLong() / 100.0
        return if (r == Math.floor(r) && !r.isInfinite()) r.toLong().toString() else r.toString()
    }
    private fun f(n: Number) = f(n.toDouble())
    fun circ(cx: Number, cy: Number, r: Number): String {
        val x = cx.toDouble(); val y = cy.toDouble(); val rr = r.toDouble()
        return "M" + f(x - rr) + " " + f(y) + "a" + f(rr) + " " + f(rr) + " 0 1 1 " + f(2 * rr) + " 0a" + f(rr) + " " + f(rr) + " 0 1 1 " + f(-2 * rr) + " 0z"
    }
    fun R(x: Number, y: Number, w: Number, h: Number) = "M" + f(x) + " " + f(y) + "h" + f(w) + "v" + f(h) + "h" + f(-w.toDouble()) + "z"
    fun rays(cx: Double, cy: Double, r1: Double, r2: Double, n: Int = 8): String {
        val s = StringBuilder()
        for (i in 0 until n) { val a = i * 2 * PI / n; val c = cos(a); val sn = sin(a); s.append("M" + f(cx + c * r1) + " " + f(cy + sn * r1) + "L" + f(cx + c * r2) + " " + f(cy + sn * r2)) }
        return s.toString()
    }
    fun star(cx: Double, cy: Double, r: Double, rot: Double = 0.0): String {
        val s = StringBuilder(); val ri = r * 0.382
        for (i in 0 until 10) { val a = rot - PI / 2 + i * PI / 5; val q = if (i % 2 == 1) ri else r; s.append((if (i > 0) "L" else "M") + f(cx + cos(a) * q) + " " + f(cy + sin(a) * q)) }
        return s.toString() + "z"
    }
    private fun cloud(dx: Double, dy: Double, k: Double = 1.0): String {
        fun C(cx: Double, cy: Double, r: Double) = circ(dx + cx * k, dy + cy * k, r * k)
        return C(22.0, 40.0, 10.0) + C(34.0, 31.0, 13.0) + C(46.0, 40.0, 10.0) + R(dx + 22 * k, dy + 40 * k, 24 * k, 10 * k)
    }
    private fun n(v: Double) = f(v)
    private fun drop(x: Double, y: Double) = "M" + n(x) + " " + n(y - 6) + "Q" + n(x + 5) + " " + n(y + 1) + " " + n(x + 4) + " " + n(y + 3) + "A4 4 0 0 1 " + n(x - 4) + " " + n(y + 3) + "Q" + n(x - 5) + " " + n(y + 1) + " " + n(x) + " " + n(y - 6) + "Z"
    private fun flake(x: Double, y: Double) = "M" + n(x) + " " + n(y - 5) + "V" + n(y + 5) + "M" + n(x - 4.33) + " " + n(y - 2.5) + "L" + n(x + 4.33) + " " + n(y + 2.5) + "M" + n(x - 4.33) + " " + n(y + 2.5) + "L" + n(x + 4.33) + " " + n(y - 2.5)

    private const val SUN = "#FFC21A"; private const val WHITE = "#EEF4F6"; private const val SHADE = "#A9BEC7"; private const val GREY = "#CFDAE0"; private const val SHADE2 = "#8AA1AB"
    private fun wx(vararg items: It) = Ic(64f, 64f, items.toList())
    val WXI: Map<String, Ic> = run {
        val m = hashMapOf(
            "clear" to wx(It(rays(32.0, 32.0, 17.0, 25.0), s = SUN, w = 4f), It(circ(32, 32, 12), f = SUN)),
            "part" to wx(It(rays(22.0, 22.0, 13.0, 19.0), s = SUN, w = 3.5f), It(circ(22, 22, 9), f = SUN), It(cloud(6.0, 11.0, 0.85), f = SHADE), It(cloud(6.0, 8.0, 0.85), f = WHITE)),
            "cloud" to wx(It(cloud(-2.0, 1.0), f = SHADE), It(cloud(-2.0, -2.0), f = WHITE)),
            "fog" to wx(It(cloud(-2.0, -7.0), f = SHADE), It(cloud(-2.0, -10.0), f = "#DDE6EA"), It("M12 47h40M18 54h34M12 61h28", s = "#B9CBD2", w = 4f)),
            "rain" to wx(It(cloud(-2.0, -7.0), f = SHADE2), It(cloud(-2.0, -10.0), f = GREY), It(drop(22.0, 50.0) + drop(33.0, 55.0) + drop(44.0, 50.0), f = "#3FA9F5")),
            "snow" to wx(It(cloud(-2.0, -7.0), f = SHADE2), It(cloud(-2.0, -10.0), f = GREY), It(flake(22.0, 50.0) + flake(34.0, 57.0) + flake(46.0, 50.0), s = "#E6F6FF", w = 2.5f)),
            "storm" to wx(It(cloud(-2.0, -7.0), f = "#6F8791"), It(cloud(-2.0, -10.0), f = "#B7C6CD"), It("M35 40L25 53h8l-4 10 13-15h-8l4-8z", f = "#FF9A1F"))
        )
        m["mix"] = m["rain"]!!
        m
    }
    // small chance-of-precipitation icons for the % line
    val UMBI = Ic(16f, 16f, listOf(It("M1.5 8.5A6.5 6.5 0 0 1 14.5 8.5Z", f = "#3FA9F5"), It("M8 2V1.2M8 8.5v4.3a1.6 1.6 0 0 1-3.2 0", s = "#3FA9F5", w = 1.6f)))
    val FLAKEI = Ic(16f, 16f, listOf(It(flake(8.0, 8.0), s = "#E6F6FF", w = 1.8f)))
    private const val FCLIP = "M6 0h48a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6V6a6 6 0 0 1 6-6z"
    private fun flag(items: List<It>) = Ic(60f, 40f, items + It(FCLIP, s = "rgba(255,255,255,0.4)", w = 2f), FCLIP)
    private fun tri(h: Double, a: String, b: String, c: String) = listOf(It(R(0, 0, 60, h), f = a), It(R(0, h, 60, 40 - 2 * h), f = b), It(R(0, 40 - h, 60, h), f = c))
    val FLAG: Map<String, Ic> = run {
        val st13 = 40.0 / 13
        val usStripes = StringBuilder(); var i0 = 0
        while (i0 < 13) { usStripes.append(R(0, i0 * st13, 60, st13)); i0 += 2 }
        val usStars = StringBuilder()
        for (r0 in 0 until 4) for (c0 in 0 until 5) usStars.append(circ(3.2 + c0 * 4.9 + (r0 % 2) * 1.6, 3 + r0 * 5, 0.95))
        val euStars = StringBuilder()
        for (e0 in 0 until 12) euStars.append(star(30 + 11 * cos(e0 * PI / 6), 20 + 11 * sin(e0 * PI / 6), 2.4))
        mapOf(
            "USD" to flag(listOf(It(R(0, 0, 60, 40), f = "#FFFFFF"), It(usStripes.toString(), f = "#B22234"), It(R(0, 0, 26, 7 * st13), f = "#3C3B6E"), It(usStars.toString(), f = "#FFFFFF"))),
            "EUR" to flag(listOf(It(R(0, 0, 60, 40), f = "#003399"), It(euStars.toString(), f = "#FFCC00"))),
            "GBP" to flag(listOf(It(R(0, 0, 60, 40), f = "#012169"), It("M0 0L60 40M60 0L0 40", s = "#FFFFFF", w = 8f), It("M0 0L60 40M60 0L0 40", s = "#C8102E", w = 2.6f),
                It("M30 0v40M0 20h60", s = "#FFFFFF", w = 12f), It("M30 0v40M0 20h60", s = "#C8102E", w = 7f))),
            "AED" to flag(listOf(It(R(0, 0, 60, 13.4), f = "#00732F"), It(R(0, 13.3, 60, 13.4), f = "#FFFFFF"), It(R(0, 26.6, 60, 13.4), f = "#000000"), It(R(0, 0, 16, 40), f = "#EF3340"))),
            "SAR" to flag(listOf(It(R(0, 0, 60, 40), f = "#006C35"), It("M14 15c3-4 5 3 8 0s5 3 8 0 5 3 8 0 5 3 8 0", s = "#FFFFFF", w = 2f),
                It("M15 27h28M43 24.5v5M15 27l-2 -2", s = "#FFFFFF", w = 2.2f))),
            "PKR" to flag(listOf(It(R(0, 0, 60, 40), f = "#01411C"), It(R(0, 0, 15, 40), f = "#FFFFFF"), It(circ(38.5, 21, 10.5), f = "#FFFFFF"), It(circ(42, 18, 9), f = "#01411C"), It(star(45.0, 15.0, 3.6, 0.4), f = "#FFFFFF"))),
            "INR" to flag(tri(13.34, "#FF9933", "#FFFFFF", "#138808") + listOf(It(circ(30, 20, 5), s = "#000080", w = 1.3f), It(rays(30.0, 20.0, 0.0, 5.0, 12), s = "#000080", w = 0.6f))),
            "IRR" to flag(tri(13.34, "#239F40", "#FFFFFF", "#DA0000") + listOf(It(circ(30, 20, 3.8), s = "#DA0000", w = 1.4f), It("M30 14.8v10.4", s = "#DA0000", w = 1.6f))),
            "CNY" to flag(listOf(It(R(0, 0, 60, 40), f = "#EE1C25"), It(star(11.0, 11.0, 6.5) + star(21.0, 4.5, 2.1, 0.4) + star(25.0, 8.5, 2.1, 0.9) + star(25.0, 14.5, 2.1, 0.0) + star(21.0, 18.5, 2.1, 0.6), f = "#FFDE00"))),
            "TRY" to flag(listOf(It(R(0, 0, 60, 40), f = "#E30A17"), It(circ(24, 20, 10), f = "#FFFFFF"), It(circ(26.6, 20, 8), f = "#E30A17"), It(star(36.6, 20.0, 3.8, -PI / 2), f = "#FFFFFF")))
        )
    }
    val SOC = listOf(
        Ic(24f, 24f, listOf(It("M4 4h4.6l11.4 16h-4.6z", f = "#fff"), It("M19.4 4l-6.5 7.3M11.2 12.9 4.6 20", s = "#fff", w = 1.8f))),
        Ic(24f, 24f, listOf(It("M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21z", f = "#fff"))),
        Ic(24f, 24f, listOf(It("M2.8 11.3 20.6 4.4c.8-.3 1.5.2 1.2 1.4l-3 14.2c-.2 1-.8 1.2-1.7.8l-4.6-3.4-2.2 2.1c-.3.3-.5.4-.9.4l.3-4.7 8.6-7.8c.4-.3-.1-.5-.6-.2L7 13.9l-4.6-1.4c-1-.3-1-1 .4-1.2z", f = "#fff"))),
        Ic(24f, 24f, listOf(It("M2.5 8.5a3.2 3.2 0 0 1 3.2-3.2h12.6a3.2 3.2 0 0 1 3.2 3.2v7a3.2 3.2 0 0 1-3.2 3.2H5.7a3.2 3.2 0 0 1-3.2-3.2z", f = "#fff"), It("M10 8.8v6.4l5.4-3.2z", f = "#003040")))
    )

    fun paintIcon(c: Ctx2D, ic: Ic, x: Float, y: Float, h: Float) {
        val k = h / ic.vbH
        c.save(); c.translate(x, y); c.scale(k, k)
        ic.clip?.let { c.clip(Ctx2D.path2D(it)) }
        c.lineCap = "round"; c.lineJoin = "round"
        ic.items.forEach { it0 ->
            val p = Ctx2D.path2D(it0.d)
            if (it0.f != null) { c.fillStyle = it0.f; c.fill(p) }
            if (it0.s != null) { c.strokeStyle = it0.s; c.lineWidth = it0.w; c.stroke(p) }
        }
        c.restore()
    }
}
