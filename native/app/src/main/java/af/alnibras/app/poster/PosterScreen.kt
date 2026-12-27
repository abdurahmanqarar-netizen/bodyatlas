package af.alnibras.app.poster

import android.Manifest
import android.app.DatePickerDialog
import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.calculatePan
import androidx.compose.foundation.gestures.calculateZoom
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.horizontalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.positionChanged
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLifecycleOwner
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.core.content.ContextCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import af.alnibras.app.R
import af.alnibras.app.common.BufferPool
import af.alnibras.app.common.Dates
import af.alnibras.app.common.RenderThread
import af.alnibras.app.ui.*
import kotlinx.coroutines.withContext
import java.io.File
import kotlin.math.min
import kotlin.math.roundToInt

private val TOOLS = listOf(
    Triple("design", "ډیزاین", NIcons.layout), Triple("text", "متن", NIcons.type), Triple("type", "خط", NIcons.palette),
    Triple("photo", "انځور", NIcons.image), Triple("logo", "لوګو", NIcons.badge), Triple("date", "نېټه", NIcons.calendar),
    Triple("size", "کچه", NIcons.crop)
)

@Composable
fun PosterScreen(vm: PosterVM, onBack: () -> Unit) {
    val ctx = LocalContext.current
    BackHandler {
        when {
            vm.colorPick != null -> vm.colorPick = null
            vm.out != null -> vm.out = null
            vm.projOpen -> vm.closeProjects()
            else -> onBack()
        }
    }
    val owner = LocalLifecycleOwner.current
    DisposableEffect(owner) {
        val o = LifecycleEventObserver { _, e -> if (e == Lifecycle.Event.ON_PAUSE) vm.onPause() }
        owner.lifecycle.addObserver(o); onDispose { owner.lifecycle.removeObserver(o) }
    }
    val pick0 = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { it?.let { u -> vm.pickPhoto(0, u) } }
    val pick1 = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { it?.let { u -> vm.pickPhoto(1, u) } }
    val pickLogo = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { it?.let { u -> vm.pickLogo(u) } }
    val img = PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
    val perm = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok -> vm.download(ok) }
    fun download() {
        if (Build.VERSION.SDK_INT < 29 && ContextCompat.checkSelfPermission(ctx, Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED)
            perm.launch(Manifest.permission.WRITE_EXTERNAL_STORAGE)
        else vm.download(true)
    }

    // live preview: redraw on every change, on the render thread, into the bitmap that is not on screen
    val pool = remember { BufferPool() }
    var preview by remember { mutableStateOf<ImageBitmap?>(null) }
    val ver = vm.ver
    LaunchedEffect(ver) {
        val snap = vm.s.snapshot()
        val z = vm.renderer.size(snap)
        val target = pool.pick(z[0], z[1])
        val rect = withContext(RenderThread) { synchronized(vm.renderer) { vm.renderer.render(snap, target) } }
        vm.logoRect = rect
        pool.shown = target
        preview = target.asImageBitmap()
    }

    Box(Modifier.fillMaxSize().editorBackground()) {
        Column(Modifier.fillMaxSize().imePadding()) {
            TopBar(vm, ::download)
            // stage
            BoxWithConstraints(Modifier.weight(1f).fillMaxWidth().padding(16.dp), contentAlignment = Alignment.Center) {
                val z = vm.renderer.size(vm.s)
                val k = min(maxWidth.value / z[0], maxHeight.value / z[1])
                val w = (z[0] * k).dp; val h = (z[1] * k).dp
                key(vm.s.size) {
                    Box(
                        Modifier.size(w, h)
                            .shadow(20.dp, RoundedCornerShape(12.dp))
                            .clip(RoundedCornerShape(12.dp))
                            .background(NC.deep)
                            .border(.5.dp, NC.hair, RoundedCornerShape(12.dp))
                            .pointerInput(vm.s.size) {
                                awaitEachGesture {
                                    val down = awaitFirstDown(requireUnconsumed = false)
                                    val sc = z[0].toFloat() / size.width
                                    if (!vm.dragStart(down.position.x * sc, down.position.y * sc)) return@awaitEachGesture
                                    down.consume()
                                    var pinching = false
                                    while (true) {
                                        val ev = awaitPointerEvent()
                                        val n = ev.changes.count { it.pressed }
                                        if (n == 0) break
                                        if (n >= 2) {
                                            if (!pinching) { pinching = true; vm.pinchBegin() }
                                            val zm = ev.calculateZoom()
                                            if (zm != 1f) vm.dragZoom(zm)
                                        } else {
                                            pinching = false
                                            val p = ev.calculatePan()
                                            if (p.x != 0f || p.y != 0f) vm.dragPan(p.x * sc, p.y * sc)
                                        }
                                        ev.changes.forEach { if (it.positionChanged()) it.consume() }
                                    }
                                    vm.dragEnd()
                                }
                            }
                    ) {
                        preview?.let { Image(it, null, Modifier.fillMaxSize(), contentScale = ContentScale.FillBounds) }
                    }
                }
                vm.toast?.let { t ->
                    Box(Modifier.align(Alignment.BottomCenter).padding(bottom = 0.dp)) {
                        T(t, 13.sp, bold = true, align = TextAlign.Center, lineHeight = 21.sp, modifier = Modifier
                            .shadow(12.dp, RoundedCornerShape(14.dp)).clip(RoundedCornerShape(14.dp))
                            .background(Color(0xF00A4655)).border(.5.dp, NC.hair, RoundedCornerShape(14.dp))
                            .padding(horizontal = 14.dp, vertical = 8.dp))
                    }
                }
            }
            vm.tool?.let { Tray(vm, it, { pick0.launch(img) }, { pick1.launch(img) }, { pickLogo.launch(img) }) }
            BottomNav(vm)
        }
        vm.out?.let { OutSheet(vm, it) }
        if (vm.projOpen) ProjectsSheet(vm)
        vm.colorPick?.let { key -> ColorDialog(if (key == "hColor") vm.s.hColor else vm.s.eColor, { vm.colorPick = null }) { c -> vm.setColor(key, c); vm.colorPick = null } }
    }
}

@Composable
private fun TopBar(vm: PosterVM, download: () -> Unit) {
    Column(Modifier.fillMaxWidth().background(Color(0x8C003040))) {
        Row(
            Modifier.fillMaxWidth().statusBarsPadding().height(48.dp).padding(start = 16.dp, end = 8.dp),
            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Image(painterResource(R.drawable.nibras_logo), null, Modifier.height(30.dp))
                T("النبراس", 17.sp, bold = true)
            }
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Ghost("پروژې", NIcons.folder, { vm.openProjects() }, iconSize = 18.dp, bg = NC.row)
                IconCircle(NIcons.download, download)
            }
        }
        Hair()
    }
}

@Composable
private fun BottomNav(vm: PosterVM) {
    val sw = LocalConfiguration.current.screenWidthDp
    val itemW = maxOf(64f, (sw - 8f) / TOOLS.size).dp
    Column(Modifier.fillMaxWidth().background(Color(0x8C003040))) {
        Hair()
        Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(horizontal = 4.dp).navigationBarsPadding()) {
            TOOLS.forEach { (id, label, icon) ->
                val on = vm.tool == id
                val c = if (on) NC.flame else Color.White.copy(alpha = .66f)
                Column(
                    Modifier.width(itemW).heightIn(min = 54.dp).press({ vm.openTool(id) }).padding(top = 7.dp, bottom = 6.dp, start = 2.dp, end = 2.dp),
                    horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(2.dp, Alignment.CenterVertically)
                ) {
                    Icon(icon, null, tint = c, modifier = Modifier.size(25.dp))
                    T(label, 12.sp, bold = on, color = c, maxLines = 1)
                }
            }
        }
    }
}

@Composable
private fun Tray(vm: PosterVM, tool: String, pick0: () -> Unit, pick1: () -> Unit, pickLogo: () -> Unit) {
    val maxH = (LocalConfiguration.current.screenHeightDp * 0.38f).dp
    val shape = RoundedCornerShape(22.dp)
    val sc = rememberScrollState()
    LaunchedEffect(tool) { sc.scrollTo(0) }
    Column(
        Modifier.padding(start = 8.dp, end = 8.dp, bottom = 8.dp).fillMaxWidth().heightIn(max = maxH)
            .shadow(16.dp, shape).clip(shape)
            .background(Brush.verticalGradient(listOf(Color(0x12FFFFFF), Color(0x12FFFFFF))))
            .background(Color(0xE0094555))
            .border(.5.dp, NC.hair, shape)
    ) {
        Box(Modifier.fillMaxWidth().padding(top = 8.dp, bottom = 10.dp), contentAlignment = Alignment.Center) {
            Box(Modifier.size(36.dp, 5.dp).clip(RoundedCornerShape(3.dp)).background(Color.White.copy(alpha = .35f)))
        }
        Column(Modifier.verticalScroll(sc).padding(start = 16.dp, end = 16.dp, bottom = 16.dp)) {
            vm.ver // recompose panes on every change
            when (tool) {
                "design" -> DesignPane(vm)
                "text" -> TextPane(vm)
                "type" -> TypePane(vm)
                "photo" -> PhotoPane(vm, pick0, pick1)
                "logo" -> LogoPane(vm, pickLogo)
                "date" -> DatePane(vm)
                "size" -> SizePane(vm)
            }
        }
    }
}

private val TEMPLATES = listOf("classic" to "کلاسیک", "half" to "نیم پینل", "breaking" to "بېړنی", "banner" to "پټه", "flame" to "لمبه")

@Composable
private fun DesignPane(vm: PosterVM) = Pane {
    Item(first = true) {
        XLabel("ډیزاین")
        XSeg(TEMPLATES.map { it.second to null }, TEMPLATES.indexOfFirst { it.first == vm.s.template }, { vm.setTemplate(TEMPLATES[it].first) })
    }
    Item { ToggleRow("سینګار", vm.s.decor) { vm.toggleDecor() } }
    Item {
        Row(Modifier.fillMaxWidth().heightIn(min = 44.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
            T("وروستي تنظیمات په خپله ساتل کېږي", 13.sp, color = Color.White.copy(alpha = .7f))
            LinkBtn("تنظیمات بېرته اصلي ته") { vm.resetSettings() }
        }
    }
}

@Composable
private fun TextPane(vm: PosterVM) = Pane {
    Item(first = true) {
        XLabel("سرلیک")
        XInput(vm.s.headline, { vm.setHeadline(it) }, "د خبر سرلیک دلته ولیکئ…", multiline = true, bold = true)
        XHint("د رنګ لپاره کلمې په * * کې ولیکئ")
    }
    Item {
        XLabel("ځای")
        XInput(vm.s.place, { vm.setPlace(it) }, "کابل")
    }
}

@Composable
private fun TypePane(vm: PosterVM) = Pane {
    Item(first = true) {
        XLabel("د خط اندازه")
        Sizer(Dates.fa((vm.s.hScale * 100).roundToInt()) + "٪", NIcons.aDown, NIcons.aUp, vm.s.hScale > 0.5f + 1e-6f, vm.s.hScale < 1.8f - 1e-6f,
            { vm.setHScale(vm.s.hScale - 0.08f) }, { vm.setHScale(vm.s.hScale + 0.08f) }, { vm.setHScale(1f) })
    }
    Item {
        XLabel("د سرلیک رنګ")
        Swatches(vm.s.hColor, { vm.setColor("hColor", it) }, { vm.colorPick = "hColor" })
    }
    Item {
        XLabel("د ټینګار رنګ", "* * کلمې")
        Swatches(vm.s.eColor, { vm.setColor("eColor", it) }, { vm.colorPick = "eColor" })
    }
    Item { ToggleRow("تازه خبر تڼۍ", vm.s.tag) { vm.toggleTag() } }
}

@Composable
private fun PhotoPane(vm: PosterVM, pick0: () -> Unit, pick1: () -> Unit) = Pane {
    val two = vm.s.layout == 2
    Item(first = true) {
        XLabel("انځورونه")
        XSeg(listOf("یو انځور" to null, "دوه انځوره" to null), if (two) 1 else 0, { vm.setLayout(it + 1) }, cols = 2)
        if (two) XSeg(listOf("ښي-کیڼ" to null, "پورته-ښکته" to null), if (vm.s.split == "h") 0 else 1, { vm.setSplit(if (it == 0) "h" else "v") }, cols = 2)
    }
    Item { PhotoSlotUi(vm, 0, if (two) "لومړی انځور" else "انځور", if (two) (if (vm.s.split == "h") "ښي اړخ" else "پورته") else "", pick0) }
    if (two) Item { PhotoSlotUi(vm, 1, "دوهم انځور", if (vm.s.split == "h") "کیڼ اړخ" else "ښکته", pick1) }
    Item { XHint("په پوسټر کې انځور په ګوته کش کړئ؛ په دوو ګوتو یې لوی او کوچنی کړئ.") }
}

@Composable
private fun PhotoSlotUi(vm: PosterVM, i: Int, title: String, where: String, pick: () -> Unit) {
    val p = vm.s.photos[i]; val on = p.img != null
    XLabel(title, where.ifEmpty { null })
    UploadBox(NIcons.imagePlus, if (on) "انځور بدل کړه" else "انځور وټاکئ", p.name, on, pick)
    if (on) AdjustBox {
        XLabel("زووم", Dates.fa((p.zoom * 100).roundToInt()) + "٪")
        XRange(p.zoom * 100, 100f..300f) { vm.setZoom(i, it.roundToInt() / 100f) }
        XLabel("ځای")
        MovePad { dx, dy -> vm.nudge(i, dx, dy) }
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Ghost("بیا تنظیم", NIcons.reset, { vm.resetPhoto(i) }, Modifier.weight(1f), iconSize = 18.dp)
            Ghost("انځور لرې کړه", null, { vm.clearPhoto(i) }, Modifier.weight(1f))
        }
    }
}

@Composable
private fun LogoPane(vm: PosterVM, pickLogo: () -> Unit) = Pane {
    val on = vm.s.logo != null
    Item(first = true) {
        XLabel("لوګو", "اختیاري")
        UploadBox(NIcons.upload, if (on) "لوګو بدل کړه" else "لوګو وټاکئ", vm.s.logoName, on, pickLogo, small = true)
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Ghost("د النبراس لوګو", null, { vm.brandLogoUse() }, Modifier.weight(1f))
            if (on) Ghost("لوګو لرې کړه", null, { vm.clearLogo() }, Modifier.weight(1f))
        }
    }
    Item {
        XLabel("د لوګو اندازه")
        Sizer(Dates.fa((vm.s.logoScale * 100).roundToInt()) + "٪", NIcons.minus, NIcons.plus, vm.s.logoScale > 0.4f + 1e-6f, vm.s.logoScale < 2.5f - 1e-6f,
            { vm.setLogoScaleCommit(vm.s.logoScale - 0.1f) }, { vm.setLogoScaleCommit(vm.s.logoScale + 0.1f) }, { vm.setLogoScaleCommit(1f) })
        XRange(vm.s.logoScale * 100, 40f..250f) { vm.setLogoScaleCommit(it.roundToInt() / 100f) }
    }
    Item {
        XLabel("د لوګو ځای")
        MovePad { dx, dy -> vm.moveLogoStep(dx, dy) }
        Row(Modifier.fillMaxWidth()) { Ghost("بیا تنظیم", NIcons.reset, { vm.resetLogoPos() }, Modifier.weight(1f), iconSize = 18.dp) }
    }
    Item { XHint("په پوسټر کې لوګو په ګوته کش کړئ؛ په دوو ګوتو یې لوی او کوچنی کړئ.") }
}

@Composable
private fun DatePane(vm: PosterVM) {
    val ctx = LocalContext.current
    Pane {
        Item(first = true) { ToggleRow("نېټه وښیه", vm.s.dateOn) { vm.toggleDate() } }
        if (vm.s.dateOn) Item {
            XLabel("نېټه")
            val modes = listOf("solar" to "هجري لمريز", "greg" to "میلادي", "both" to "دواړه")
            XSeg(modes.map { it.second to null }, modes.indexOfFirst { it.first == vm.s.dateMode }, { vm.setDateMode(modes[it].first) })
            val d = vm.pickedDate()
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier.weight(1f).heightIn(min = 44.dp).clip(RoundedCornerShape(10.dp)).background(Color(0x2E000000))
                        .border(.5.dp, NC.hair, RoundedCornerShape(10.dp))
                        .clickable { DatePickerDialog(ctx, { _, y, m, dd -> vm.setDate(y, m + 1, dd) }, d[0], d[1] - 1, d[2]).show() }
                        .padding(horizontal = 14.dp, vertical = 10.dp),
                    contentAlignment = Alignment.CenterEnd
                ) {
                    Ltr {
                        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                            T(Dates.pad2(d[1]) + "/" + Dates.pad2(d[2]) + "/" + d[0], 17.sp, modifier = Modifier.weight(1f))
                            Icon(NIcons.calendar, null, tint = Color.White, modifier = Modifier.size(20.dp))
                        }
                    }
                }
                Ghost("نن", null, { vm.dateToday() })
            }
            XLabel("لاسي نېټه")
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                XInput(vm.s.dateManual, { vm.setDateManual(it) }, "نېټه پخپله ولیکئ", modifier = Modifier.weight(1f))
                Ghost("پاک", null, { vm.setDateManual("") })
            }
            XHint(vm.dateLine())
        }
    }
}

@Composable
private fun SizePane(vm: PosterVM) = Pane {
    Item(first = true) {
        XLabel("کچه")
        val sizes = listOf(Triple("square", "مربع", "1080×1080"), Triple("portrait", "عمودي", "1080×1350"), Triple("story", "سټوري", "1080×1920"))
        XSeg(sizes.map { it.second to it.third }, sizes.indexOfFirst { it.first == vm.s.size }, { vm.setSize(sizes[it].first) })
    }
}

// ---------- sheets ----------
@Composable
private fun Sheet(onClose: () -> Unit, content: @Composable ColumnScope.() -> Unit) {
    Box(
        Modifier.fillMaxSize().background(Color(0x8000141A)).clickable(interactionSource = remember { MutableInteractionSource() }, indication = null, onClick = onClose),
        contentAlignment = Alignment.BottomCenter
    ) {
        val shape = RoundedCornerShape(topStart = 22.dp, topEnd = 22.dp)
        Column(
            Modifier.widthIn(max = 560.dp).fillMaxWidth().heightIn(max = (LocalConfiguration.current.screenHeightDp * .88f).dp)
                .shadow(30.dp, shape).clip(shape).background(Color(0xF50A4655)).border(.5.dp, NC.hair, shape)
                .clickable(interactionSource = remember { MutableInteractionSource() }, indication = null) {}
                .verticalScroll(rememberScrollState())
                .navigationBarsPadding()
                .padding(start = 16.dp, end = 16.dp, bottom = 16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Box(Modifier.fillMaxWidth().padding(top = 8.dp), contentAlignment = Alignment.Center) {
                Box(Modifier.size(36.dp, 5.dp).clip(RoundedCornerShape(3.dp)).background(Color.White.copy(alpha = .35f)))
            }
            content()
        }
    }
}

@Composable
private fun OutSheet(vm: PosterVM, o: PosterVM.Out) = Sheet({ vm.out = null }) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
        T("ستاسو پوسټر", 17.sp, bold = true)
        IconCircle(NIcons.x, { vm.out = null }, plain = true)
    }
    T(o.status, 13.sp, color = Color.White.copy(alpha = .75f), align = TextAlign.Center, modifier = Modifier.fillMaxWidth())
    T(o.note, 14.sp, bold = true, align = TextAlign.Center, modifier = Modifier.fillMaxWidth(), lineHeight = 24.sp)
    val maxH = (LocalConfiguration.current.screenHeightDp * .52f).dp
    val bmp = remember(o) { o.bmp.asImageBitmap() }
    Image(bmp, null, Modifier.fillMaxWidth().heightIn(max = maxH).clip(RoundedCornerShape(12.dp)), contentScale = ContentScale.Fit)
    Row(Modifier.fillMaxWidth()) { Ghost("شریکول", NIcons.share, { vm.share(o.bmp) }, Modifier.weight(1f), iconSize = 18.dp) }
}

@Composable
private fun ProjectsSheet(vm: PosterVM) = Sheet({ vm.closeProjects() }) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
        T("پروژې", 17.sp, bold = true)
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Ghost("نوې", NIcons.plus, { vm.newProject() }, iconSize = 18.dp, bg = NC.row)
            IconCircle(NIcons.x, { vm.closeProjects() }, plain = true)
        }
    }
    XHint("پروژې یوازې په همدې مبایل کې ساتل کېږي. بې پنه پروژې د وروستي بدلون نه ۲۴ ساعته وروسته ړنګېږي.")
    val list = vm.projects
    list.forEach { p -> ProjectRow(vm, p) }
    if (list.isEmpty()) T("تر اوسه هېڅ پروژه نشته. پوسټر جوړ کړئ، په خپله خوندي کېږي.", 13.sp, color = Color.White.copy(alpha = .75f), align = TextAlign.Center, modifier = Modifier.fillMaxWidth())
}

@Composable
private fun ProjectRow(vm: PosterVM, p: ProjectStore.Meta) {
    val cur = p.id == vm.curId
    val shape = RoundedCornerShape(12.dp)
    Column(
        Modifier.fillMaxWidth().clip(shape).background(NC.row).border(.5.dp, if (cur) NC.flame else NC.hair, shape).padding(10.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
            val th = remember(p.updated) { af.alnibras.app.common.Media.decodeFile(vm.store.thumb(p.id), 256)?.asImageBitmap() }
            Box(Modifier.size(64.dp).clip(RoundedCornerShape(8.dp)).background(NC.navy)) {
                th?.let { Image(it, null, Modifier.fillMaxSize(), contentScale = ContentScale.Crop) }
            }
            Column(Modifier.weight(1f)) {
                T(headWords(p.headline), 15.sp, bold = true, maxLines = 1)
                T((if (cur) "اوسنۍ · " else "") + "خوندي شوې: " + whenText(p.updated), 13.sp, color = Color.White.copy(alpha = .72f))
                T(leftText(p), 13.sp, color = Color.White.copy(alpha = .72f))
            }
        }
        var armed by remember { mutableStateOf(false) }
        LaunchedEffect(armed) { if (armed) { kotlinx.coroutines.delay(3000); armed = false } }
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Ghost("پرانیزه", null, { vm.openProject(p.id) }, Modifier.weight(1f), fontSize = 14.sp)
            Ghost("تل لپاره وساته", NIcons.pin, { vm.setPinned(p.id, !p.pinned) }, Modifier.weight(1.4f), iconSize = 18.dp, fontSize = 14.sp, active = p.pinned)
            Ghost(if (armed) "ډاډه یاست؟" else "ړنګه", NIcons.trash, { if (!armed) armed = true else vm.deleteProject(p.id) }, Modifier.weight(1f), iconSize = 18.dp, fontSize = 14.sp)
        }
    }
}

private val MONTHS = listOf("جنوري", "فبروري", "مارچ", "اپرېل", "مۍ", "جون", "جولای", "اګست", "سپتمبر", "اکتوبر", "نومبر", "دسمبر")
private fun headWords(t: String): String {
    val w = t.replace("*", "").trim().split(Regex("\\s+")).filter { it.isNotEmpty() }
    if (w.isEmpty()) return "بې سرلیکه پوسټر"
    return w.take(6).joinToString(" ") + if (w.size > 6) "…" else ""
}
private fun whenText(ts: Long): String {
    val c = java.util.Calendar.getInstance().apply { timeInMillis = ts }
    val now = java.util.Calendar.getInstance()
    val hm = Dates.fa(Dates.pad2(c.get(java.util.Calendar.HOUR_OF_DAY)) + ":" + Dates.pad2(c.get(java.util.Calendar.MINUTE)))
    val same = c.get(java.util.Calendar.YEAR) == now.get(java.util.Calendar.YEAR) && c.get(java.util.Calendar.DAY_OF_YEAR) == now.get(java.util.Calendar.DAY_OF_YEAR)
    return if (same) "نن $hm" else Dates.fa(c.get(java.util.Calendar.DAY_OF_MONTH)) + " " + MONTHS[c.get(java.util.Calendar.MONTH)] + " " + hm
}
private fun leftText(p: ProjectStore.Meta): String {
    if (p.pinned) return "تل لپاره ساتل شوې"
    val ms = maxOf(0L, p.updated + ProjectStore.DAY - System.currentTimeMillis()); val h = ms / 3600000
    if (h >= 1) return Dates.fa(h) + " ساعته پاتې"
    return Dates.fa(maxOf(1L, ms / 60000)) + " دقیقې پاتې"
}

// ---------- custom color (the web's <input type=color>) ----------
@Composable
private fun ColorDialog(initial: String, onDismiss: () -> Unit, onPick: (String) -> Unit) {
    val start = remember { FloatArray(3).also { android.graphics.Color.colorToHSV(android.graphics.Color.parseColor(initial.ifEmpty { "#20B0C0" }), it) } }
    var hue by remember { mutableFloatStateOf(start[0]) }
    var sat by remember { mutableFloatStateOf(start[1]) }
    var v by remember { mutableFloatStateOf(start[2]) }
    val c = android.graphics.Color.HSVToColor(floatArrayOf(hue, sat, v))
    val hexS = String.format("#%06X", 0xFFFFFF and c)
    Dialog(onDismissRequest = onDismiss) {
        Rtl {
            Column(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(22.dp)).background(Color(0xFF0A4655)).border(.5.dp, NC.hair, RoundedCornerShape(22.dp)).padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                T("بل رنګ", 17.sp, bold = true)
                Box(Modifier.fillMaxWidth().height(56.dp).clip(RoundedCornerShape(12.dp)).background(Color(c))) {
                    Ltr { T(hexS, 15.sp, bold = true, color = if (v > .6f && sat < .5f) Color.Black else Color.White, modifier = Modifier.align(Alignment.Center)) }
                }
                @Composable
                fun bar(label: String, value: Float, range: ClosedFloatingPointRange<Float>, brush: Brush, set: (Float) -> Unit) {
                    XLabel(label)
                    Ltr {
                        Box(Modifier.fillMaxWidth().height(36.dp), contentAlignment = Alignment.Center) {
                            Box(Modifier.fillMaxWidth().height(14.dp).clip(RoundedCornerShape(7.dp)).background(brush))
                            Slider(value, set, valueRange = range, colors = SliderDefaults.colors(thumbColor = Color.White, activeTrackColor = Color.Transparent, inactiveTrackColor = Color.Transparent), modifier = Modifier.fillMaxWidth())
                        }
                    }
                }
                bar("رنګ", hue, 0f..360f, Brush.horizontalGradient((0..6).map { Color(android.graphics.Color.HSVToColor(floatArrayOf(it * 60f, 1f, 1f))) })) { hue = it }
                bar("تېزوالی", sat, 0f..1f, Brush.horizontalGradient(listOf(Color(android.graphics.Color.HSVToColor(floatArrayOf(hue, 0f, v))), Color(android.graphics.Color.HSVToColor(floatArrayOf(hue, 1f, v)))))) { sat = it }
                bar("روښنايي", v, 0f..1f, Brush.horizontalGradient(listOf(Color.Black, Color(android.graphics.Color.HSVToColor(floatArrayOf(hue, sat, 1f)))))) { v = it }
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Ghost("ټاکل", null, { onPick(hexS) }, Modifier.weight(1f), bg = NC.burnt)
                    Ghost("بندول", null, onDismiss, Modifier.weight(1f))
                }
            }
        }
    }
}

@Suppress("unused") private fun unusedFile(f: File) = f
