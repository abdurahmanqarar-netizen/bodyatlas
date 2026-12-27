package af.alnibras.app.rates

import af.alnibras.app.common.Dates
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

class Cur(val c: String, val n: String, val f: String, val m: Double, val d: Int? = null, val u: String? = null)

val CUR = listOf(
    Cur("USD", "امریکایي ډالر", "🇺🇸", 1.0),
    Cur("EUR", "یورو", "🇪🇺", 1.0),
    Cur("GBP", "برتانوي پونډ", "🇬🇧", 1.0),
    Cur("AED", "اماراتي درهم", "🇦🇪", 1.0),
    Cur("SAR", "سعودي ریال", "🇸🇦", 1.0),
    Cur("PKR", "پاکستاني کلدار", "🇵🇰", 1000.0, 1000, "1000 کلدار"),
    Cur("INR", "هندي کلدار", "🇮🇳", 1000.0, 1000, "1000 کلدار"),
    Cur("IRR", "ایراني تومان", "🇮🇷", 10000.0, 1000, "1000 تومان"),
    Cur("CNY", "چینایي یوان", "🇨🇳", 1.0),
    Cur("TRY", "ترکي لیره", "🇹🇷", 1.0)
)

class City(val name: String, val lat: Double, val lon: Double)
val CITY = listOf(
    City("کابل", 34.53, 69.17), City("کندهار", 31.61, 65.71), City("هرات", 34.35, 62.2), City("مزارشریف", 36.71, 67.11),
    City("جلال‌آباد", 34.43, 70.45), City("کندز", 36.73, 68.86), City("غزني", 33.55, 68.42), City("خوست", 33.34, 69.92),
    City("بامیان", 34.82, 67.83), City("فراه", 32.37, 62.12), City("بدخشان", 37.12, 70.58), City("هلمند", 31.59, 64.37)
)
val COND = linkedMapOf(
    "clear" to ("☀️" to "صاف"), "part" to ("⛅" to "نیمه وریځ"), "cloud" to ("☁️" to "وریځ"), "fog" to ("🌫️" to "لړه"),
    "rain" to ("🌧️" to "باران"), "mix" to ("🌧️" to "باران او واوره"), "snow" to ("🌨️" to "واوره"), "storm" to ("⛈️" to "تندر")
)
val TITLES = mapOf("fx" to "د اسعارو نرخونه", "wx" to "د هوا وضعیت", "both" to "د اسعارو نرخ او د هوا حال")
const val OLD_SRC = "سرچینه: د نړیوال بازار نرخ"
const val WX_SRC = "سرچینه: ECMWF، DWD او NOAA اټکل"

class BS(var buy: Double?, var sell: Double?)
class Wx(var k: String?, var max: Double?, var min: Double?, var p: Double?)

/** the web's `S` object, saved under the same keys */
class RatesState {
    var type = "both"; var size = "sq"; val titles = HashMap(TITLES); var digits = "east"; var solar = true; var greg = true
    var logoOn = true; var spread = 0.5; var source = ""; var srcAuto = true; var day = 0
    var rates: HashMap<String, Double>? = null; var ratesAt = 0L
    var sarai: HashMap<String, BS>? = null; var saraiAt = 0L
    val ov = HashMap<String, BS>(); val fxOn = HashMap<String, Boolean>()
    var wx: List<List<Wx>>? = null; var wxAt = 0L
    val wov = HashMap<String, Wx>(); val cityOn = HashMap<Int, Boolean>()
    var dDate = ""; var dWd = ""; var dSub = "د النبراس خبري اداره"; var hAdj = -1; var dSize = "sq"

    init {
        CUR.forEach { fxOn[it.c] = it.c !in listOf("INR", "TRY") }
        CITY.forEachIndexed { i, _ -> cityOn[i] = i < 8 }
    }

    private fun d(o: JSONObject, k: String): Double? = if (!o.has(k) || o.isNull(k)) null else o.optDouble(k).takeIf { !it.isNaN() }

    fun toJson(): JSONObject = JSONObject().apply {
        put("type", type); put("size", size); put("titles", JSONObject(titles as Map<*, *>)); put("digits", digits); put("solar", solar); put("greg", greg)
        put("logoOn", logoOn); put("spread", spread); put("source", source); put("srcAuto", srcAuto); put("day", day)
        put("rates", rates?.let { JSONObject(it as Map<*, *>) } ?: JSONObject.NULL); put("ratesAt", ratesAt)
        put("sarai", sarai?.let { m -> JSONObject().apply { m.forEach { (k, v) -> put(k, JSONObject().put("buy", v.buy ?: JSONObject.NULL).put("sell", v.sell ?: JSONObject.NULL)) } } } ?: JSONObject.NULL)
        put("saraiAt", saraiAt)
        put("ov", JSONObject().apply { ov.forEach { (k, v) -> put(k, JSONObject().apply { v.buy?.let { put("buy", it) }; v.sell?.let { put("sell", it) } }) } })
        put("fxOn", JSONObject(fxOn as Map<*, *>))
        put("wx", wx?.let { l -> JSONArray().apply { l.forEach { days -> put(JSONArray().apply { days.forEach { w -> put(wxJ(w)) } }) } } } ?: JSONObject.NULL)
        put("wxAt", wxAt)
        put("wov", JSONObject().apply { wov.forEach { (k, v) -> put(k, wxJ(v)) } })
        put("cityOn", JSONObject().apply { cityOn.forEach { (k, v) -> put(k.toString(), v) } })
        put("dDate", dDate); put("dWd", dWd); put("dSub", dSub); put("hAdj", hAdj); put("dSize", dSize)
    }
    private fun wxJ(w: Wx) = JSONObject().apply { put("k", w.k ?: JSONObject.NULL); w.max?.let { put("max", it) }; w.min?.let { put("min", it) }; w.p?.let { put("p", it) } }
    private fun wxR(o: JSONObject) = Wx(if (o.isNull("k")) null else o.optString("k").ifEmpty { null }, d(o, "max"), d(o, "min"), d(o, "p"))

    fun load(o: JSONObject) {
        type = o.optString("type", type); size = o.optString("size", size); digits = o.optString("digits", digits)
        o.optJSONObject("titles")?.let { t -> t.keys().forEach { titles[it] = t.optString(it) } }
        solar = o.optBoolean("solar", solar); greg = o.optBoolean("greg", greg); logoOn = o.optBoolean("logoOn", logoOn)
        spread = o.optDouble("spread", spread); source = o.optString("source", source)
        srcAuto = if (o.has("srcAuto")) o.optBoolean("srcAuto") else (source.isEmpty() || source == OLD_SRC)
        day = o.optInt("day", day)
        o.optJSONObject("rates")?.let { r -> rates = HashMap<String, Double>().apply { r.keys().forEach { k -> put(k, r.optDouble(k)) } } }
        ratesAt = o.optLong("ratesAt", 0)
        o.optJSONObject("sarai")?.let { r -> sarai = HashMap<String, BS>().apply { r.keys().forEach { k -> val x = r.getJSONObject(k); put(k, BS(d(x, "buy"), d(x, "sell"))) } } }
        saraiAt = o.optLong("saraiAt", 0)
        o.optJSONObject("ov")?.let { r -> r.keys().forEach { k -> val x = r.getJSONObject(k); ov[k] = BS(d(x, "buy"), d(x, "sell")) } }
        o.optJSONObject("fxOn")?.let { r -> r.keys().forEach { k -> fxOn[k] = r.optBoolean(k) } }
        o.optJSONArray("wx")?.let { a -> wx = (0 until a.length()).map { i -> val days = a.getJSONArray(i); (0 until days.length()).map { j -> wxR(days.getJSONObject(j)) } } }
        wxAt = o.optLong("wxAt", 0)
        o.optJSONObject("wov")?.let { r -> r.keys().forEach { k -> wov[k] = wxR(r.getJSONObject(k)) } }
        o.optJSONObject("cityOn")?.let { r -> r.keys().forEach { k -> k.toIntOrNull()?.let { cityOn[it] = r.optBoolean(k) } } }
        dDate = o.optString("dDate", dDate); dWd = o.optString("dWd", dWd); dSub = o.optString("dSub", dSub)
        hAdj = o.optInt("hAdj", hAdj); dSize = o.optString("dSize", dSize)
    }
}

/** digits & numbers, values, source text — same as app.js */
class RatesLogic(val S: RatesState) {
    fun dg(s: Any): String {
        val t = s.toString()
        if (S.digits != "east") return t
        return t.map { if (it in '0'..'9') Dates.EAST[it - '0'] else if (it == '.') '٫' else if (it == ',') '٬' else it }.joinToString("")
    }
    fun f2(n: Double?): String = if (n == null) "—" else String.format(java.util.Locale.US, "%,.2f", n)
    fun fxVal(c: String): BS {
        val o = S.ov[c] ?: BS(null, null)
        val sr = S.sarai?.get(c)?.takeIf { it.buy != null }
        val base = sr?.buy ?: S.rates?.get(c)
        val buy = o.buy ?: base
        val sell = o.sell ?: (sr?.sell ?: (buy?.let { it * (1 + S.spread / 100) }))
        return BS(buy, sell)
    }
    fun wxVal(i: Int): Wx {
        val d = S.wx?.getOrNull(i)?.getOrNull(S.day) ?: Wx(null, null, null, null)
        val o = S.wov[i.toString() + "_" + S.day] ?: Wx(null, null, null, null)
        return Wx(o.k ?: d.k, o.max ?: d.max, o.min ?: d.min, o.p ?: d.p)
    }
    fun autoSource(): String {
        if (S.sarai == null || S.saraiAt == 0L) return OLD_SRC
        return "سرچینه: سرای شهزاده کابل (sarafi.af) · " + dg(Dates.kabulHM(S.saraiAt))
    }
    fun fxSource() = if (S.srcAuto) autoSource() else S.source
    fun ratesStale() = S.sarai != null && S.saraiAt != 0L && System.currentTimeMillis() - S.saraiAt > 864e5
    fun pct(p: Double): String { val r = p.roundToInt(); return if (S.digits == "east") dg(r) + "٪" else "$r%" }
}

fun toNum(s0: String): Double? {
    var s = s0.trim()
    s = s.map { c ->
        when (c) { in '۰'..'۹' -> ('0' + (c - '۰')); in '٠'..'٩' -> ('0' + (c - '٠')); '٫' -> '.'; else -> c }
    }.joinToString("").replace(Regex("[,٬\\s]"), "")
    if (s == "" || s == "-") return null
    val m = Regex("^[-+]?(\\d+\\.?\\d*|\\.\\d+)([eE][-+]?\\d+)?").find(s) ?: return null
    return m.value.toDoubleOrNull()?.takeIf { it.isFinite() }
}

/** network: sarai (rates.json), open.er-api fallbacks, Open-Meteo ensemble */
object RatesNet {
    const val RATES_URL = "https://abdurahmanqarar-netizen.github.io/bodyatlas/nibras/data/rates.json"
    fun getJSON(url: String): String {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 12000; c.readTimeout = 20000; c.useCaches = false
        c.setRequestProperty("Cache-Control", "no-store")
        try {
            if (c.responseCode !in 200..299) throw RuntimeException("HTTP " + c.responseCode)
            return c.inputStream.bufferedReader().readText()
        } finally { c.disconnect() }
    }

    private fun perOf(per: Any?, x: Cur): Double {
        val n = when (per) { is Number -> per.toDouble(); null -> Double.NaN; else -> per.toString().replace(Regex("[^0-9.]"), "").toDoubleOrNull() ?: Double.NaN }
        return if (n > 0) n else (x.d ?: 1).toDouble()
    }
    /** parses rates.json → sarai map + time; throws when nothing usable */
    fun parseSarai(text: String): Pair<HashMap<String, BS>, Long> {
        val j = JSONObject(text)
        val s = j.optJSONObject("sarai") ?: JSONObject()
        val out = HashMap<String, BS>()
        CUR.forEach { x ->
            val r = s.optJSONObject(x.c) ?: return@forEach
            val b = toNum(if (r.isNull("buy")) "" else r.opt("buy").toString())
            val se = toNum(if (r.isNull("sell")) "" else r.opt("sell").toString())
            if (b == null || b <= 0) return@forEach
            val k = (x.d ?: 1) / perOf(if (r.has("per")) r.opt("per") else null, x)
            out[x.c] = BS(b * k, if (se != null && se > 0) se * k else null)
        }
        if (out.isEmpty()) throw RuntimeException("no sarai rates")
        return out to (parseUpdated(j.optString("updated")) ?: System.currentTimeMillis())
    }
    /** "Sun 2026-12-27 7:23 AM (UTC+04:30)" */
    fun parseUpdated(s: String): Long? {
        val m = Regex("""(\d{4})-(\d{2})-(\d{2})\D+(\d{1,2}):(\d{2})\s*(AM|PM)?.*?UTC([+-])(\d{2}):?(\d{2})""").find(s)
        if (m != null) {
            val g = m.groupValues
            var h = g[4].toInt() % 12; if (g[6] == "PM") h += 12; if (g[6].isEmpty()) h = g[4].toInt()
            val c = java.util.Calendar.getInstance(java.util.TimeZone.getTimeZone("UTC"))
            c.clear(); c.set(g[1].toInt(), g[2].toInt() - 1, g[3].toInt(), h, g[5].toInt(), 0)
            val off = (g[8].toInt() * 60 + g[9].toInt()) * 60000L * (if (g[7] == "-") -1 else 1)
            return c.timeInMillis - off
        }
        return try { java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ssX", java.util.Locale.US).parse(s)?.time } catch (_: Throwable) { null }
    }

    private fun fromRates(get: (String) -> Double?): HashMap<String, Double> {
        val afn = get("AFN") ?: throw RuntimeException("no AFN")
        val out = HashMap<String, Double>()
        CUR.forEach { x -> val v = get(x.c); if (v != null && v != 0.0) out[x.c] = afn / v * x.m }
        return out
    }
    fun fetchCalc(): HashMap<String, Double> {
        return try {
            val j = JSONObject(getJSON("https://open.er-api.com/v6/latest/USD"))
            val r = j.optJSONObject("rates"); fromRates { c -> r?.optDouble(c)?.takeIf { !it.isNaN() } }
        } catch (e: Throwable) {
            fun fb(u: String): HashMap<String, Double> { val j = JSONObject(getJSON(u)); val r = j.optJSONObject("usd"); return fromRates { c -> r?.optDouble(c.lowercase())?.takeIf { !it.isNaN() } } }
            try { fb("https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json") }
            catch (_: Throwable) { fb("https://latest.currency-api.pages.dev/v1/currencies/usd.json") }
        }
    }

    // ---------- weather: multi-model ensemble, median temps/precip/snow, mean chance, rule-based icon ----------
    val MODELS = listOf("ecmwf_ifs025", "icon_seamless", "gfs_seamless")
    private fun vals(a: List<Double?>) = a.filterNotNull().filter { it.isFinite() }
    private fun median(a0: List<Double?>): Double? {
        val a = vals(a0).sorted(); val n = a.size
        return if (n == 0) null else if (n % 2 == 1) a[(n - 1) / 2] else (a[n / 2 - 1] + a[n / 2]) / 2
    }
    private fun mean(a0: List<Double?>): Double? { val a = vals(a0); return if (a.isEmpty()) null else a.sum() / a.size }
    private fun arr(o: JSONObject?, k: String): JSONArray? = o?.optJSONArray(k)
    private fun at(a: JSONArray?, i: Int): Double? = if (a == null || i >= a.length() || a.isNull(i)) null else a.optDouble(i).takeIf { !it.isNaN() }
    private fun series(d: JSONObject, v: String, k: Int): List<Double?> {
        var out = MODELS.map { m -> at(arr(d, v + "_" + m), k) }
        if (vals(out).isEmpty() && d.has(v)) out = listOf(at(arr(d, v), k))
        return out
    }
    private fun wmo(code: Double): String {
        val c = code.toInt()
        if (c <= 1) return "clear"; if (c == 2) return "part"; if (c == 3) return "cloud"
        if (c == 45 || c == 48) return "fog"; if (c >= 95) return "storm"
        if ((c in 71..77) || c == 85 || c == 86) return "snow"
        return "rain"
    }
    private fun cover(c: Double?): String {
        if (c == null) return "cloud"
        if (c <= 1) return "clear"; if (c == 2.0) return "part"; if (c == 45.0 || c == 48.0) return "fog"
        return "cloud"
    }
    // hours of the day that matter: today = from now to 21:00, tomorrow = 06:00-21:00 (Kabul)
    private fun winSeries(h: JSONObject?, v: String, k: Int, agg: String): List<Double?> {
        if (h == null || !h.has("time")) return listOf(null)
        val from = if (k == 0) max(6, Dates.kabulHour()) else 6; val to = 21
        return MODELS.mapIndexed { mi, m ->
            val a = arr(h, v + "_" + m) ?: (if (mi == 0) arr(h, v) else null) ?: return@mapIndexed null
            var acc: Double? = null
            var i = k * 24 + from
            while (i <= k * 24 + to && i < a.length()) {
                val x = at(a, i)
                if (x != null) acc = if (acc == null) x else if (agg == "max") max(acc, x) else acc + x
                i++
            }
            acc
        }
    }
    fun decide(d: JSONObject, k: Int, h: JSONObject?): Wx {
        val mx = median(series(d, "temperature_2m_max", k)); val mn = median(series(d, "temperature_2m_min", k))
        val prs = winSeries(h, "precipitation", k, "sum"); val sns = winSeries(h, "snowfall", k, "sum")
        var pr = median(prs); var sn = median(sns)
        val pps = vals(winSeries(h, "precipitation_probability", k, "max"))
        var pp = if (pps.isNotEmpty()) median(pps) else mean(series(d, "precipitation_probability_max", k))
        if (pr == null) pr = median(series(d, "precipitation_sum", k))
        if (sn == null) sn = median(series(d, "snowfall_sum", k))
        val wetModels = vals(prs).count { it >= 1 }
        val codes = vals(series(d, "weather_code", k)).sorted()
        val mid = if (codes.isNotEmpty()) codes[(codes.size - 1) / 2] else null
        val wet = pr != null && pr >= 1 && wetModels >= 2 && (pp == null || pp >= 50)
        val kk: String? = if (pr == null && pp == null) (mid?.let { wmo(it) })
        else if (!wet) cover(if (mid != null && mid >= 51) 3.0 else mid)
        else if (codes.count { it >= 95 } >= 2) "storm"
        else if (sn != null && sn >= 0.5 && mx != null && mx <= 6) "snow"
        else if (sn != null && sn > 0.2 && mx != null && mx <= 9) "mix"
        else "rain"
        if (!wet && pp != null) pp = min(pp, 30.0)
        return Wx(kk, mx, mn, pp?.let { it.roundToInt().toDouble() })
    }
    fun fetchWx(): List<List<Wx>> {
        val url = "https://api.open-meteo.com/v1/forecast?latitude=" + CITY.joinToString(",") { it.lat.toString() } +
            "&longitude=" + CITY.joinToString(",") { it.lon.toString() } +
            "&models=" + MODELS.joinToString(",") +
            "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,snowfall_sum,rain_sum" +
            "&hourly=precipitation,precipitation_probability,snowfall" +
            "&timezone=Asia%2FKabul&forecast_days=2"
        val t = getJSON(url).trim()
        val list = if (t.startsWith("[")) JSONArray(t).let { a -> (0 until a.length()).map { a.getJSONObject(it) } } else listOf(JSONObject(t))
        return list.map { loc ->
            val d = loc.optJSONObject("daily") ?: JSONObject()
            val h = loc.optJSONObject("hourly")
            listOf(0, 1).map { k -> decide(d, k, h) }
        }
    }
}
