package af.alnibras.app.rates

import android.Manifest
import android.app.DatePickerDialog
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.os.Build
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import af.alnibras.app.common.Ctx2D
import af.alnibras.app.common.appFonts
import af.alnibras.app.ui.*
import kotlin.math.roundToInt

private val OR = NC.flame
private val EDITED = Color(0xFFFFB889)
private val hairline = Color.White.copy(alpha = .15f)
private val sep = Color.White.copy(alpha = .12f)

/** the rates page background: four soft glows over navy (fixed) */
private fun Modifier.ratesBackground(): Modifier = this.drawBehind {
    drawRect(NC.navy)
    val d = density
    fun g(px: Float, py: Float, r: Float, c: Color, a: Float) = drawRect(Brush.radialGradient(listOf(c.copy(alpha = a), c.copy(alpha = 0f)), Offset(size.width * px, size.height * py), r * d))
    g(.92f, .04f, 320f, NC.flame, .34f); g(.06f, .96f, 380f, NC.cyan, .36f); g(.08f, .38f, 280f, NC.cyan, .16f); g(.96f, .70f, 260f, NC.flame, .14f)
}

private val glassShape22 = RoundedCornerShape(22.dp)
private fun Modifier.rGlass(shape: androidx.compose.ui.graphics.Shape): Modifier = this
    .clip(shape)
    .background(Color(0x99004050))
    .background(Brush.verticalGradient(listOf(Color(0x12FFFFFF), Color(0x08FFFFFF))))
    .border(1.dp, hairline, shape)

@Composable
fun RatesScreen(vm: RatesVM, onBack: () -> Unit) {
    BackHandler { onBack() }
    val ctx = LocalContext.current
    val S = vm.S
    val ver = vm.ver
    vm.listVer
    val focusers = remember { HashMap<String, FocusRequester>() }
    var preview by remember { mutableStateOf<ImageBitmap?>(null) }
    var cur by remember { mutableStateOf<Bitmap?>(null) }
    LaunchedEffect(ver) {
        val z = RatesRenderer.size(S)
        val b = Bitmap.createBitmap(z[0], z[1], Bitmap.Config.ARGB_8888)
        vm.hits = vm.renderer.render(S, b, if (S.logoOn) vm.logo() else null, vm.bgImg)
        val old = cur; cur = b; preview = b.asImageBitmap()
        old?.let { /* GC frees it; it may still be on screen this frame */ }
    }
    val perm = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok -> vm.download(ok) }
    val pickLogo = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { it?.let { u -> vm.pickLogo(u) } }
    val pickBg = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { it?.let { u -> vm.pickBg(u) } }
    val img = PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
    fun openDatePicker() {
        val di = RatesRenderer.dateInfo(S)
        DatePickerDialog(ctx, { _, y, m, d ->
            val v = af.alnibras.app.common.Dates.iso(y, m + 1, d)
            S.dDate = if (v == RatesRenderer.todayISO()) "" else v; S.dWd = ""; vm.commit()
        }, di.g[0], di.g[1] - 1, di.g[2]).show()
    }

    Box(Modifier.fillMaxSize().ratesBackground(), contentAlignment = Alignment.TopCenter) {
        Column(Modifier.widthIn(max = 640.dp).fillMaxSize().imePadding()) {
            // frosted header with the live preview
            Column(Modifier.fillMaxWidth().background(Color(0x8C003040)), horizontalAlignment = Alignment.CenterHorizontally) {
                Column(Modifier.statusBarsPadding().padding(start = 16.dp, end = 16.dp, bottom = 12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                        Row(Modifier.heightIn(min = 44.dp).press(onBack), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            Icon(NIcons.back, null, tint = NC.cyan, modifier = Modifier.size(18.dp))
                            T("بېرته کور ته", 15.sp, color = NC.cyan)
                        }
                        T("النبراس — د اسعارو او هوا ورځنی پوسټر", 15.sp, bold = true, maxLines = 1, modifier = Modifier.weight(1f, false).padding(start = 8.dp))
                    }
                    val maxH = (LocalConfiguration.current.screenHeightDp * 0.40f).dp
                    val z = RatesRenderer.size(S)
                    BoxWithConstraints(Modifier.fillMaxWidth().padding(top = 4.dp), contentAlignment = Alignment.Center) {
                        val k = minOf(maxWidth.value / z[0], maxH.value / z[1])
                        val w = (z[0] * k).dp; val h = (z[1] * k).dp
                        Box(
                            Modifier.size(w, h).shadow(16.dp, glassShape22).clip(glassShape22).border(1.dp, hairline, glassShape22)
                                .pointerInput(z[0], z[1]) {
                                    detectTapGestures { p ->
                                        val sc = z[0].toFloat() / size.width
                                        val x = p.x * sc; val y = p.y * sc
                                        val hit = vm.hits.firstOrNull { x >= it.x && x <= it.x + it.w && y >= it.y && y <= it.y + it.h } ?: return@detectTapGestures
                                        if (hit.id == "dDateIn") openDatePicker() else focusers[hit.id]?.let { f -> try { f.requestFocus() } catch (_: Throwable) {} }
                                    }
                                }
                        ) { preview?.let { Image(it, "د پوسټر مخکتنه", Modifier.fillMaxSize(), contentScale = ContentScale.FillBounds) } }
                    }
                    T(vm.status, 13.sp, bold = vm.statusErr, color = if (vm.statusErr) OR else Color.White.copy(alpha = .75f), align = TextAlign.Center,
                        modifier = Modifier.fillMaxWidth().padding(top = 8.dp).heightIn(min = 18.dp))
                }
                Box(Modifier.fillMaxWidth().height(1.dp).background(hairline))
            }

            Column(Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(start = 16.dp, end = 16.dp, top = 16.dp, bottom = 48.dp).navigationBarsPadding(),
                verticalArrangement = Arrangement.spacedBy(16.dp)) {
                ver
                val isDate = S.type == "date"
                // floating controls
                Column(Modifier.fillMaxWidth().shadow(18.dp, glassShape22).rGlass(glassShape22).padding(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    RSeg(listOf("fx" to "اسعار", "wx" to "هوا", "both" to "دواړه", "date" to "نېټه"), S.type) { S.type = it; vm.commit() }
                    RSeg(listOf("sq" to "مربع", "story" to "ستوری", "post" to "پوسټ"), if (isDate) S.dSize else S.size) { if (S.type == "date") S.dSize = it else S.size = it; vm.commit() }
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        RBtn("تازه کول", NIcons.refresh, Modifier.weight(1f), enabled = !vm.refreshing) { vm.refresh() }
                        RBtn("پوسټر ښکته کړه", NIcons.download2, Modifier.weight(1f), main = true) {
                            if (Build.VERSION.SDK_INT < 29 && ContextCompat.checkSelfPermission(ctx, Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED)
                                perm.launch(Manifest.permission.WRITE_EXTERNAL_STORAGE) else vm.download(true)
                        }
                        RBtn("شریکول", NIcons.share2, Modifier.weight(1f)) { vm.share() }
                    }
                }

                if (isDate) Group("د نېټې پوسټر") {
                    val di = RatesRenderer.dateInfo(S)
                    RCard {
                        FieldRow("نېټه", first = true) {
                            Box(Modifier.fillMaxWidth().heightIn(min = 36.dp).clickable { openDatePicker() }, contentAlignment = Alignment.CenterEnd) {
                                Ltr { T(di.g[1].toString().padStart(2, '0') + "/" + di.g[2].toString().padStart(2, '0') + "/" + di.g[0], 15.sp, color = Color.White.copy(alpha = .85f)) }
                            }
                        }
                        RowWrap { RBtn("نن (د کابل وخت)", null) { S.dDate = ""; S.dWd = ""; vm.commit() } }
                        FieldRow("د اونۍ ورځ") { TextIn(S.dWd, di.wd + " (پخپله)", focusers, "dWdIn") { S.dWd = it; vm.commit() } }
                        FieldRow("فرعي کرښه") { TextIn(S.dSub, "", focusers, "dSubIn") { S.dSub = it; vm.commit() } }
                    }
                    H2("د سپوږمیزې نېټې سمون (±۱ ورځ)")
                    RSeg(listOf("-1" to "۱- ورځ", "0" to "سمون نشته", "1" to "۱+ ورځ"), S.hAdj.toString()) { S.hAdj = it.toInt(); vm.commit() }
                    Note("د میاشتې د لیدو د توپیر لپاره سپوږمیزه نېټه یوه ورځ مخکې یا وروسته کړئ. د اونۍ ورځ خالي پرېږدئ چې پخپله وټاکل شي.")
                }

                if (!isDate) Group("سرلیک او نېټه") {
                    RCard {
                        FieldRow("سرلیک", first = true) { TextIn(S.titles[S.type] ?: "", "", focusers, "titleIn") { S.titles[S.type] = it; vm.commit() } }
                        CheckRow("لمریز نېټه", S.solar) { S.solar = it; vm.commit() }
                        CheckRow("میلادي نېټه", S.greg) { S.greg = it; vm.commit() }
                        BlockRow { RSeg(listOf("east" to "۰۱۲ پښتو عددونه", "latin" to "012 لاتیني"), S.digits) { S.digits = it; vm.commit(true) } }
                    }
                }

                if (S.type != "wx" && !isDate) Group("اسعار (په افغانیو)") {
                    RCard {
                        FieldRow("د پلور توپیر ٪", first = true) {
                            TextIn(trimNum(S.spread), "", focusers, "spreadIn", numeric = true, live = false) { S.spread = toNum(it) ?: 0.0; vm.commit(true) }
                        }
                        FieldRow("سرچینه") {
                            TextIn(vm.L.fxSource(), "", focusers, "sourceIn", live = false) { S.source = it; S.srcAuto = it.isBlank(); vm.commit() }
                        }
                    }
                    if (vm.L.ratesStale()) T("نرخونه زاړه دي — لاسي یې وګورئ", 12.sp, bold = true, color = OR, modifier = Modifier.padding(horizontal = 16.dp))
                    FxList(vm, focusers)
                    Note("هر عدد ته ټک ورکړئ او بدل یې کړئ. «اصلي» بېرته د بازار نرخ راولي. په پوسټر ټک هم تاسو همدې ځای ته راولي.")
                }

                if (S.type != "fx" && !isDate) Group("د هوا وضعیت (°C)") {
                    RSeg(listOf("0" to "نن", "1" to "سبا"), S.day.toString()) { S.day = it.toInt(); vm.commit(true) }
                    WxList(vm, focusers)
                }

                Group("لوګو او شالید") {
                    RCard {
                        CheckRow("لوګو ښکاره کړه", S.logoOn, first = true) { S.logoOn = it; vm.commit() }
                        RowWrap {
                            RBtn("لوګو بدل کړه", NIcons.upload2, Modifier.weight(1f)) { pickLogo.launch(img) }
                            RBtn("اصلي لوګو", null, Modifier.weight(1f)) { vm.resetLogo() }
                        }
                        RowWrap {
                            RBtn("د شالید انځور", NIcons.upload2, Modifier.weight(1f)) { pickBg.launch(img) }
                            RBtn("شالید لرې کړه", null, Modifier.weight(1f)) { vm.resetBg() }
                        }
                    }
                }
            }
        }
    }
}

private fun trimNum(d: Double): String = if (d == Math.floor(d) && !d.isInfinite()) d.toLong().toString() else d.toString()

// ---------- building blocks (rates page styles) ----------
@Composable
private fun Group(title: String, content: @Composable ColumnScope.() -> Unit) {
    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(6.dp)) { H2(title); content() }
}
@Composable private fun H2(t: String) = T(t, 13.sp, color = Color.White.copy(alpha = .6f), modifier = Modifier.padding(horizontal = 16.dp))
@Composable private fun Note(t: String) = T(t, 12.sp, color = Color.White.copy(alpha = .6f), modifier = Modifier.padding(horizontal = 16.dp), lineHeight = 18.sp)

@Composable
private fun RCard(content: @Composable ColumnScope.() -> Unit) {
    val sh = RoundedCornerShape(12.dp)
    Column(Modifier.fillMaxWidth().rGlass(sh), content = content)
}

@Composable
private fun Separator() {
    Box(Modifier.fillMaxWidth().padding(start = 16.dp).height(.5.dp).background(sep))
}

@Composable
private fun FieldRow(label: String, first: Boolean = false, content: @Composable RowScope.() -> Unit) {
    if (!first) Separator()
    Row(Modifier.fillMaxWidth().heightIn(min = 44.dp).padding(horizontal = 16.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        T(label, 15.sp)
        Box(Modifier.weight(1f)) { Row { content() } }
    }
}
@Composable
private fun CheckRow(label: String, on: Boolean, first: Boolean = false, onChange: (Boolean) -> Unit) {
    if (!first) Separator()
    Row(Modifier.fillMaxWidth().heightIn(min = 44.dp).clickable(interactionSource = remember { MutableInteractionSource() }, indication = null) { onChange(!on) }
        .padding(horizontal = 16.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
        T(label, 15.sp)
        XSwitchTrack(on, inlineStart = true)
    }
}
@Composable
private fun RowWrap(content: @Composable RowScope.() -> Unit) {
    Separator()
    Row(Modifier.fillMaxWidth().heightIn(min = 44.dp).padding(horizontal = 16.dp, vertical = 6.dp), horizontalArrangement = Arrangement.spacedBy(16.dp),
        verticalAlignment = Alignment.CenterVertically, content = content)
}
@Composable
private fun BlockRow(content: @Composable () -> Unit) {
    Separator()
    Box(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 10.dp)) { content() }
}

/** .x-segs: dark pill track, sliding #2f6575 highlight */
@Composable
private fun RSeg(items: List<Pair<String, String>>, value: String, onPick: (String) -> Unit) {
    val idx = items.indexOfFirst { it.first == value }
    BoxWithConstraints(Modifier.fillMaxWidth().clip(RoundedCornerShape(100.dp)).background(Color(0xFF12404D)).border(1.dp, hairline, RoundedCornerShape(100.dp)).padding(3.dp)) {
        val cw = maxWidth / items.size
        if (idx >= 0) {
            val ox by animateDpAsState(cw * idx, tween(250), label = "rseg")
            Box(Modifier.offset(x = ox).size(cw, 44.dp).shadow(4.dp, RoundedCornerShape(100.dp)).clip(RoundedCornerShape(100.dp))
                .background(Color(0xFF2F6575)).border(.5.dp, Color.White.copy(alpha = .2f), RoundedCornerShape(100.dp)))
        }
        Row {
            items.forEachIndexed { i, (k, label) ->
                Box(Modifier.size(cw, 44.dp).clip(RoundedCornerShape(100.dp)).press({ onPick(k) }), contentAlignment = Alignment.Center) {
                    T(label, 14.sp, bold = i == idx, maxLines = 1)
                }
            }
        }
    }
}

/** .x-btn (main = orange) */
@Composable
private fun RBtn(text: String, icon: ImageVector?, modifier: Modifier = Modifier, main: Boolean = false, enabled: Boolean = true, small: Boolean = false, onClick: () -> Unit) {
    val sh = RoundedCornerShape(if (small) 100.dp else 14.dp)
    Row(
        modifier.alpha(if (enabled) 1f else .4f)
            .heightIn(min = if (small) 32.dp else 44.dp)
            .then(if (main) Modifier.shadow(8.dp, sh, ambientColor = OR, spotColor = OR) else Modifier)
            .clip(sh).background(if (main) OR else Color(0xFF1B5767))
            .border(1.dp, if (main) Color(0x80FFBE96) else hairline, sh)
            .press(onClick, enabled).padding(horizontal = 10.dp, vertical = if (small) 2.dp else 6.dp),
        horizontalArrangement = Arrangement.spacedBy(6.dp, Alignment.CenterHorizontally), verticalAlignment = Alignment.CenterVertically
    ) {
        val c = if (main) Color(0xFF001A24) else Color.White
        if (icon != null) Icon(icon, null, tint = c, modifier = Modifier.size(18.dp))
        T(text, if (small) 13.sp else 15.sp, bold = !small, color = c, maxLines = if (small) 1 else 2, align = TextAlign.Center, lineHeight = if (small) 16.sp else 19.sp)
    }
}

/** .x-in text field; commits as you type (live) or on blur / done (number fields) */
@Composable
private fun TextIn(value: String, placeholder: String, focusers: HashMap<String, FocusRequester>, id: String, numeric: Boolean = false, live: Boolean = true,
                   center: Boolean = false, edited: Boolean = false, boxed: Boolean = false, onCommit: (String) -> Unit) {
    var text by remember(value) { mutableStateOf(value) }
    val fr = remember(id) { FocusRequester() }
    DisposableEffect(id) { focusers[id] = fr; onDispose { if (focusers[id] === fr) focusers.remove(id) } }
    val src = remember { MutableInteractionSource() }
    val focused by src.collectIsFocusedAsState()
    val fm = LocalFocusManager.current
    val sh = RoundedCornerShape(10.dp)
    val style = TextStyle(fontFamily = Bahij, fontSize = if (boxed) 15.sp else 15.sp, color = if (edited) EDITED else Color.White.copy(alpha = .85f),
        textAlign = if (center) TextAlign.Center else TextAlign.End, fontWeight = FontWeight.Normal)
    Box(
        Modifier.fillMaxWidth().heightIn(min = if (boxed) 34.dp else 36.dp).clip(sh)
            .background(if (boxed) Color(0x3D767680) else if (focused) Color.White.copy(alpha = .08f) else Color.Transparent)
            .then(if (focused) Modifier.border(2.dp, NC.cyan.copy(alpha = .7f), sh) else if (edited && boxed) Modifier.border(1.dp, OR, sh) else Modifier)
            .padding(horizontal = if (boxed) 6.dp else 4.dp, vertical = 4.dp),
        contentAlignment = Alignment.Center
    ) {
        if (text.isEmpty() && placeholder.isNotEmpty())
            T(placeholder, 15.sp, color = Color.White.copy(alpha = .45f), modifier = Modifier.fillMaxWidth(), align = TextAlign.End, maxLines = 1)
        val inner = @Composable {
            BasicTextField(
                text, { text = it; if (live) onCommit(it) },
                modifier = Modifier.fillMaxWidth().focusRequester(fr).onFocusChanged { if (!it.isFocused && !live && text != value) onCommit(text) },
                textStyle = style, singleLine = true, interactionSource = src, cursorBrush = SolidColor(NC.cyan),
                keyboardOptions = KeyboardOptions(keyboardType = if (numeric) KeyboardType.Decimal else KeyboardType.Text, imeAction = ImeAction.Done),
                keyboardActions = KeyboardActions(onDone = { if (!live && text != value) onCommit(text); fm.clearFocus() })
            )
        }
        if (numeric) Ltr { inner() } else inner()
    }
}

// ---------- flag / weather icons in the panel (same vectors as app.js svgIcon) ----------
private val iconCache = HashMap<String, ImageBitmap>()
@Composable
private fun VecIcon(key: String, ic: Ic, h: Dp) {
    val ctx = LocalContext.current
    val px = with(LocalDensity.current) { h.toPx() }.roundToInt().coerceAtLeast(1)
    val w = (px * ic.vbW / ic.vbH).roundToInt().coerceAtLeast(1)
    val bmp = remember(key, px) {
        iconCache.getOrPut("$key@$px") {
            val b = Bitmap.createBitmap(w, px, Bitmap.Config.ARGB_8888)
            RI.paintIcon(Ctx2D(android.graphics.Canvas(b), appFonts(ctx)), ic, 0f, 0f, px.toFloat())
            b.asImageBitmap()
        }
    }
    Image(bmp, null, Modifier.size(h * ic.vbW / ic.vbH, h))
}

private val FX_COLS = listOf(78.dp, 78.dp)
@Composable
private fun ItemRow(first: Boolean, content: @Composable RowScope.() -> Unit) {
    if (!first) Separator()
    Row(Modifier.fillMaxWidth().heightIn(min = 44.dp).padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp), content = content)
}

@Composable
private fun FxList(vm: RatesVM, focusers: HashMap<String, FocusRequester>) {
    val S = vm.S
    vm.listVer
    RCard {
        ItemRow(true) {
            Spacer(Modifier.width(38.dp))
            T("اسعار", 12.sp, color = Color.White.copy(alpha = .55f), modifier = Modifier.weight(1f), align = TextAlign.Center)
            T("پېر", 12.sp, color = Color.White.copy(alpha = .55f), modifier = Modifier.width(FX_COLS[0]), align = TextAlign.Center)
            T("پلور", 12.sp, color = Color.White.copy(alpha = .55f), modifier = Modifier.width(FX_COLS[1]), align = TextAlign.Center)
            Spacer(Modifier.width(52.dp))
        }
        CUR.forEach { x ->
            val v = vm.L.fxVal(x.c); val o = S.ov[x.c]
            ItemRow(false) {
                Box(Modifier.clickable(interactionSource = remember { MutableInteractionSource() }, indication = null) { S.fxOn[x.c] = S.fxOn[x.c] != true; vm.commit() }) {
                    XSwitchTrack(S.fxOn[x.c] == true, small = true, inlineStart = true)
                }
                Row(Modifier.weight(1f), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    VecIcon("flag-" + x.c, RI.FLAG[x.c]!!, 16.dp)
                    T(x.n, 15.sp, maxLines = 1, modifier = Modifier.weight(1f, false))
                    if (x.u != null) T(x.u, 12.sp, color = Color.White.copy(alpha = .55f), maxLines = 1)
                }
                fun set(field: String): (String) -> Unit = { t ->
                    val n = toNum(t); val ov = S.ov.getOrPut(x.c) { BS(null, null) }
                    if (field == "buy") ov.buy = n else ov.sell = n
                    if (ov.buy == null && ov.sell == null) S.ov.remove(x.c)
                    vm.commit(true)
                }
                Box(Modifier.width(FX_COLS[0])) { TextIn(shown(v.buy), "", focusers, "fx-" + x.c + "-buy", numeric = true, live = false, center = true, edited = o?.buy != null, boxed = true, onCommit = set("buy")) }
                Box(Modifier.width(FX_COLS[1])) { TextIn(shown(v.sell), "", focusers, "fx-" + x.c + "-sell", numeric = true, live = false, center = true, edited = o?.sell != null, boxed = true, onCommit = set("sell")) }
                RBtn("اصلي", null, small = true, enabled = o != null && (o.buy != null || o.sell != null)) { S.ov.remove(x.c); vm.commit(true) }
            }
        }
    }
}
private fun shown(n: Double?): String = if (n == null) "" else String.format(java.util.Locale.US, "%.2f", Math.round(n * 100) / 100.0)

@Composable
private fun WxList(vm: RatesVM, focusers: HashMap<String, FocusRequester>) {
    val S = vm.S
    vm.listVer
    val narrow = LocalConfiguration.current.screenWidthDp <= 380
    val selW = if (narrow) 64.dp else 92.dp; val nW = if (narrow) 38.dp else 48.dp
    RCard {
        ItemRow(true) {
            Spacer(Modifier.width(38.dp))
            listOf("ښار" to null, "حالت" to selW, "لوړه" to nW, "ټیټه" to nW, "٪" to nW).forEach { (t, w) ->
                T(t, 12.sp, color = Color.White.copy(alpha = .55f), modifier = if (w == null) Modifier.weight(1f) else Modifier.width(w), align = TextAlign.Center)
            }
            Spacer(Modifier.width(52.dp))
        }
        CITY.forEachIndexed { i, c ->
            val v = vm.L.wxVal(i); val key = i.toString() + "_" + S.day; val o = S.wov[key]
            fun ov() = S.wov.getOrPut(key) { Wx(null, null, null, null) }
            ItemRow(false) {
                Box(Modifier.clickable(interactionSource = remember { MutableInteractionSource() }, indication = null) { S.cityOn[i] = S.cityOn[i] != true; vm.commit() }) {
                    XSwitchTrack(S.cityOn[i] == true, small = true, inlineStart = true)
                }
                Row(Modifier.weight(1f), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    if (!narrow) { if (v.k != null && RI.WXI[v.k!!] != null) VecIcon("wx-" + v.k, RI.WXI[v.k!!]!!, 24.dp) else Spacer(Modifier.width(24.dp)) }
                    T(c.name, 15.sp, maxLines = 1)
                }
                var open by remember { mutableStateOf(false) }
                Box(Modifier.width(selW)) {
                    Box(Modifier.fillMaxWidth().heightIn(min = 34.dp).clip(RoundedCornerShape(10.dp)).background(Color(0x3D767680))
                        .then(if (o?.k != null) Modifier.border(1.dp, OR, RoundedCornerShape(10.dp)) else Modifier)
                        .clickable { open = true }.padding(horizontal = 6.dp), contentAlignment = Alignment.CenterStart) {
                        T(v.k?.let { COND[it]?.second } ?: "—", 13.sp, color = if (o?.k != null) EDITED else Color.White.copy(alpha = .85f), maxLines = 1)
                    }
                    DropdownMenu(open, { open = false }, modifier = Modifier.background(NC.navy)) {
                        COND.forEach { (k, p) ->
                            DropdownMenuItem(text = { T(p.second, 15.sp, bold = k == v.k) }, onClick = { open = false; ov().k = k; vm.commit(true) })
                        }
                    }
                }
                fun setN(field: String): (String) -> Unit = { t ->
                    var n = toNum(t); if (field == "p" && n != null) n = n.coerceIn(0.0, 100.0)
                    val w = ov(); when (field) { "max" -> w.max = n; "min" -> w.min = n; else -> w.p = n }
                    if (w.k == null && w.max == null && w.min == null && w.p == null) S.wov.remove(key)
                    vm.commit(true)
                }
                listOf(Triple("max", v.max, o?.max), Triple("min", v.min, o?.min), Triple("p", v.p, o?.p)).forEach { (f, cur, ed) ->
                    Box(Modifier.width(nW)) { TextIn(cur?.roundToInt()?.toString() ?: "", "", focusers, "wx-$i-$f", numeric = true, live = false, center = true, edited = ed != null, boxed = true, onCommit = setN(f)) }
                }
                RBtn("اصلي", null, small = true, enabled = o != null && (o.k != null || o.max != null || o.min != null || o.p != null)) { S.wov.remove(key); vm.commit(true) }
            }
        }
    }
}
