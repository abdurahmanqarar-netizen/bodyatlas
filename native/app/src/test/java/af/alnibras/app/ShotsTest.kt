package af.alnibras.app

import android.app.Application
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Typeface
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onRoot
import androidx.test.core.app.ApplicationProvider
import af.alnibras.app.common.Fonts
import af.alnibras.app.common.setAppFonts
import af.alnibras.app.poster.PhotoSlot
import af.alnibras.app.poster.PosterRenderer
import af.alnibras.app.poster.PosterScreen
import af.alnibras.app.poster.PosterState
import af.alnibras.app.poster.PosterVM
import af.alnibras.app.rates.RatesNet
import af.alnibras.app.rates.RatesRenderer
import af.alnibras.app.rates.RatesScreen
import af.alnibras.app.rates.RatesState
import af.alnibras.app.rates.RatesVM
import af.alnibras.app.rates.Wx
import af.alnibras.app.ui.HomeScreen
import af.alnibras.app.ui.NibrasTheme
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File
import java.io.FileOutputStream

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w411dp-h891dp-xxhdpi")
class ShotsTest {
    @get:Rule val compose = createComposeRule()
    private val out = File("build/shots").apply { mkdirs() }
    private val fonts = Fonts(Typeface.createFromFile("src/main/res/font/bahij_janna_regular.ttf"), Typeface.createFromFile("src/main/res/font/bahij_janna_bold.ttf"))
    private val photo: Bitmap by lazy { BitmapFactory.decodeFile("src/test/resources/photo.jpg").copy(Bitmap.Config.ARGB_8888, false) }
    private val logo: Bitmap by lazy { BitmapFactory.decodeFile("src/main/res/drawable-nodpi/nibras_logo.png", BitmapFactory.Options().apply { inScaled = false }) }
    private fun save(b: Bitmap, name: String) = FileOutputStream(File(out, "native-$name.png")).use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
    private val H = "د *کابل* ښار کې نن ورځ د ژمي لومړۍ واوره ووریده"

    @Test fun posters() {
        val r = PosterRenderer(fonts)
        fun base() = PosterState().apply { headline = H; place = "کابل"; date = "2026-12-27"; logo = this@ShotsTest.logo; logoMode = "brand" }
        fun go(s: PosterState, name: String) { val b = r.newBitmap(s); r.render(s, b); save(b, name) }
        for (t in listOf("classic", "half", "breaking", "banner", "flame")) go(base().apply { template = t; photos[0] = PhotoSlot(photo, "photo.jpg") }, "poster-$t")
        go(base().apply { size = "portrait" }, "poster-classic-portrait-nophoto")
        go(base().apply { size = "story"; layout = 2; split = "v"; photos[0] = PhotoSlot(photo); photos[1] = PhotoSlot(photo) }, "poster-classic-story-two")
        go(base().apply { template = "banner"; layout = 2; split = "v"; photos[0] = PhotoSlot(photo); photos[1] = PhotoSlot(photo) }, "poster-banner-two")
    }

    @Test fun rates() {
        val rr = RatesRenderer(fonts)
        val sar = RatesNet.parseSarai(File("src/main/assets/rates.json").readText())
        fun st() = RatesState().apply { sarai = sar.first; saraiAt = sar.second }
        fun go(s: RatesState, name: String, l: Bitmap? = logo) { val z = RatesRenderer.size(s); val b = Bitmap.createBitmap(z[0], z[1], Bitmap.Config.ARGB_8888); rr.render(s, b, l, null); save(b, name) }
        go(st(), "rates-both-sq")
        go(st().apply { type = "fx"; size = "post" }, "rates-fx-post")
        go(st().apply { type = "wx"; size = "story" }, "rates-wx-story")
        go(st().apply { type = "date" }, "rates-date-sq")
        val ks = listOf("clear", "part", "cloud", "fog", "rain", "mix", "snow", "storm")
        go(st().apply { type = "wx"; wx = (0 until 12).map { i -> listOf(Wx(ks[i % 8], 10.0 + i, -2.0 + i, if (i % 3 == 0) 60.0 else null), Wx("clear", 5.0, 0.0, null)) } }, "rates-wx-sample")
        go(st().apply { wx = (0 until 12).map { i -> listOf(Wx(ks[i % 8], 10.0 + i, -2.0 + i, if (i % 3 == 0) 60.0 else null), Wx("clear", 5.0, 0.0, null)) } }, "rates-both-sample")
    }

    private fun settle() { repeat(12) { Thread.sleep(250); compose.waitForIdle() } }

    @Test fun screens() {
        setAppFonts(fonts)
        val app = ApplicationProvider.getApplicationContext<Application>()
        compose.setContent { NibrasTheme { HomeScreen {} } }
        settle(); compose.onRoot().captureRoboImage(File(out, "native-ui-home.png").path)
    }

    @Test fun posterScreen() {
        setAppFonts(fonts)
        val app = ApplicationProvider.getApplicationContext<Application>()
        val vm = PosterVM(app)
        compose.setContent { NibrasTheme { PosterScreen(vm) {} } }
        settle(); compose.onRoot().captureRoboImage(File(out, "native-ui-poster-text.png").path)
        vm.tool = "design"; settle(); compose.onRoot().captureRoboImage(File(out, "native-ui-poster-design.png").path)
        vm.tool = "type"; settle(); compose.onRoot().captureRoboImage(File(out, "native-ui-poster-type.png").path)
        vm.tool = "photo"; settle(); compose.onRoot().captureRoboImage(File(out, "native-ui-poster-photo.png").path)
        vm.tool = "date"; settle(); compose.onRoot().captureRoboImage(File(out, "native-ui-poster-date.png").path)
    }

    @Test fun ratesScreen() {
        setAppFonts(fonts)
        val app = ApplicationProvider.getApplicationContext<Application>()
        val vm = RatesVM(app)
        compose.setContent { NibrasTheme { RatesScreen(vm) {} } }
        settle(); compose.onRoot().captureRoboImage(File(out, "native-ui-rates.png").path)
    }
}
