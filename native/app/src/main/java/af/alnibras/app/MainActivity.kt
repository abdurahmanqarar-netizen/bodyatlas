package af.alnibras.app

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.viewmodel.compose.viewModel
import af.alnibras.app.poster.PosterScreen
import af.alnibras.app.poster.PosterVM
import af.alnibras.app.rates.RatesScreen
import af.alnibras.app.rates.RatesVM
import af.alnibras.app.ui.HomeScreen
import af.alnibras.app.ui.NibrasTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(android.graphics.Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.dark(android.graphics.Color.TRANSPARENT)
        )
        super.onCreate(savedInstanceState)
        setContent { NibrasTheme { App() } }
    }
}

private const val WEB = "https://abdurahmanqarar-netizen.github.io/bodyatlas/nibras/"

@Composable
private fun App() {
    var screen by rememberSaveable { mutableScreen() }
    val ctx = LocalContext.current
    when (screen) {
        "poster" -> { val vm: PosterVM = viewModel(); PosterScreen(vm) { screen = "home" } }
        "rates" -> { val vm: RatesVM = viewModel(); RatesScreen(vm) { screen = "home" } }
        else -> HomeScreen { id ->
            when (id) {
                "poster", "rates" -> screen = id
                else -> {
                    // stage 2: video and reel are still the web tools
                    Toast.makeText(ctx, "دا برخه په راتلونکې نسخه کې راځي — اوس د ویب نسخه پرانیستل کېږي", Toast.LENGTH_SHORT).show()
                    try { ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(WEB + id + "/"))) } catch (_: Throwable) {}
                }
            }
        }
    }
    if (screen != "home") BackHandler(enabled = false) {}
}

private fun mutableScreen() = androidx.compose.runtime.mutableStateOf("home")
