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

/** editor background: orange glow top-right, cyan glow bottom-left over navy (poster .x-app) */
fun Modifier.editorBackground(): Modifier = this.drawBehind {
    drawRect(NC.navy)
    val vmax = max(size.width, size.height)
    drawRect(Brush.radialGradient(listOf(Color(0x4DF57220), Color(0x00F57220)), center = Offset(size.width, 0f), radius = vmax * .55f * .7f / .7f))
    drawRect(Brush.radialGradient(listOf(Color(0x4720B0C0), Color(0x0020B0C0)), center = Offset(0f, size.height), radius = vmax * .60f))
}

/** home page background: navy gradient + blurred glow blobs */
fun Modifier.homeBackground(): Modifier = this
    .background(Brush.verticalGradient(listOf(NC.navy, NC.deep)))
    .drawBehind {
        val d = density
        fun blob(cx: Float, cy: Float, r: Float, c: Color, a: Float) {
            // radial blob + 70px blur ≈ a wider soft radial gradient
            drawCircle(Brush.radialGradient(listOf(c.copy(alpha = a), c.copy(alpha = a * .55f), c.copy(alpha = 0f)), center = Offset(cx, cy), radius = r + 70 * d), radius = r + 70 * d, center = Offset(cx, cy))
        }
        blob(size.width + 110 * d - 170 * d, -90 * d + 170 * d, 170 * d * .7f, NC.flame, .55f)
        blob(-130 * d + 190 * d, size.height + 120 * d - 190 * d, 190 * d * .7f, NC.cyan, .5f)
        blob(size.width * .55f + 130 * d, size.height * .42f + 130 * d, 130 * d * .7f, NC.cyan, .35f)
        blob(size.width * .08f + 100 * d, size.height * .70f + 100 * d, 100 * d * .7f, NC.flame, .32f)
    }

@Composable
fun Rtl(content: @Composable () -> Unit) = CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) { content() }

@Composable
fun Ltr(content: @Composable () -> Unit) = CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) { content() }

@Composable
fun Fill(content: @Composable () -> Unit) = Box { content() }
