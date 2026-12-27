package af.alnibras.app.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import af.alnibras.app.R

/** nibras/index.html — the four tool cards */
@Composable
fun HomeScreen(open: (String) -> Unit) {
    Box(Modifier.fillMaxSize().homeBackground()) {
        Column(
            Modifier.fillMaxSize().verticalScroll(rememberScrollState()).statusBarsPadding().navigationBarsPadding(),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Column(
                Modifier.widthIn(max = 480.dp).fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 28.dp, bottom = 20.dp)
                    .defaultMinSize(minHeight = 600.dp),
                verticalArrangement = Arrangement.spacedBy(28.dp)
            ) {
                Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
                    Image(painterResource(R.drawable.nibras_logo), "النبراس", Modifier.width(120.dp).height(158.dp).padding(bottom = 0.dp))
                    Spacer(Modifier.height(14.dp))
                    T("النبراس سټوډیو", 26.sp, bold = true, align = TextAlign.Center, lineHeight = 34.sp)
                    Spacer(Modifier.height(6.dp))
                    T("د خبرونو پوسټر، وېډيو او ورځني نرخونه — په یوه ځای کې", 16.sp, color = Color.White.copy(alpha = .82f), align = TextAlign.Center, lineHeight = 26.sp)
                }
                Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    Card(false, { HomeIcon(NIcons.homePoster, false) }, "پوسټر جوړول", "د خبر پوسټر په څو ثانیو کې") { open("poster") }
                    Card(true, { HomeIcon(NIcons.homeVideo, true) }, "وېډيو خبر", "وېډيو، متن، اوډيو او لوګو") { open("video") }
                    Card(false, { RatesIcon() }, "اسعار او هوا", "د ورځې نرخونه او د هوا حال پوسټر") { open("rates") }
                    Card(true, { HomeIcon(NIcons.homeReel, true) }, "د خبرونو ریل", "څو خبرونه، یوه لوکس ویډیو — موسیقي او د لوګو انټرو سره", badge = "نوی") { open("reel") }
                }
                Spacer(Modifier.weight(1f, fill = false))
                Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
                    Box(Modifier.fillMaxWidth().height(1.dp).background(Color.White.copy(alpha = .12f)))
                    Spacer(Modifier.height(18.dp))
                    Ltr { T("@al_nibras", 16.sp, bold = true, color = NC.cyan) }
                    Spacer(Modifier.height(8.dp))
                    Ltr {
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            listOf(NIcons.socialX, NIcons.socialFb, NIcons.socialTg, NIcons.socialYt).forEach { ic ->
                                Box(Modifier.size(36.dp).glass(CircleShape), contentAlignment = Alignment.Center) {
                                    Icon(ic, null, tint = Color.White, modifier = Modifier.size(17.dp))
                                }
                            }
                        }
                    }
                    Spacer(Modifier.height(8.dp))
                    T("النبراس", 14.sp, color = Color.White.copy(alpha = .7f))
                }
            }
        }
    }
}

/** frosted glass surface (.x-card / .x-social span) — solid-ish fallback, no backdrop blur on Android < 12 */
fun Modifier.glass(shape: androidx.compose.ui.graphics.Shape): Modifier = this
    .shadow(14.dp, shape, ambientColor = Color(0x59001418), spotColor = Color(0x59001418))
    .clip(shape)
    .background(Color(0x8C063442))
    .background(Brush.verticalGradient(listOf(Color(0x29FFFFFF), Color(0x14FFFFFF), Color(0x14FFFFFF))))
    .border(BorderStroke(1.dp, Color.White.copy(alpha = .18f)), shape)

@Composable
private fun Card(teal: Boolean, icon: @Composable () -> Unit, name: String, sub: String, badge: String? = null, onClick: () -> Unit) {
    val shape = RoundedCornerShape(20.dp)
    Row(
        Modifier.fillMaxWidth().defaultMinSize(minHeight = 92.dp).glass(shape).press(onClick).padding(horizontal = 18.dp, vertical = 16.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        icon()
        Column(Modifier.weight(1f)) {
            androidx.compose.material3.Text(
                buildAnnotatedString {
                    append(name)
                    if (badge != null) {
                        append("  ")
                        withStyle(SpanStyle(fontSize = 12.sp, background = NC.flame, color = Color(0xFF002530), fontWeight = FontWeight.Bold)) { append(" $badge ") }
                    }
                },
                fontFamily = Bahij, fontWeight = FontWeight.Bold, fontSize = 21.sp, lineHeight = 28.sp, color = Color.White
            )
            T(sub, 15.sp, color = Color.White.copy(alpha = .85f), lineHeight = 22.sp)
        }
        Icon(NIcons.arrow, null, tint = if (teal) NC.cyan else NC.flame, modifier = Modifier.size(22.dp))
    }
}

@Composable
private fun IconBox(teal: Boolean, content: @Composable BoxScope.() -> Unit) {
    val c = if (teal) NC.cyan else NC.flame
    val shape = RoundedCornerShape(16.dp)
    Box(
        Modifier.size(58.dp).shadow(8.dp, shape, ambientColor = c, spotColor = c).clip(shape)
            .background(Brush.linearGradient(listOf(c.copy(alpha = .45f), c.copy(alpha = .18f))))
            .border(1.dp, c.copy(alpha = .72f), shape),
        contentAlignment = Alignment.Center, content = content
    )
}

@Composable
private fun HomeIcon(ic: ImageVector, teal: Boolean) = IconBox(teal) { Icon(ic, null, tint = Color.White, modifier = Modifier.size(30.dp)) }

@Composable
private fun RatesIcon() = IconBox(false) {
    Ltr {
        Box(Modifier.size(58.dp)) {
            Icon(NIcons.homeRatesMain, null, tint = Color.White, modifier = Modifier.align(Alignment.Center).offset((-2).dp, 2.dp).size(28.dp))
            Icon(NIcons.homeRatesBadge, null, tint = Color(0xFFF5C451), modifier = Modifier.align(Alignment.TopEnd).padding(top = 4.dp, end = 4.dp).size(20.dp))
        }
    }
}

@Suppress("unused") private val circle = CircleShape
