package af.alnibras.app.rates

import android.app.Application
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.widget.Toast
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
import kotlinx.coroutines.async
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.File

class RatesVM(app: Application) : AndroidViewModel(app) {
    private val ctx = app
    val S = RatesState()
    val L = RatesLogic(S)
    var ver by mutableIntStateOf(0)
        private set
    /** bumps when the panel lists must be rebuilt (values changed from outside the inputs) */
    var listVer by mutableIntStateOf(0)
        private set
    var status by mutableStateOf("")
    var statusErr by mutableStateOf(false)
    var refreshing by mutableStateOf(false)
    var hits: List<Hit> = emptyList()

    val renderer = RatesRenderer(appFonts(app))
    private val prefs = Prefs(app)
    val defaultLogo: Bitmap = BitmapFactory.decodeResource(app.resources, R.drawable.nibras_logo, BitmapFactory.Options().apply { inScaled = false })
    private val logoFile = File(app.filesDir, "rates-logo.png")
    private val bgFile = File(app.filesDir, "rates-bg.jpg")
    var customLogo: Bitmap? = Media.decodeFile(logoFile, 600)
    var bgImg: Bitmap? = Media.decodeFile(bgFile, 1600)

    init {
        try { prefs.get(KEY)?.let { S.load(JSONObject(it)) } } catch (_: Throwable) {}
        if (S.sarai == null) {
            // offline first run: the rates.json bundled with the app
            try { val r = RatesNet.parseSarai(app.assets.open("rates.json").bufferedReader().readText()); S.sarai = r.first; S.saraiAt = r.second } catch (_: Throwable) {}
        }
        refresh()
    }

    fun save() = prefs.put(KEY, S.toJson().toString())
    /** commit(): save, redraw, and (rebuild) refresh the lists */
    fun commit(rebuild: Boolean = false) { save(); ver++; if (rebuild) listVer++ }

    fun refresh() {
        if (refreshing) return
        refreshing = true
        status = "د نرخونو او هوا د راوړلو په حال کې…"; statusErr = false
        viewModelScope.launch {
            val r = withContext(Dispatchers.IO) {
                val a = async {
                    val sar = try { val p = RatesNet.parseSarai(RatesNet.getJSON(RatesNet.RATES_URL)); p } catch (_: Throwable) { null }
                    val calc = try { RatesNet.fetchCalc() } catch (_: Throwable) { null }
                    sar to calc
                }
                val w = async { try { RatesNet.fetchWx() } catch (_: Throwable) { null } }
                a.await() to w.await()
            }
            val (sar, calc) = r.first
            if (sar != null) { S.sarai = sar.first; S.saraiAt = sar.second }
            if (calc != null) { S.rates = calc; S.ratesAt = System.currentTimeMillis() }
            if (r.second != null) { S.wx = r.second; S.wxAt = System.currentTimeMillis() }
            val okR = sar != null || calc != null; val okW = r.second != null
            refreshing = false
            commit(true)
            val t = Dates.kabulHM(System.currentTimeMillis())
            if (okR && okW) { status = "نرخونه او هوا تازه شول · " + L.dg(t); statusErr = false }
            else if (!okR && !okW) { status = "انټرنېټ نشته — نرخونه لاسي ولیکئ"; statusErr = true }
            else { status = (if (okR) "د هوا معلومات رانغلل" else "نرخونه رانغلل") + " — لاسي یې ولیکئ"; statusErr = true }
        }
    }

    fun logo(): Bitmap = customLogo ?: defaultLogo

    fun pickLogo(uri: Uri) = viewModelScope.launch {
        val b = withContext(Dispatchers.IO) { Media.decode(ctx, uri, 600)?.also { try { Media.writePng(it, logoFile) } catch (_: Throwable) {} } } ?: return@launch
        customLogo = b; S.logoOn = true; commit()
    }
    fun resetLogo() { customLogo = null; logoFile.delete(); ver++ }
    fun pickBg(uri: Uri) = viewModelScope.launch {
        val b = withContext(Dispatchers.IO) { Media.decode(ctx, uri, 1600)?.also { try { Media.writeJpg(it, bgFile, 85) } catch (_: Throwable) {} } } ?: return@launch
        bgImg = b; ver++
    }
    fun resetBg() { bgImg = null; bgFile.delete(); ver++ }

    /** drawn on the main thread: the state object is only ever touched there */
    fun renderFull(): Bitmap {
        val z = RatesRenderer.size(S); val b = Bitmap.createBitmap(z[0], z[1], Bitmap.Config.ARGB_8888)
        renderer.render(S, b, if (S.logoOn) logo() else null, bgImg)
        return b
    }
    fun fileName(): String { val d = Dates.todayLocal(); return "al-nibras-" + d[0] + "-" + d[1] + "-" + d[2] + ".png" }
    fun download(canSave: Boolean) = viewModelScope.launch {
        val b = renderFull()
        val uri = if (canSave) withContext(Dispatchers.IO) { try { Media.saveToGallery(ctx, b, fileName()) } catch (_: Throwable) { null } } else null
        Toast.makeText(ctx, if (uri != null) "پوسټر ګالري ته خوندي شو (Pictures/Al-Nibras)" else "پوسټر خوندي نه شو", Toast.LENGTH_SHORT).show()
    }
    fun share() = viewModelScope.launch {
        val b = renderFull()
        try { Media.share(ctx, b, fileName()) } catch (_: Throwable) {}
    }

    companion object { const val KEY = "nibras-poster-v1" }
}
