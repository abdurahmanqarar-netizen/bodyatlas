package af.alnibras.app.ui

import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.scale
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** press feedback: transform: scale(.97) */
@Composable
fun Modifier.press(onClick: () -> Unit, enabled: Boolean = true): Modifier {
    val src = remember { MutableInteractionSource() }
    val pressed by src.collectIsPressedAsState()
    val s by animateFloatAsState(if (pressed) .97f else 1f, tween(250), label = "press")
    return this.scale(s).clickable(interactionSource = src, indication = null, enabled = enabled, onClick = onClick)
}

@Composable
fun T(text: String, size: TextUnit = 15.sp, bold: Boolean = false, color: Color = Color.White, modifier: Modifier = Modifier,
      align: TextAlign? = null, maxLines: Int = Int.MAX_VALUE, lineHeight: TextUnit = TextUnit.Unspecified) {
    Text(text, modifier = modifier, fontSize = size, fontFamily = Bahij, fontWeight = if (bold) FontWeight.Bold else FontWeight.Normal,
        color = color, textAlign = align, maxLines = maxLines, overflow = TextOverflow.Ellipsis, lineHeight = lineHeight)
}

/** .x-label (+ optional <small>) */
@Composable
fun XLabel(text: String, small: String? = null, modifier: Modifier = Modifier) {
    Row(modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
        T(text, 15.sp, bold = true)
        if (small != null) T(small, 13.sp, color = Color.White.copy(alpha = .66f))
    }
}

@Composable
fun XHint(text: String, modifier: Modifier = Modifier) =
    T(text, 13.sp, color = Color.White.copy(alpha = .7f), align = TextAlign.Center, modifier = modifier.fillMaxWidth(), lineHeight = 22.sp)

/** .x-ghost */
@Composable
fun Ghost(text: String? = null, icon: ImageVector? = null, onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true,
          iconSize: Dp = 22.dp, bg: Color = Color.White.copy(alpha = .1f), border: Color = NC.hair, fontSize: TextUnit = 15.sp, active: Boolean = false) {
    Row(
        modifier
            .alpha(if (enabled) 1f else .4f)
            .defaultMinSize(44.dp, 44.dp)
            .clip(RoundedCornerShape(12.dp))
            .background(if (active) NC.burnt else bg)
            .border(BorderStroke(.5.dp, if (active) NC.flame else border), RoundedCornerShape(12.dp))
            .press(onClick, enabled)
            .padding(horizontal = if (text == null) 0.dp else 14.dp),
        horizontalArrangement = Arrangement.spacedBy(6.dp, Alignment.CenterHorizontally),
        verticalAlignment = Alignment.CenterVertically
    ) {
        if (icon != null) Icon(icon, null, tint = Color.White, modifier = Modifier.size(iconSize))
        if (text != null) T(text, fontSize, bold = true, maxLines = 1)
    }
}

/** .x-iconbtn (orange round) and .x-iconbtn--plain */
@Composable
fun IconCircle(icon: ImageVector, onClick: () -> Unit, plain: Boolean = false) {
    Box(
        Modifier
            .size(44.dp)
            .then(if (plain) Modifier else Modifier.shadow(10.dp, CircleShape, ambientColor = NC.burnt, spotColor = NC.burnt))
            .clip(CircleShape)
            .background(if (plain) Color.White.copy(alpha = .12f) else NC.burnt)
            .border(.5.dp, Color.White.copy(alpha = .25f), CircleShape)
            .press(onClick),
        contentAlignment = Alignment.Center
    ) { Icon(icon, null, tint = Color.White, modifier = Modifier.size(22.dp)) }
}

/** iOS segmented control with the sliding highlight (.x-seg) */
@Composable
fun XSeg(items: List<Pair<String, String?>>, selected: Int, onSelect: (Int) -> Unit, cols: Int = 3, modifier: Modifier = Modifier) {
    val rows = (items.size + cols - 1) / cols
    val radius = if (rows > 1) 16.dp else 100.dp
    val inner = if (rows > 1) 13.dp else 100.dp
    BoxWithConstraints(
        modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(radius))
            .background(Color(0x3D767680))
            .padding(3.dp)
    ) {
        val gap = 4.dp
        val cw = (maxWidth - gap * (cols - 1)) / cols
        val ch = 40.dp
        if (selected in items.indices) {
            val c = selected % cols; val r = selected / cols
            val ox by animateDpAsState((cw + gap) * c, tween(250), label = "segx")
            val oy by animateDpAsState((ch + gap) * r, tween(250), label = "segy")
            Box(
                Modifier
                    .offset(ox, oy)
                    .size(cw, ch)
                    .shadow(4.dp, RoundedCornerShape(inner))
                    .clip(RoundedCornerShape(inner))
                    .background(Color.White.copy(alpha = .24f))
            )
        }
        Column(verticalArrangement = Arrangement.spacedBy(gap)) {
            for (r in 0 until rows) {
                Row(horizontalArrangement = Arrangement.spacedBy(gap)) {
                    for (c in 0 until cols) {
                        val i = r * cols + c
                        if (i >= items.size) { Spacer(Modifier.width(cw)); continue }
                        Column(
                            Modifier
                                .size(cw, ch)
                                .clip(RoundedCornerShape(inner))
                                .press({ onSelect(i) }),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.Center
                        ) {
                            T(items[i].first, 14.sp, bold = true, color = if (i == selected) Color.White else Color.White.copy(alpha = .85f), maxLines = 1, lineHeight = 18.sp)
                            items[i].second?.let { Ltr { T(it, 12.sp, color = Color.White.copy(alpha = .75f), maxLines = 1, lineHeight = 14.sp) } }
                        }
                    }
                }
            }
        }
    }
}

/** iOS switch 51×31, orange when on. [inlineStart] = thumb starts at the reading start (rates page) */
@Composable
fun XSwitchTrack(on: Boolean, small: Boolean = false, inlineStart: Boolean = false) {
    val w = if (small) 38.dp else 51.dp; val h = if (small) 23.dp else 31.dp; val k = if (small) 19.dp else 27.dp
    val travel = w - k - 4.dp
    val t by animateDpAsState(if (on) travel else 0.dp, tween(250), label = "sw")
    val bg = if (on) NC.flame else Color(0x5C787880)
    Box(Modifier.size(w, h).clip(RoundedCornerShape(100.dp)).background(bg)) {
        if (inlineStart) {
            // inset-inline-start (right in RTL), moves toward the end
            Box(Modifier.align(Alignment.CenterStart).offset(x = 2.dp + t).size(k).shadow(3.dp, CircleShape).background(Color.White, CircleShape))
        } else {
            Ltr { Box(Modifier.size(w, h)) { Box(Modifier.align(Alignment.CenterStart).offset(x = 2.dp + t).size(k).shadow(3.dp, CircleShape).background(Color.White, CircleShape)) } }
        }
    }
}

/** .x-switch with ON/OFF state text (poster) */
@Composable
fun XSwitch(on: Boolean, onToggle: () -> Unit) {
    Row(Modifier.defaultMinSize(minHeight = 44.dp).press(onToggle).padding(horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        T(if (on) "ON" else "OFF", 13.sp, color = Color.White.copy(alpha = .7f), modifier = Modifier.width(30.dp), align = TextAlign.Center)
        XSwitchTrack(on)
    }
}

/** .x-toggle-row */
@Composable
fun ToggleRow(label: String, on: Boolean, onToggle: () -> Unit) {
    Row(Modifier.fillMaxWidth().heightIn(min = 52.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
        T(label, 17.sp)
        XSwitch(on, onToggle)
    }
}

/** .x-input / textarea.x-input */
@Composable
fun XInput(value: String, onChange: (String) -> Unit, placeholder: String = "", multiline: Boolean = false, bold: Boolean = false,
           modifier: Modifier = Modifier, ltr: Boolean = false, focus: FocusRequester? = null) {
    val src = remember { MutableInteractionSource() }
    val focused by src.collectIsFocusedAsState()
    val shape = RoundedCornerShape(10.dp)
    Box(
        modifier
            .fillMaxWidth()
            .then(if (focused) Modifier.border(3.dp, Color(0x47F57220), RoundedCornerShape(13.dp)).padding(3.dp) else Modifier.padding(3.dp))
            .clip(shape)
            .background(Color(0x2E000000))
            .border(if (focused) 1.dp else .5.dp, if (focused) NC.flame else NC.hair, shape)
            .heightIn(min = if (multiline) 84.dp else 44.dp)
            .padding(horizontal = 14.dp, vertical = 10.dp),
        contentAlignment = Alignment.CenterStart
    ) {
        val style = TextStyle(fontFamily = Bahij, fontSize = 17.sp, lineHeight = 29.sp, color = Color.White,
            fontWeight = if (bold) FontWeight.Bold else FontWeight.Normal, textAlign = if (ltr) TextAlign.Left else TextAlign.Right)
        if (value.isEmpty()) T(placeholder, 17.sp, bold = bold, color = Color.White.copy(alpha = .45f), modifier = Modifier.fillMaxWidth(), align = if (ltr) TextAlign.Left else TextAlign.Right)
        BasicTextField(
            value, onChange,
            modifier = Modifier.fillMaxWidth().then(if (focus != null) Modifier.focusRequester(focus) else Modifier),
            textStyle = style,
            singleLine = !multiline,
            minLines = if (multiline) 3 else 1,
            interactionSource = src,
            cursorBrush = SolidColor(NC.flame),
            keyboardOptions = KeyboardOptions.Default
        )
    }
}

/** .x-upload (dashed, cyan, solid when set) */
@Composable
fun UploadBox(icon: ImageVector, text: String, name: String, set: Boolean, onClick: () -> Unit, small: Boolean = false) {
    val shape = RoundedCornerShape(12.dp)
    Row(
        Modifier
            .fillMaxWidth()
            .heightIn(min = if (small) 56.dp else 64.dp)
            .clip(shape)
            .background(Color(0x24000000))
            .drawBehind {
                val sw = 1.dp.toPx()
                drawRoundRect(if (set) NC.cyan else NC.cyan.copy(alpha = .6f), cornerRadius = CornerRadius(12.dp.toPx()),
                    style = Stroke(width = if (set) sw * 1f else sw, pathEffect = if (set) null else PathEffect.dashPathEffect(floatArrayOf(3 * sw, 3 * sw))))
            }
            .press(onClick)
            .padding(horizontal = 14.dp, vertical = 10.dp),
        horizontalArrangement = Arrangement.spacedBy(10.dp, Alignment.CenterHorizontally),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(icon, null, tint = NC.cyan, modifier = Modifier.size(28.dp))
        Column {
            T(text, if (small) 15.sp else 17.sp, bold = true)
            if (name.isNotEmpty()) T(name, 13.sp, color = Color.White.copy(alpha = .7f), maxLines = 1, modifier = Modifier.width(220.dp))
        }
    }
}

/** grouped list pane (.x-pane): rows separated by hairlines */
@Composable
fun Pane(content: @Composable PaneScope.() -> Unit) {
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(NC.row)) {
        PaneScope.content()
    }
}
object PaneScope {
    @Composable
    fun Item(first: Boolean = false, content: @Composable () -> Unit) {
        if (!first) Box(Modifier.fillMaxWidth().height(.5.dp).background(NC.hair))
        Column(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) { content() }
    }
}

/** .x-adjust box */
@Composable
fun AdjustBox(content: @Composable () -> Unit) {
    Column(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(Color(0x24000000)).border(.5.dp, NC.hair, RoundedCornerShape(12.dp)).padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) { content() }
}

/** .x-linkbtn */
@Composable
fun LinkBtn(text: String, onClick: () -> Unit) {
    Text(text, color = NC.cyan, fontFamily = Bahij, fontWeight = FontWeight.Bold, fontSize = 14.sp, textDecoration = TextDecoration.Underline,
        modifier = Modifier.defaultMinSize(minHeight = 44.dp).press(onClick).padding(vertical = 12.dp))
}

/** 4 arrow buttons (ltr): left, right, up, down */
@Composable
fun MovePad(onMove: (Int, Int) -> Unit) {
    Ltr {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            listOf(Triple(NIcons.left, -1, 0), Triple(NIcons.right, 1, 0), Triple(NIcons.up, 0, -1), Triple(NIcons.down, 0, 1)).forEach { (ic, dx, dy) ->
                Ghost(icon = ic, onClick = { onMove(dx, dy) }, modifier = Modifier.weight(1f))
            }
        }
    }
}

/** range input with accent-color #F57220 */
@Composable
fun XRange(value: Float, range: ClosedFloatingPointRange<Float>, onChange: (Float) -> Unit) {
    Ltr {
        androidx.compose.material3.Slider(
            value = value, onValueChange = onChange, valueRange = range,
            colors = androidx.compose.material3.SliderDefaults.colors(thumbColor = NC.flame, activeTrackColor = NC.flame, inactiveTrackColor = Color.White.copy(alpha = .3f)),
            modifier = Modifier.fillMaxWidth().heightIn(min = 44.dp)
        )
    }
}

/** sizer row: [−] 100٪ [+] [↺ اصلي] in ltr */
@Composable
fun Sizer(readout: String, downIcon: ImageVector, upIcon: ImageVector, canDown: Boolean, canUp: Boolean, onDown: () -> Unit, onUp: () -> Unit, onReset: () -> Unit) {
    Ltr {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Ghost(icon = downIcon, onClick = onDown, enabled = canDown, fontSize = 16.sp)
            T(readout, 17.sp, bold = true, align = TextAlign.Center, modifier = Modifier.weight(1f))
            Ghost(icon = upIcon, onClick = onUp, enabled = canUp, fontSize = 16.sp)
            Rtl { Ghost(text = "اصلي", icon = NIcons.reset, iconSize = 18.dp, onClick = onReset, fontSize = 16.sp) }
        }
    }
}

/** color swatches: auto, six colors, custom */
private val SWATCHES = listOf("سپین" to "#FFFFFF", "نارنجي" to "#F57220", "سور" to "#E3262B", "ژېړ" to "#FFC21A", "فیروزي" to "#20B0C0", "تور" to "#0A0A0A")
fun hex(c: String): Color = try { Color(android.graphics.Color.parseColor(c)) } catch (_: Throwable) { Color.White }

@OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)
@Composable
fun Swatches(value: String, onPick: (String) -> Unit, onCustom: () -> Unit) {
    val matched = value == "" || SWATCHES.any { it.second == value }
    androidx.compose.foundation.layout.FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        @Composable
        fun sw(on: Boolean, bg: Brush, label: String?, click: () -> Unit) {
            Box(
                Modifier.size(44.dp).drawBehind {
                    if (on) drawCircle(NC.flame, radius = size.minDimension / 2 + 4.dp.toPx(), style = Stroke(2.dp.toPx()))
                },
                contentAlignment = Alignment.Center
            ) {
                Box(
                    Modifier.size(44.dp).clip(CircleShape).background(bg)
                        .border(2.dp, if (on) Color.White else Color.White.copy(alpha = .4f), CircleShape).press(click),
                    contentAlignment = Alignment.Center
                ) { if (label != null) T(label, 12.sp, bold = true) }
            }
        }
        sw(value == "", SolidColor(Color(0x33000000)), "اصلي") { onPick("") }
        SWATCHES.forEach { (_, c) -> sw(value == c, SolidColor(hex(c)), null) { onPick(c) } }
        sw(!matched, if (!matched) SolidColor(hex(value)) else Brush.sweepGradient(listOf(hex("#E3262B"), hex("#FFC21A"), hex("#20B0C0"), hex("#F57220"), hex("#E3262B"))), null, onCustom)
    }
}

@Composable
fun Hair() = Box(Modifier.fillMaxWidth().height(.5.dp).background(NC.hair))

@Suppress("unused")
@Composable
fun Gap(h: Dp) = Spacer(Modifier.height(h))

@Composable
fun Grow(modifier: Modifier = Modifier) = Spacer(modifier)

@Suppress("unused") private val unusedPad = Modifier.padding(0.dp)
