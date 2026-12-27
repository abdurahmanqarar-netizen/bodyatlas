package af.alnibras.app.common

import android.graphics.Bitmap
import android.graphics.BlurMaskFilter
import android.graphics.Canvas
import android.graphics.DashPathEffect
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import androidx.core.graphics.PathParser
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

/** Fonts used on the posters (same files as the web: Bahij Janna 400/700). */
class Fonts(val regular: Typeface, val bold: Typeface) {
    fun of(weight: Int): Typeface = if (weight >= 600) bold else regular
}

/** A canvas gradient (linear or radial), mirroring CanvasGradient. */
class Grad private constructor(
    private val linear: Boolean,
    private val a: FloatArray
) {
    private val stops = ArrayList<Pair<Float, Int>>()
    fun addColorStop(p: Number, color: String): Grad { stops.add(p.toFloat() to Css.color(color)); return this }
    fun shader(): Shader {
        val s = stops.sortedBy { it.first }
        val cols = s.map { it.second }.toIntArray()
        val pos = s.map { it.first }.toFloatArray()
        val c = if (cols.size == 1) intArrayOf(cols[0], cols[0]) else cols
        val p = if (pos.size == 1) floatArrayOf(0f, 1f) else pos
        return if (linear) LinearGradient(a[0], a[1], a[2], a[3], c, p, Shader.TileMode.CLAMP)
        else {
            // canvas radial from (x0,y0,r0) to (x1,y1,r1); here always r0 = 0 and same centre
            val r1 = max(0.01f, a[5])
            val r0 = a[2]
            val pp = if (r0 > 0f) p.map { (r0 + it * (r1 - r0)) / r1 }.toFloatArray() else p
            RadialGradient(a[3], a[4], r1, c, pp, Shader.TileMode.CLAMP)
        }
    }
    companion object {
        fun linear(x0: Number, y0: Number, x1: Number, y1: Number) =
            Grad(true, floatArrayOf(x0.toFloat(), y0.toFloat(), x1.toFloat(), y1.toFloat()))
        fun radial(x0: Number, y0: Number, r0: Number, x1: Number, y1: Number, r1: Number) =
            Grad(false, floatArrayOf(x0.toFloat(), y0.toFloat(), r0.toFloat(), x1.toFloat(), y1.toFloat(), r1.toFloat()))
    }
}

object Css {
    private val cache = HashMap<String, Int>()
    fun color(s: String): Int = cache.getOrPut(s) { parse(s) }
    private fun parse(raw: String): Int {
        val s = raw.trim()
        if (s.equals("transparent", true)) return 0
        if (s.startsWith("#")) {
            val h = s.substring(1)
            return when (h.length) {
                3 -> {
                    val r = h[0].digitToInt(16) * 17; val g = h[1].digitToInt(16) * 17; val b = h[2].digitToInt(16) * 17
                    android.graphics.Color.argb(255, r, g, b)
                }
                6 -> (0xFF000000.toInt()) or h.toInt(16)
                8 -> {
                    val v = h.toLong(16)
                    val r = ((v shr 24) and 0xFF).toInt(); val g = ((v shr 16) and 0xFF).toInt()
                    val b = ((v shr 8) and 0xFF).toInt(); val a = (v and 0xFF).toInt()
                    android.graphics.Color.argb(a, r, g, b)
                }
                else -> android.graphics.Color.BLACK
            }
        }
        val m = Regex("""rgba?\(([^)]*)\)""").find(s) ?: return android.graphics.Color.BLACK
        val parts = m.groupValues[1].split(Regex("""[\s,/]+""")).filter { it.isNotBlank() }
        val r = parts.getOrNull(0)?.toFloatOrNull() ?: 0f
        val g = parts.getOrNull(1)?.toFloatOrNull() ?: 0f
        val b = parts.getOrNull(2)?.toFloatOrNull() ?: 0f
        val a = parts.getOrNull(3)?.let { if (it.endsWith("%")) it.dropLast(1).toFloat() / 100f else it.toFloat() } ?: 1f
        return android.graphics.Color.argb((a * 255f + 0.5f).toInt().coerceIn(0, 255), r.toInt(), g.toInt(), b.toInt())
    }
}

/**
 * A small HTML-canvas-2D look-alike over android.graphics.Canvas, so the web drawing code
 * (same coordinates, same order of operations) can be ported one line at a time.
 */
class Ctx2D(val canvas: Canvas, private val fonts: Fonts) {
    private class St(
        var fill: Any = "#000000",
        var stroke: Any = "#000000",
        var lineWidth: Float = 1f,
        var lineCap: String = "butt",
        var lineJoin: String = "miter",
        var alpha: Float = 1f,
        var weight: Int = 400,
        var size: Float = 10f,
        var textAlign: String = "start",
        var textBaseline: String = "alphabetic",
        var direction: String = "ltr",
        var shadowColor: String = "transparent",
        var shadowBlur: Float = 0f,
        var shadowOffsetX: Float = 0f,
        var shadowOffsetY: Float = 0f,
        var dash: FloatArray? = null
    ) {
        fun copy() = St(fill, stroke, lineWidth, lineCap, lineJoin, alpha, weight, size, textAlign, textBaseline, direction,
            shadowColor, shadowBlur, shadowOffsetX, shadowOffsetY, dash)
    }

    private var st = St()
    private val stack = ArrayList<St>()
    private var path = Path()
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG or Paint.SUBPIXEL_TEXT_FLAG)
    private val tp = Paint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG)

    var fillStyle: Any
        get() = st.fill
        set(v) { st.fill = v }
    var strokeStyle: Any
        get() = st.stroke
        set(v) { st.stroke = v }
    var lineWidth: Number
        get() = st.lineWidth
        set(v) { st.lineWidth = v.toFloat() }
    var lineCap: String
        get() = st.lineCap
        set(v) { st.lineCap = v }
    var lineJoin: String
        get() = st.lineJoin
        set(v) { st.lineJoin = v }
    var globalAlpha: Number
        get() = st.alpha
        set(v) { st.alpha = v.toFloat().coerceIn(0f, 1f) }
    var textAlign: String
        get() = st.textAlign
        set(v) { st.textAlign = v }
    var textBaseline: String
        get() = st.textBaseline
        set(v) { st.textBaseline = v }
    var direction: String
        get() = st.direction
        set(v) { st.direction = v }
    var shadowColor: String
        get() = st.shadowColor
        set(v) { st.shadowColor = v }
    var shadowBlur: Number
        get() = st.shadowBlur
        set(v) { st.shadowBlur = v.toFloat() }
    var shadowOffsetX: Number
        get() = st.shadowOffsetX
        set(v) { st.shadowOffsetX = v.toFloat() }
    var shadowOffsetY: Number
        get() = st.shadowOffsetY
        set(v) { st.shadowOffsetY = v.toFloat() }

    /** ctx.font = weight + " " + size + "px " + FONT */
    fun font(weight: Int, size: Number) { st.weight = weight; st.size = size.toFloat() }
    fun font(weight: String, size: Number) = font(weight.toIntOrNull() ?: 400, size)

    fun setLineDash(arr: FloatArray) { st.dash = if (arr.isEmpty()) null else arr }

    fun save() { stack.add(st.copy()); canvas.save() }
    fun restore() {
        if (stack.isNotEmpty()) { st = stack.removeAt(stack.size - 1); canvas.restore() }
    }
    fun setTransform() { canvas.setMatrix(null) }
    fun translate(x: Number, y: Number) = canvas.translate(x.toFloat(), y.toFloat())
    fun rotate(rad: Number) = canvas.rotate((rad.toDouble() * 180.0 / PI).toFloat())
    fun scale(x: Number, y: Number) = canvas.scale(x.toFloat(), y.toFloat())

    fun createLinearGradient(x0: Number, y0: Number, x1: Number, y1: Number) = Grad.linear(x0, y0, x1, y1)
    fun createRadialGradient(x0: Number, y0: Number, r0: Number, x1: Number, y1: Number, r1: Number) = Grad.radial(x0, y0, r0, x1, y1, r1)

    // ---------- path ----------
    private var hasPoint = false
    fun beginPath() { path = Path(); hasPoint = false }
    fun moveTo(x: Number, y: Number) { path.moveTo(x.toFloat(), y.toFloat()); hasPoint = true }
    fun lineTo(x: Number, y: Number) {
        if (!hasPoint) moveTo(x, y) else path.lineTo(x.toFloat(), y.toFloat())
    }
    fun quadraticCurveTo(cx: Number, cy: Number, x: Number, y: Number) {
        path.quadTo(cx.toFloat(), cy.toFloat(), x.toFloat(), y.toFloat()); hasPoint = true
    }
    fun closePath() { path.close() }
    fun rect(x: Number, y: Number, w: Number, h: Number) {
        val l = x.toFloat(); val t = y.toFloat()
        path.addRect(min(l, l + w.toFloat()), min(t, t + h.toFloat()), max(l, l + w.toFloat()), max(t, t + h.toFloat()), Path.Direction.CW)
        path.moveTo(l, t); hasPoint = true
    }
    /** rounded rect path (the web's rr() built from arcTo) */
    fun roundRect(x: Number, y: Number, w: Number, h: Number, r: Number) {
        beginPath()
        val wf = w.toFloat(); val hf = h.toFloat()
        val rf = min(r.toFloat(), min(abs(wf) / 2f, abs(hf) / 2f)).coerceAtLeast(0f)
        path.addRoundRect(RectF(x.toFloat(), y.toFloat(), x.toFloat() + wf, y.toFloat() + hf), rf, rf, Path.Direction.CW)
        hasPoint = true
    }
    fun arc(cx: Number, cy: Number, r: Number, a0: Number, a1: Number, ccw: Boolean = false) {
        val x = cx.toFloat(); val y = cy.toFloat(); val rr = max(0f, r.toFloat())
        val s = a0.toDouble(); val e = a1.toDouble()
        val twoPi = 2 * PI
        var sweep: Double
        if (!ccw) {
            sweep = e - s
            if (sweep >= twoPi) sweep = twoPi
            else { sweep %= twoPi; if (sweep < 0) sweep += twoPi }
        } else {
            sweep = e - s
            if (sweep <= -twoPi) sweep = -twoPi
            else { sweep %= twoPi; if (sweep > 0) sweep -= twoPi }
        }
        val oval = RectF(x - rr, y - rr, x + rr, y + rr)
        val sd = (s * 180 / PI).toFloat()
        if (abs(sweep) >= twoPi - 1e-9) {
            // full circle: start point + two halves (Android drops 360° sweeps)
            path.arcTo(oval, sd, 180f, !hasPoint)
            path.arcTo(oval, sd + 180f, 180f, false)
        } else {
            path.arcTo(oval, sd, (sweep * 180 / PI).toFloat(), !hasPoint)
        }
        hasPoint = true
    }
    fun ellipse(cx: Number, cy: Number, rx: Number, ry: Number) {
        val x = cx.toFloat(); val y = cy.toFloat()
        path.addOval(RectF(x - rx.toFloat(), y - ry.toFloat(), x + rx.toFloat(), y + ry.toFloat()), Path.Direction.CW)
        hasPoint = true
    }

    private fun colorWithAlpha(c: Int, a: Float): Int {
        val ca = android.graphics.Color.alpha(c)
        return (c and 0x00FFFFFF) or (((ca * a) + 0.5f).toInt().coerceIn(0, 255) shl 24)
    }
    private fun applyShadow(p: Paint) {
        val sc = Css.color(st.shadowColor)
        if (android.graphics.Color.alpha(sc) != 0 && (st.shadowBlur > 0f || st.shadowOffsetX != 0f || st.shadowOffsetY != 0f)) {
            // canvas: sigma = blur / 2 ; skia: sigma = 0.57735 * radius + 0.5
            val radius = max(0.1f, (st.shadowBlur / 2f - 0.5f) / 0.57735f)
            p.setShadowLayer(radius, st.shadowOffsetX, st.shadowOffsetY, colorWithAlpha(sc, st.alpha))
        } else p.clearShadowLayer()
    }
    private fun setupPaint(p: Paint, style: Any) {
        p.reset()
        p.isAntiAlias = true
        p.isFilterBitmap = true
        when (style) {
            is Grad -> { p.shader = style.shader(); p.color = android.graphics.Color.BLACK; p.alpha = (st.alpha * 255f + 0.5f).toInt() }
            is Int -> { p.shader = null; p.color = colorWithAlpha(style, st.alpha) }
            else -> { p.shader = null; p.color = colorWithAlpha(Css.color(style.toString()), st.alpha) }
        }
        applyShadow(p)
    }
    private fun setupStroke(p: Paint) {
        setupPaint(p, st.stroke)
        p.style = Paint.Style.STROKE
        p.strokeWidth = st.lineWidth
        p.strokeCap = when (st.lineCap) { "round" -> Paint.Cap.ROUND; "square" -> Paint.Cap.SQUARE; else -> Paint.Cap.BUTT }
        p.strokeJoin = when (st.lineJoin) { "round" -> Paint.Join.ROUND; "bevel" -> Paint.Join.BEVEL; else -> Paint.Join.MITER }
        p.strokeMiter = 10f
        st.dash?.let { d -> p.pathEffect = DashPathEffect(if (d.size % 2 == 1) d + d else d, 0f) }
    }

    fun fill() { setupPaint(paint, st.fill); paint.style = Paint.Style.FILL; canvas.drawPath(path, paint) }
    fun fill(p: Path) { setupPaint(paint, st.fill); paint.style = Paint.Style.FILL; canvas.drawPath(p, paint) }
    fun stroke() { setupStroke(paint); canvas.drawPath(path, paint) }
    fun stroke(p: Path) { setupStroke(paint); canvas.drawPath(p, paint) }
    fun clip() { canvas.clipPath(path) }
    fun clip(p: Path) { canvas.clipPath(p) }

    fun fillRect(x: Number, y: Number, w: Number, h: Number) {
        setupPaint(paint, st.fill); paint.style = Paint.Style.FILL
        val l = x.toFloat(); val t = y.toFloat()
        canvas.drawRect(min(l, l + w.toFloat()), min(t, t + h.toFloat()), max(l, l + w.toFloat()), max(t, t + h.toFloat()), paint)
    }

    fun drawImage(b: Bitmap, x: Number, y: Number, w: Number, h: Number) {
        paint.reset(); paint.isAntiAlias = true; paint.isFilterBitmap = true
        paint.alpha = (st.alpha * 255f + 0.5f).toInt()
        applyShadow(paint)
        canvas.drawBitmap(b, null, RectF(x.toFloat(), y.toFloat(), x.toFloat() + w.toFloat(), y.toFloat() + h.toFloat()), paint)
    }

    // ---------- text ----------
    private fun textPaint(): Paint {
        tp.reset()
        tp.isAntiAlias = true
        tp.isSubpixelText = true
        tp.typeface = fonts.of(st.weight)
        tp.textSize = st.size
        tp.textAlign = Paint.Align.LEFT
        return tp
    }
    private fun marked(s: String) = (if (st.direction == "rtl") "\u200F" else "\u200E") + s
    fun measureText(s: String): Float = textPaint().measureText(marked(s))

    fun fillText(s: String, x: Number, y: Number, maxWidth: Number? = null) {
        if (s.isEmpty()) return
        val p = textPaint()
        val t = marked(s)
        var w = p.measureText(t)
        val mw = maxWidth?.toFloat()
        if (mw != null) {
            if (mw <= 0f) return
            if (w > mw) { p.textScaleX = mw / w; w = mw }
        }
        val rtl = st.direction == "rtl"
        val al = when (st.textAlign) { "start" -> if (rtl) "right" else "left"; "end" -> if (rtl) "left" else "right"; else -> st.textAlign }
        val xl = when (al) { "right" -> x.toFloat() - w; "center" -> x.toFloat() - w / 2f; else -> x.toFloat() }
        val fm = p.fontMetrics
        val asc = -fm.ascent; val desc = fm.descent
        // Chrome measures top/middle/bottom on the em square: ascent and descent scaled to sum to 1em
        val em = st.size / max(1e-3f, asc + desc)
        val by = y.toFloat() + when (st.textBaseline) {
            "middle" -> (asc - desc) * em / 2f
            "top", "hanging" -> asc * em
            "bottom", "ideographic" -> -desc * em
            else -> 0f
        }
        setupPaint(paint, st.fill)
        p.shader = paint.shader
        p.color = paint.color
        if (st.fill is Grad) p.alpha = paint.alpha
        applyShadow(p)
        p.style = Paint.Style.FILL
        canvas.drawText(t, xl, by, p)
    }

    companion object {
        /** SVG path data → android Path (Path2D(d) on the web) */
        private val pathCache = HashMap<String, Path>()
        fun path2D(d: String): Path = pathCache.getOrPut(d) { PathParser.createPathFromPathData(d) ?: Path() }
        @Suppress("unused") val blurUnused = BlurMaskFilter.Blur.NORMAL
    }
}
