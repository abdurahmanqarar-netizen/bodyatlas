package af.alnibras.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.sp
import af.alnibras.app.R
import kotlin.math.max

object NC {
    val navy = Color(0xFF003040)
    val deep = Color(0xFF004050)
    val teal = Color(0xFF208090)
    val cyan = Color(0xFF20B0C0)
    val flame = Color(0xFFF57220)
    val ink = Color(0xFF002630)
    val burnt = Color(0xFFC4520C)
    val row = Color(0xFF174D5B)
    val hair = Color.White.copy(alpha = .15f)
    val glass = Color(0x99004050) // rgba(0,64,80,.6)
}

val Bahij = FontFamily(
    Font(R.font.bahij_janna_regular, FontWeight.Normal),
    Font(R.font.bahij_janna_bold, FontWeight.Bold)
)

@Composable
fun NibrasTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = darkColorScheme(primary = NC.flame, secondary = NC.cyan, background = NC.navy, surface = NC.deep)) {
        CompositionLocalProvider(
            LocalLayoutDirection provides LayoutDirection.Rtl,
            LocalTextStyle provides TextStyle(fontFamily = Bahij, color = Color.White, fontSize = 16.sp)
        ) { content() }
    }
}

/** editor background (.x-app): radial-gradient(55vmax at 100% 0%, orange .30 → 0 at 70%), (60vmax at 0% 100%, cyan .28 → 0 at 70%) over navy */
fun Modifier.editorBackground(): Modifier = this.drawBehind {
    drawRect(NC.navy)
    val vmax = max(size.width, size.height)
    drawRect(Brush.radialGradient(listOf(Color(0x4DF57220), Color(0x00F57220)), center = Offset(size.width, 0f), radius = vmax * .55f * .7f))
    drawRect(Brush.radialGradient(listOf(Color(0x4720B0C0), Color(0x0020B0C0)), center = Offset(0f, size.height), radius = vmax * .60f * .7f))
}

/** blurred glow: radial profile of the web blob (radial-gradient circle + filter: blur(70px)), computed once */
private fun glow(c: Color, rmax: Float, a: FloatArray) = Pair(rmax, a.mapIndexed { i, v -> (i / (a.size - 1f)) to c.copy(alpha = v) }.toTypedArray())
private val G1 = glow(NC.flame, 293f, floatArrayOf(.268f, .2518f, .207f, .1494f, .092f, .0479f, .0213f, .0076f, 0f))
private val G2 = glow(NC.cyan, 311f, floatArrayOf(.2685f, .2529f, .2093f, .151f, .0935f, .0488f, .0209f, .0072f, 0f))
private val G3 = glow(NC.cyan, 257f, floatArrayOf(.1272f, .1191f, .0979f, .0703f, .0439f, .0237f, .011f, .0043f, 0f))
private val G4 = glow(NC.flame, 230f, floatArrayOf(.081f, .0763f, .0632f, .0459f, .0293f, .0167f, .0081f, .0034f, 0f))

/** home page background (nibras/index.html): navy gradient + the four blurred glow blobs */
fun Modifier.homeBackground(): Modifier = this
    .background(Brush.verticalGradient(listOf(NC.navy, NC.deep)))
    .drawBehind {
        val d = density
        fun blob(cx: Float, cy: Float, g: Pair<Float, Array<Pair<Float, Color>>>) {
            val r = g.first * d
            drawCircle(Brush.radialGradient(*g.second, center = Offset(cx, cy), radius = r), radius = r, center = Offset(cx, cy))
        }
        val w = size.width; val h = size.height
        blob(w - 60 * d, 80 * d, G1)
        blob(60 * d, h - 70 * d, G2)
        blob(w * .55f + 130 * d, h * .42f + 130 * d, G3)
        blob(w * .08f + 100 * d, h * .70f + 100 * d, G4)
    }

@Composable
fun Rtl(content: @Composable () -> Unit) = CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) { content() }

@Composable
fun Ltr(content: @Composable () -> Unit) = CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) { content() }

@Composable
fun Fill(content: @Composable () -> Unit) = Box { content() }
