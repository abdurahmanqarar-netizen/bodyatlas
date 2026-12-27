package af.alnibras.app.ui

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.unit.dp

/** The same inline SVG icons the web tools use (Lucide line icons + brand glyphs), as Compose vectors. */
object NIcons {
    private fun n(v: Float): String = if (v == v.toInt().toFloat()) v.toInt().toString() else v.toString()
    fun rect(x: Float, y: Float, w: Float, h: Float, rx: Float = 0f): String {
        if (rx <= 0f) return "M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z"
        return "M${n(x + rx)} ${n(y)}h${n(w - 2 * rx)}a${n(rx)} ${n(rx)} 0 0 1 ${n(rx)} ${n(rx)}v${n(h - 2 * rx)}a${n(rx)} ${n(rx)} 0 0 1 ${n(-rx)} ${n(rx)}h${n(-(w - 2 * rx))}a${n(rx)} ${n(rx)} 0 0 1 ${n(-rx)} ${n(-rx)}v${n(-(h - 2 * rx))}a${n(rx)} ${n(rx)} 0 0 1 ${n(rx)} ${n(-rx)}z"
    }
    fun circle(cx: Float, cy: Float, r: Float): String =
        "M${n(cx - r)} ${n(cy)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0z"

    private fun line(name: String, strokes: List<String>, fills: List<String> = emptyList(), sw: Float = 2f): ImageVector =
        ImageVector.Builder(name, 24.dp, 24.dp, 24f, 24f).apply {
            strokes.forEach {
                addPath(pathData = addPathNodes(it), fill = null, stroke = SolidColor(Color.White), strokeLineWidth = sw,
                    strokeLineCap = StrokeCap.Round, strokeLineJoin = StrokeJoin.Round)
            }
            fills.forEach { addPath(pathData = addPathNodes(it), fill = SolidColor(Color.White)) }
        }.build()
    private fun solid(name: String, vararg fills: String): ImageVector =
        ImageVector.Builder(name, 24.dp, 24.dp, 24f, 24f).apply {
            fills.forEach { addPath(pathData = addPathNodes(it), fill = SolidColor(Color.White)) }
        }.build()

    // ---------- home (nibras/index.html) ----------
    val homePoster = line("homePoster", listOf(rect(3f, 3f, 18f, 18f, 2f), circle(9f, 9f, 2f), "M21 15l-3.1-3.1a2 2 0 0 0-2.8 0L6 21"))
    val homeVideo = line("homeVideo", listOf("M16 13l5.2 3.5a.5.5 0 0 0 .8-.4V7.9a.5.5 0 0 0-.8-.4L16 11", rect(2f, 6f, 14f, 12f, 2f)))
    val homeRatesMain = line("homeRatesMain", listOf(circle(8f, 8f, 6f), "M18.1 10.4A6 6 0 1 1 10.3 18", "M7 6h1v4", "M16.7 13.9l.7.7-2.8 2.8"))
    val homeRatesBadge = line("homeRatesBadge", listOf("M12 2v2", "M4.9 4.9l1.4 1.4", "M20 12h2", "M19.1 4.9l-1.4 1.4", "M15.9 13A4 4 0 0 0 8.4 9.6", "M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6z"))
    val homeReel = line("homeReel", listOf(circle(12f, 12f, 9f), circle(12f, 12f, 1.5f), circle(12f, 7f, 1.6f), circle(12f, 17f, 1.6f), circle(7f, 12f, 1.6f), circle(17f, 12f, 1.6f), "M12 21h9"))
    val arrow = line("arrow", listOf("M15 5l-7 7 7 7"), sw = 2.4f)

    val socialX = solid("x", "M18.9 2H22l-6.8 7.8L23 22h-6.3l-4.9-6.4L6.1 22H3l7.3-8.3L2.6 2h6.4l4.4 5.9L18.9 2zm-1.1 18h1.7L7.4 3.9H5.6L17.8 20z")
    val socialFb = solid("fb", "M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.5c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.4H7.3v3.2h2.8V22h3.4z")
    val socialTg = solid("tg", "M21.9 4.3l-3.2 15.1c-.2 1-.9 1.3-1.7.8l-4.8-3.6-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.6 13.1 1.9 11.6c-1-.3-1-1 .2-1.5L20.6 3c.9-.3 1.6.2 1.3 1.3z")
    val socialYt = solid("yt", "M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.6 15.6V8.4l6.2 3.6-6.2 3.6z")

    // ---------- poster sprite (nibras/poster/index.html <symbol>s) ----------
    val layout = line("layout", listOf(rect(3f, 3f, 18f, 7f, 1f), rect(3f, 14f, 9f, 7f, 1f), rect(16f, 14f, 5f, 7f, 1f)))
    val type = line("type", listOf("M12 4v16M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2M9 20h6"))
    val palette = line("palette", listOf("M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z",
        circle(13.5f, 6.5f, .5f), circle(17.5f, 10.5f, .5f), circle(6.5f, 12.5f, .5f), circle(8.5f, 7.5f, .5f)),
        fills = listOf(circle(13.5f, 6.5f, .5f), circle(17.5f, 10.5f, .5f), circle(6.5f, 12.5f, .5f), circle(8.5f, 7.5f, .5f)))
    val image = line("image", listOf(rect(3f, 3f, 18f, 18f, 2f), circle(9f, 9f, 2f), "m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"))
    val imagePlus = line("imagePlus", listOf("M16 5h6M19 2v6M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5M21 15l-3.086-3.086a2 2 0 0 0-2.828 0L6 21", circle(9f, 9f, 2f)))
    val badge = line("badge", listOf("M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z", "m9 12 2 2 4-4"))
    val calendar = line("calendar", listOf("M8 2v4M16 2v4", rect(3f, 4f, 18f, 18f, 2f), "M3 10h18"))
    val crop = line("crop", listOf("M6 2v14a2 2 0 0 0 2 2h14M18 22V8a2 2 0 0 0-2-2H2"))
    val download = line("download", listOf("M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"))
    val upload = line("upload", listOf("M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"))
    val share = line("share", listOf(circle(18f, 5f, 3f), circle(6f, 12f, 3f), circle(18f, 19f, 3f), "m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98"))
    val x = line("x", listOf("M18 6 6 18M6 6l12 12"))
    val left = line("left", listOf("m12 19-7-7 7-7M19 12H5"))
    val right = line("right", listOf("M5 12h14M12 5l7 7-7 7"))
    val up = line("up", listOf("m5 12 7-7 7 7M12 19V5"))
    val down = line("down", listOf("M12 5v14M19 12l-7 7-7-7"))
    val reset = line("reset", listOf("M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5"))
    val aDown = line("aDown", listOf("m14 12 4 4 4-4M18 16V7M2 16l4.039-9.69a.5.5 0 0 1 .923 0L11 16M3.304 13h6.392"))
    val aUp = line("aUp", listOf("m14 11 4-4 4 4M18 16V7M2 16l4.039-9.69a.5.5 0 0 1 .923 0L11 16M3.304 13h6.392"))
    val minus = line("minus", listOf("M5 12h14"))
    val plus = line("plus", listOf("M5 12h14M12 5v14"))
    val pin = line("pin", listOf("M12 17v5", "M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"))
    val folder = line("folder", listOf("M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"))
    val trash = line("trash", listOf("M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"))

    // ---------- rates page ----------
    val back = line("back", listOf("M5 12h14", "m12 5 7 7-7 7"))
    val refresh = line("refresh", listOf("M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8", "M21 3v5h-5", "M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16", "M8 16H3v5"))
    val download2 = line("download2", listOf("M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", "M7 10L12 15L17 10", "M12 15L12 3"))
    val share2 = line("share2", listOf(circle(18f, 5f, 3f), circle(6f, 12f, 3f), circle(18f, 19f, 3f), "M8.59 13.51L15.42 17.49", "M15.41 6.51L8.59 10.49"))
    val upload2 = line("upload2", listOf("M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", "M17 8L12 3L7 8", "M12 3L12 15"))
}
