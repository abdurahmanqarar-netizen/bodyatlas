package af.alnibras.app.poster

import android.app.Application
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import af.alnibras.app.R
import af.alnibras.app.common.Dates
import af.alnibras.app.common.Media
import af.alnibras.app.common.Prefs
import af.alnibras.app.common.appFonts
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.File
import java.util.UUID
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** The poster editor's logic — the web page's event handlers, in one place. */
class PosterVM(app: Application) : AndroidViewModel(app) {
    private val ctx = app
    val s = PosterState()
    var ver by mutableIntStateOf(0)
        private set
    var tool by mutableStateOf<String?>("text")
    var toast by mutableStateOf<String?>(null)
    var out by mutableStateOf<Out?>(null)
    var projOpen by mutableStateOf(false)
    var projects by mutableStateOf<List<ProjectStore.Meta>>(emptyList())
    var curId by mutableStateOf<String?>(null)
    var colorPick by mutableStateOf<String?>(null) // which key is being custom-picked
    var logoRect: LogoRect? = null

    class Out(val bmp: Bitmap, val status: String, val note: String)

    val fonts = appFonts(app)
    val renderer = PosterRenderer(fonts)
    private val prefs = Prefs(app)
    val store = ProjectStore(app)
    val brandLogo: Bitmap = BitmapFactory.decodeResource(app.resources, R.drawable.nibras_logo, BitmapFactory.Options().apply { inScaled = false })
    private val logoFile = File(app.filesDir, "poster-logo.png")
    private var curCreated = 0L
    private var curPinned = false
    private var booted = false
    private var suppress = false
    private var saveJob: Job? = null
    private var toastJob: Job? = null

    init {
        s.date = ""
        applySettings(prefs.get(SET_KEY)?.let { try { JSONObject(it) } catch (_: Throwable) { null } })
        val mode = s.logoMode
        applyLogo(mode, if (mode == "custom") logoFile.takeIf { it.exists() }?.absolutePath else null, prefs.get("poster-logo-name") ?: "")
        booted = true
        viewModelScope.launch(Dispatchers.IO) { val l = store.purgeExpired(); withContext(Dispatchers.Main) { projects = l.sortedByDescending { it.updated } } }
    }

    private fun applySettings(o: JSONObject?) { s.applySettings(o) }

    private fun applyLogo(mode: String, path: String?, name: String) {
        when {
            mode == "brand" -> { s.logo = brandLogo; s.logoMode = "brand"; s.logoName = "النبراس" }
            mode == "custom" && path != null -> {
                val b = Media.decodeFile(File(path), 1200)
                if (b != null) { s.logo = b; s.logoMode = "custom"; s.logoName = name } else { s.logo = null; s.logoMode = "none"; s.logoName = "" }
            }
            else -> { s.logo = null; s.logoMode = "none"; s.logoName = "" }
        }
    }

    fun showToast(t: String) {
        toast = t
        toastJob?.cancel()
        toastJob = viewModelScope.launch { delay(3500); toast = null }
    }

    /** schedule(): redraw + remember settings + autosave the project */
    fun changed() {
        ver++
        if (!booted || suppress) return
        prefs.put(SET_KEY, s.settingsJson().toString())
        saveJob?.cancel()
        saveJob = viewModelScope.launch { delay(1000); saveProject() }
    }

    fun openTool(t: String?) { tool = if (tool == t) null else t }

    // ---------- text / design ----------
    fun setHeadline(v: String) { s.headline = v; changed() }
    fun setPlace(v: String) { s.place = v; changed() }
    fun setTemplate(t: String) { s.template = t; changed() }
    fun toggleDecor() { s.decor = !s.decor; changed() }
    fun toggleTag() { s.tag = !s.tag; changed() }
    fun setSize(z: String) { s.size = z; changed() }
    fun setHScale(v: Float) { s.hScale = (v.coerceIn(0.5f, 1.8f) * 100).roundToInt() / 100f; changed() }
    fun setColor(key: String, v: String) { if (key == "hColor") s.hColor = v else s.eColor = v; changed() }

    fun resetSettings() {
        prefs.put(SET_KEY, null, 0)
        suppress = true
        s.applySettings(null)
        applyLogo("none", null, "")
        suppress = false
        changed()
        showToast("تنظیمات بېرته اصلي ته واوښتل")
    }

    // ---------- date ----------
    fun toggleDate() { s.dateOn = !s.dateOn; changed() }
    fun setDateMode(m: String) { s.dateMode = m; changed() }
    fun setDate(y: Int, m: Int, d: Int) { s.date = Dates.iso(y, m, d); changed() }
    fun dateToday() { val t = Dates.todayLocal(); s.date = Dates.iso(t[0], t[1], t[2]); changed() }
    fun setDateManual(v: String) { s.dateManual = v; changed() }
    fun pickedDate(): IntArray = Dates.parseIso(s.date) ?: Dates.todayLocal()
    fun dateLine(): String = renderer.dateLine(s)

    // ---------- photos ----------
    fun setLayout(n: Int) { s.layout = n; changed() }
    fun setSplit(v: String) { s.split = v; changed() }

    fun pickPhoto(i: Int, uri: Uri) {
        viewModelScope.launch {
            val r = withContext(Dispatchers.IO) {
                val b = Media.decode(ctx, uri, 2560) ?: return@withContext null
                val f = File(store.media, "p" + UUID.randomUUID().toString().take(10) + ".jpg")
                try { Media.writeJpg(b, f, 92) } catch (_: Throwable) {}
                Triple(b, Media.displayName(ctx, uri), f.absolutePath)
            }
            if (r == null) { showToast("دا انځور پرانیستل نه شو، بل انځور وټاکئ."); return@launch }
            s.photos[i] = PhotoSlot(r.first, r.second, 1f, 0f, 0f, r.third)
            changed()
        }
    }
    fun setZoom(i: Int, z: Float) { s.photos[i].zoom = z.coerceIn(1f, 3f); changed() }
    fun resetPhoto(i: Int) { val p = s.photos[i]; p.zoom = 1f; p.px = 0f; p.py = 0f; changed() }
    fun clearPhoto(i: Int) { s.photos[i] = PhotoSlot(); changed() }

    private fun dims(): FloatArray { val z = renderer.size(s); return floatArrayOf(z[0].toFloat(), z[1].toFloat()) }
    fun nudge(i: Int, dx: Int, dy: Int, step: Float = 40f) {
        val p = s.photos[i]; if (p.img == null) return
        val d = dims()
        val g = renderer.geom(p, renderer.slotRects(s, d[0], d[1])[i])
        if (g.ex > 0.5f) p.px = (p.px + dx * step / g.ex).coerceIn(-1f, 1f)
        if (g.ey > 0.5f) p.py = (p.py + dy * step / g.ey).coerceIn(-1f, 1f)
        changed()
    }

    // ---------- drag / pinch on the preview ----------
    private var drag: Any? = null // "logo" or Int slot
    private var pinchZ = 1f
    private var pinchAcc = 1f
    fun dragStart(x: Float, y: Float): Boolean {
        val r = logoRect; val m = 12f
        if (s.logo != null && r != null && x >= r.x - m && x <= r.x + r.w + m && y >= r.y - m && y <= r.y + r.h + m) { drag = "logo"; return true }
        val d = dims()
        val rs = renderer.slotRects(s, d[0], d[1])
        for (i in rs.indices.reversed()) {
            val q = rs[i]
            if (s.photos[i].img != null && x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h) { drag = i; return true }
        }
        drag = null
        return false
    }
    fun pinchBegin() { pinchAcc = 1f; pinchZ = if (drag == "logo") s.logoScale else (drag as? Int)?.let { s.photos[it].zoom } ?: 1f }
    fun dragZoom(k: Float) {
        pinchAcc *= k
        val d = drag ?: return
        if (d == "logo") { setLogoScale(pinchZ * pinchAcc); clampLogoPos() }
        else if (d is Int) { val p = s.photos[d]; if (p.img == null) return; p.zoom = (pinchZ * pinchAcc).coerceIn(1f, 3f); ver++ }
    }
    fun dragPan(dx: Float, dy: Float) {
        val d = drag ?: return
        val dm = dims()
        if (d == "logo") { if (s.logo == null) return; moveLogo(dx / dm[0], dy / dm[1]); return }
        if (d is Int) {
            val p = s.photos[d]; if (p.img == null) return
            val g = renderer.geom(p, renderer.slotRects(s, dm[0], dm[1])[d])
            if (g.ex > 0.5f) p.px = (p.px + dx / g.ex).coerceIn(-1f, 1f)
            if (g.ey > 0.5f) p.py = (p.py + dy / g.ey).coerceIn(-1f, 1f)
            ver++
        }
    }
    fun dragEnd() { drag = null; changed() }

    // ---------- logo ----------
    fun setLogoScale(v: Float) { s.logoScale = (v.coerceIn(0.4f, 2.5f) * 100).roundToInt() / 100f; ver++; if (booted) prefs.put(SET_KEY, s.settingsJson().toString()) }
    fun setLogoScaleCommit(v: Float) { setLogoScale(v); changed() }
    private fun clampLogoPos() {
        val r = logoRect ?: return
        val d = dims(); val W = d[0]; val H = d[1]
        s.logoDx = s.logoDx.coerceIn(min(-r.bx / W, (W - r.w - r.bx) / W), max(-r.bx / W, (W - r.w - r.bx) / W))
        s.logoDy = s.logoDy.coerceIn(min(-r.by / H, (H - r.h - r.by) / H), max(-r.by / H, (H - r.h - r.by) / H))
    }
    fun moveLogo(dx: Float, dy: Float) { s.logoDx += dx; s.logoDy += dy; clampLogoPos(); ver++ }
    fun moveLogoStep(dx: Int, dy: Int) { val d = dims(); moveLogo(dx * 0.02f, dy * 0.02f * d[0] / d[1]); changed() }
    fun resetLogoPos() { s.logoDx = 0f; s.logoDy = 0f; changed() }
    fun pickLogo(uri: Uri) {
        viewModelScope.launch {
            val r = withContext(Dispatchers.IO) {
                val b = Media.decode(ctx, uri, 1200) ?: return@withContext null
                try { Media.writePng(b, logoFile) } catch (_: Throwable) {}
                b to Media.displayName(ctx, uri)
            }
            if (r == null) { showToast("دا لوګو پرانیستل نه شو، بل انځور وټاکئ."); return@launch }
            s.logo = r.first; s.logoMode = "custom"; s.logoName = r.second
            prefs.put("poster-logo-name", r.second)
            changed()
        }
    }
    fun brandLogoUse() { s.logo = brandLogo; s.logoMode = "brand"; s.logoName = "النبراس"; changed() }
    fun clearLogo() { s.logo = null; s.logoMode = "none"; s.logoName = ""; changed() }

    // ---------- export ----------
    suspend fun renderFull(): Bitmap = withContext(Dispatchers.Default) {
        val snap = s.snapshot(); val b = renderer.newBitmap(snap); synchronized(renderer) { renderer.render(snap, b) }; b
    }
    fun fileName() = "alnibras-poster-" + System.currentTimeMillis() + ".png"

    fun download(canSave: Boolean) {
        viewModelScope.launch {
            val b = renderFull()
            val name = fileName()
            val uri = if (canSave) withContext(Dispatchers.IO) { try { Media.saveToGallery(ctx, b, name) } catch (_: Throwable) { null } } else null
            if (uri != null) {
                showToast("پوسټر ګالري ته خوندي شو")
                out = Out(b, "پوسټر ګالري ته خوندي شو (Pictures/Al-Nibras)", "د واټساپ او نورو لپاره شریکول کېکاږئ")
            } else {
                out = Out(b, "پوسټر چمتو دی", "خوندي نه شو — شریکول کېکاږئ")
            }
        }
    }
    fun share(b: Bitmap) { try { Media.share(ctx, b, fileName()) } catch (_: Throwable) { showToast("شریکول ونه شول") } }

    // ---------- projects ----------
    private fun hasContent() = s.headline.isNotBlank() || s.place.isNotBlank() || s.photos[0].file != null || s.photos[1].file != null

    private suspend fun saveProject() {
        if (curId == null && !hasContent()) return
        if (curId == null) { curId = "p" + java.lang.Long.toString(System.currentTimeMillis(), 36) + UUID.randomUUID().toString().take(5); curCreated = System.currentTimeMillis() }
        val id = curId!!
        val snap = s.snapshot()
        withContext(Dispatchers.IO) {
            try {
                val files = snap.photos.map { store.adopt(id, it.file) }
                val logoPath = if (snap.logoMode == "custom" && logoFile.exists()) {
                    val t = File(store.dir(id), "logo.png"); store.dir(id).mkdirs(); logoFile.copyTo(t, true); t.absolutePath
                } else null
                val m = JSONObject().apply {
                    put("id", id); put("created", curCreated); put("updated", System.currentTimeMillis()); put("pinned", curPinned)
                    put("headline", snap.headline); put("place", snap.place); put("date", snap.date); put("dateManual", snap.dateManual)
                    put("photos", ProjectStore.photosJson(snap.photos, files))
                    put("logoFile", logoPath ?: JSONObject.NULL); put("logoName", snap.logoName)
                    put("settings", snap.settingsJson())
                }
                store.put(m)
                // thumbnail 128 px wide
                val b = renderer.newBitmap(snap)
                synchronized(renderer) { renderer.render(snap, b) }
                val t = Bitmap.createScaledBitmap(b, 128, (128f * b.height / b.width).roundToInt(), true)
                Media.writeJpg(t, store.thumb(id), 72)
                b.recycle()
            } catch (_: Throwable) {}
        }
        if (projOpen) refreshProjects()
    }
    private fun flushSave() { if (saveJob?.isActive == true) { saveJob?.cancel(); viewModelScope.launch { saveProject() } } }

    fun refreshProjects() {
        viewModelScope.launch {
            val l = withContext(Dispatchers.IO) { store.purgeExpired() }
            if (curId != null && l.none { it.id == curId }) { curId = null; curPinned = false }
            projects = l.sortedByDescending { it.updated }
        }
    }
    fun openProjects() { flushSave(); projOpen = true; refreshProjects() }
    fun closeProjects() { projOpen = false }
    fun setPinned(id: String, on: Boolean) {
        if (id == curId) curPinned = on
        viewModelScope.launch { withContext(Dispatchers.IO) { store.setPinned(id, on) }; refreshProjects() }
        showToast(if (on) "دا پروژه تل لپاره ساتل کېږي" else "دا پروژه به ۲۴ ساعته وروسته ړنګه شي")
    }
    fun deleteProject(id: String) {
        if (id == curId) { saveJob?.cancel(); curId = null; curPinned = false }
        viewModelScope.launch { withContext(Dispatchers.IO) { store.delete(id) }; refreshProjects() }
        showToast("پروژه ړنګه شوه")
    }
    private fun clearContent() {
        s.headline = ""; s.place = ""; s.dateManual = ""; s.date = ""
        s.photos = arrayOf(PhotoSlot(), PhotoSlot())
    }
    fun newProject() {
        flushSave()
        curId = null; curCreated = 0; curPinned = false
        clearContent()
        changed()
        closeProjects()
        tool = "text"
        showToast("نوی پوسټر پیل شو")
    }
    fun openProject(id: String) {
        flushSave()
        viewModelScope.launch {
            val m = withContext(Dispatchers.IO) { store.get(id) }
            if (m == null) { refreshProjects(); return@launch }
            suppress = true
            saveJob?.cancel()
            curId = m.id; curCreated = m.created; curPinned = m.pinned
            clearContent()
            val j = m.json
            s.headline = j.optString("headline"); s.place = j.optString("place")
            s.date = j.optString("date", ""); s.dateManual = j.optString("dateManual", "")
            s.applySettings(j.optJSONObject("settings"))
            val photos = withContext(Dispatchers.IO) {
                val arr = j.optJSONArray("photos")
                (0..1).map { i ->
                    val o = arr?.optJSONObject(i) ?: return@map null
                    val f = o.optString("file"); val b = Media.decodeFile(File(f), 2560) ?: return@map null
                    PhotoSlot(b, o.optString("name"), o.optDouble("zoom", 1.0).toFloat().coerceIn(1f, 3f),
                        o.optDouble("px", 0.0).toFloat().coerceIn(-1f, 1f), o.optDouble("py", 0.0).toFloat().coerceIn(-1f, 1f), f)
                }
            }
            photos.forEachIndexed { i, p -> if (p != null) s.photos[i] = p }
            val lp = if (j.isNull("logoFile")) null else j.optString("logoFile")
            val mode = s.logoMode
            withContext(Dispatchers.IO) {
                if (mode == "custom" && lp != null) try { File(lp).copyTo(logoFile, true) } catch (_: Throwable) {}
            }
            applyLogo(mode, if (mode == "custom") lp else null, j.optString("logoName"))
            if (mode == "custom") prefs.put("poster-logo-name", s.logoName)
            suppress = false
            prefs.put(SET_KEY, s.settingsJson().toString())
            ver++
            closeProjects()
            tool = "text"
            showToast("پروژه پرانیستل شوه")
        }
    }

    fun onPause() { flushSave() }

    companion object { const val SET_KEY = "nibras-poster-settings" }
}
