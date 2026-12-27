package af.alnibras.app.poster

import android.graphics.Bitmap
import org.json.JSONObject

class PhotoSlot(
    var img: Bitmap? = null,
    var name: String = "",
    var zoom: Float = 1f,
    var px: Float = 0f,
    var py: Float = 0f,
    var file: String? = null
) {
    fun copy() = PhotoSlot(img, name, zoom, px, py, file)
}

data class LogoRect(val x: Float, val y: Float, val w: Float, val h: Float, val bx: Float, val by: Float)

/** Everything the poster drawing reads — the web's `state`, `dateOpt` and the form fields. */
class PosterState {
    var hColor = ""
    var eColor = ""
    var template = "classic"
    var size = "square"
    var logo: Bitmap? = null
    var logoMode = "none" // none | brand | custom
    var logoName = ""
    var tag = true
    var decor = true
    var hScale = 1f
    var logoScale = 1f
    var logoDx = 0f
    var logoDy = 0f
    var layout = 1
    var split = "h"
    var photos = arrayOf(PhotoSlot(), PhotoSlot())
    var headline = ""
    var place = ""
    var dateOn = true
    var dateMode = "both"
    var date = "" // ISO yyyy-mm-dd ("" = today)
    var dateManual = ""

    fun snapshot(): PosterState {
        val s = PosterState()
        s.hColor = hColor; s.eColor = eColor; s.template = template; s.size = size; s.logo = logo; s.logoMode = logoMode
        s.logoName = logoName; s.tag = tag; s.decor = decor; s.hScale = hScale; s.logoScale = logoScale
        s.logoDx = logoDx; s.logoDy = logoDy; s.layout = layout; s.split = split
        s.photos = arrayOf(photos[0].copy(), photos[1].copy())
        s.headline = headline; s.place = place; s.dateOn = dateOn; s.dateMode = dateMode; s.date = date; s.dateManual = dateManual
        return s
    }

    /** remembered settings — same keys as the web's localStorage "nibras-poster-settings" */
    fun settingsJson(): JSONObject = JSONObject().apply {
        put("template", template); put("size", size); put("hScale", hScale.toDouble()); put("hColor", hColor); put("eColor", eColor)
        put("tag", tag); put("decor", decor); put("dateOn", dateOn); put("dateMode", dateMode); put("layout", layout); put("split", split)
        put("logo", logoMode); put("logoScale", logoScale.toDouble()); put("logoDx", logoDx.toDouble()); put("logoDy", logoDy.toDouble())
    }

    fun applySettings(o: JSONObject?) {
        val s = o ?: JSONObject()
        fun num(k: String, d: Float, a: Float, b: Float): Float {
            val v = s.optDouble(k, Double.NaN); return if (v.isNaN() || v.isInfinite()) d else v.toFloat().coerceIn(a, b)
        }
        fun okColor(c: String) = Regex("^(#[0-9A-Fa-f]{6})?$").matches(c)
        template = s.optString("template", "classic").let { if (it in listOf("classic", "half", "breaking", "banner", "flame")) it else "classic" }
        size = s.optString("size", "square").let { if (it in SIZES) it else "square" }
        hScale = Math.round(num("hScale", 1f, 0.5f, 1.8f) * 100) / 100f
        hColor = s.optString("hColor", "").let { if (okColor(it)) it else "" }
        eColor = s.optString("eColor", "").let { if (okColor(it)) it else "" }
        tag = s.optBoolean("tag", true)
        decor = s.optBoolean("decor", true)
        dateOn = s.optBoolean("dateOn", true)
        dateMode = s.optString("dateMode", "both").let { if (it in listOf("solar", "greg", "both")) it else "both" }
        layout = if (s.optInt("layout", 1) == 2) 2 else 1
        split = if (s.optString("split", "h") == "v") "v" else "h"
        logoScale = Math.round(num("logoScale", 1f, 0.4f, 2.5f) * 100) / 100f
        logoDx = num("logoDx", 0f, -1f, 1f)
        logoDy = num("logoDy", 0f, -1f, 1f)
        logoMode = s.optString("logo", "none").let { if (it in listOf("none", "brand", "custom")) it else "none" }
    }

    companion object {
        val SIZES = mapOf("square" to intArrayOf(1080, 1080), "portrait" to intArrayOf(1080, 1350), "story" to intArrayOf(1080, 1920))
    }
}
