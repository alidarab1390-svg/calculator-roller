@file:OptIn(ExperimentalMaterial3Api::class)

package ir.tankhah.app

import android.Manifest
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.speech.RecognizerIntent
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.ContentPaste
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Image
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.PhotoCamera
import androidx.compose.material.icons.automirrored.filled.ReceiptLong
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Sms
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.core.content.FileProvider
import coil.compose.AsyncImage
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File
import java.util.UUID

val Teal = Color(0xFF0F4C5C)
val Gold = Color(0xFFFFD166)
val Red = Color(0xFFC62828)
val Green = Color(0xFF2E7D32)
val Orange = Color(0xFFB45309)
val Soft = Color(0xFF5B6B78)

val CATEGORIES = listOf("پذیرایی", "ایاب و ذهاب", "لوازم اداری", "سوخت", "تعمیرات", "پست و ارسال", "خرید", "شارژ تنخواه", "سایر")

object Category {
    private val words = listOf(
        "پذیرایی" to listOf("ناهار", "نهار", "شام", "صبحانه", "چای", "قهوه", "شیرینی", "میوه", "آب معدنی", "پذیرایی", "غذا", "کیک"),
        "ایاب و ذهاب" to listOf("تاکسی", "اسنپ", "تپسی", "آژانس", "مترو", "اتوبوس", "کرایه", "بلیط"),
        "سوخت" to listOf("بنزین", "گازوئیل", "سوخت", "کارواش", "پارکینگ", "عوارض"),
        "لوازم اداری" to listOf("کاغذ", "خودکار", "کارتریج", "پرینت", "کپی", "تحریر", "زونکن", "لوازم اداری"),
        "تعمیرات" to listOf("تعمیر", "سرویس", "لوله", "نصب", "قطعه"),
        "پست و ارسال" to listOf("پست", "ارسال", "باربری", "پیک"),
        "شارژ تنخواه" to listOf("واریز", "شارژ تنخواه", "شارژ کارت"),
    )

    fun guess(text: String): String = words.firstOrNull { (_, ws) -> ws.any { text.contains(it) } }?.first ?: ""
}

private val depositWords = listOf("واریز", "شارژ تنخواه", "شارژ کارت", "دریافت تنخواه", "دریافتی")

/** "ناهار جلسه دویست هزار تومان" -> an expense of 250,000 with title "ناهار جلسه". */
fun txnFromVoice(text: String): Txn {
    val sp = Money.fromSpeech(text)
    val dep = depositWords.any { text.contains(it) }
    var title = sp.rest.replace(Regex("^(هزینه|بابت|برای|ثبت)\\s+"), "").trim()
    if (dep && title.isBlank()) title = "شارژ تنخواه"
    val amount = sp.amount ?: 0
    return Txn(
        type = if (dep) DEPOSIT else EXPENSE, amount = amount, title = title,
        category = if (dep) "شارژ تنخواه" else Category.guess(text), source = SRC_VOICE,
        note = "گفته شده: $text", incomplete = amount == 0L || title.isBlank(),
    )
}

fun voiceIntent(prompt: String) = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
    putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
    putExtra(RecognizerIntent.EXTRA_LANGUAGE, "fa-IR")
    putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "fa-IR")
    putExtra(RecognizerIntent.EXTRA_PROMPT, prompt)
}

fun noVoice(ctx: Context) = Toast.makeText(
    ctx, "سرویس تبدیل گفتار به متن روی گوشی پیدا نشد. «Google» یا «گفتار Google» را نصب یا فعال کنید.", Toast.LENGTH_LONG
).show()

/** Shrinks a photo to at most 1600 px and stores it with the receipts. Returns its file name. */
fun storeReceipt(ctx: Context, src: File): String? {
    val bmp = Exporter.loadScaled(src, 1600) ?: return null
    val name = UUID.randomUUID().toString() + ".jpg"
    receiptFile(ctx, name).outputStream().use { bmp.compress(Bitmap.CompressFormat.JPEG, 82, it) }
    bmp.recycle()
    return name
}

fun storeReceipt(ctx: Context, uri: Uri): String? {
    val tmp = File(ctx.cacheDir, "pick.tmp")
    ctx.contentResolver.openInputStream(uri)?.use { i -> tmp.outputStream().use { i.copyTo(it) } } ?: return null
    return storeReceipt(ctx, tmp).also { tmp.delete() }
}

sealed interface Screen {
    data object Home : Screen
    data class Edit(val id: Long, val type: Int, val photo: Boolean, val voice: Boolean = false) : Screen
    data object Settings : Screen
}

class MainActivity : ComponentActivity() {
    private val action = mutableStateOf<String?>(null)
    private val shared = mutableStateOf<String?>(null)
    private val version = mutableIntStateOf(0)
    private val listener: () -> Unit = { runOnUiThread { version.intValue++ } }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (savedInstanceState == null) take(intent)
        Store.listeners += listener
        setContent { App(version.intValue, action, shared) }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        take(intent)
    }

    private fun take(i: Intent?) {
        action.value = i?.getStringExtra(EXTRA_ACTION)
        i?.removeExtra(EXTRA_ACTION)
        if (i?.action == Intent.ACTION_SEND) {
            shared.value = i.getStringExtra(Intent.EXTRA_TEXT)?.takeIf { it.isNotBlank() }
            i.removeExtra(Intent.EXTRA_TEXT)
        }
    }

    override fun onResume() {
        super.onResume()
        version.intValue++
    }

    override fun onDestroy() {
        Store.listeners -= listener
        super.onDestroy()
    }
}

@Composable
fun Themed(content: @Composable () -> Unit) {
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
        MaterialTheme(
            colorScheme = lightColorScheme(
                primary = Teal, onPrimary = Color.White, primaryContainer = Color(0xFFD5E8EC),
                onPrimaryContainer = Teal, secondaryContainer = Color(0xFFFFEDC2), onSecondaryContainer = Color(0xFF3D2E00),
                background = Color(0xFFF4F6F8), surface = Color.White, error = Red,
            ),
            content = content,
        )
    }
}

@Composable
fun App(version: Int, action: MutableState<String?>, shared: MutableState<String?>) {
    val ctx = LocalContext.current
    var screen by remember { mutableStateOf<Screen>(Screen.Home) }
    val snack = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()

    val voice = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        val text = r.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()
        if (r.resultCode == Activity.RESULT_OK && !text.isNullOrBlank()) {
            val t = txnFromVoice(text)
            val id = Db.get(ctx).save(t)
            Store.changed(ctx)
            val msg = (if (t.type == DEPOSIT) "واریز " else "هزینه ") +
                (if (t.amount > 0) Money.toman(t.amount) else "بدون مبلغ") + " ثبت شد" +
                if (t.incomplete) " — بعداً تکمیل کنید" else ""
            scope.launch {
                val res = snack.showSnackbar(msg, actionLabel = "ویرایش", duration = SnackbarDuration.Long)
                if (res == SnackbarResult.ActionPerformed) screen = Screen.Edit(id, t.type, false)
            }
        }
    }
    val startVoice = {
        try { voice.launch(voiceIntent("مثلاً: ناهار جلسه دویست هزار تومان")) } catch (e: ActivityNotFoundException) { noVoice(ctx) }
    }

    // A bank SMS (or any note) that the person shared into the app or pasted.
    val takeText: (String) -> Unit = { text ->
        val r = SmsImport.fromText(ctx, text)
        Store.changed(ctx)
        val t = r.txn
        if (!r.bank) {
            screen = Screen.Edit(r.id, t?.type ?: EXPENSE, false)
        } else {
            screen = Screen.Home
            val msg = when {
                r.again -> "این پیامک قبلاً ثبت شده بود"
                t == null -> "پیامک ثبت شد"
                else -> (if (t.type == DEPOSIT) "واریز " else "هزینه ") + Money.toman(t.amount) + " از پیامک ثبت شد"
            }
            scope.launch {
                val res = snack.showSnackbar(msg, actionLabel = "ویرایش", duration = SnackbarDuration.Long)
                if (res == SnackbarResult.ActionPerformed && t != null) screen = Screen.Edit(t.id, t.type, false)
            }
        }
    }
    LaunchedEffect(shared.value) {
        shared.value?.let { takeText(it) }
        shared.value = null
    }

    LaunchedEffect(action.value) {
        when (action.value) {
            ACT_EXPENSE -> screen = Screen.Edit(0, EXPENSE, false)
            ACT_PHOTO -> screen = Screen.Edit(0, EXPENSE, true)
            ACT_DEPOSIT -> screen = Screen.Edit(0, DEPOSIT, false)
            ACT_VOICE -> { screen = Screen.Home; startVoice() }
            ACT_OPEN -> screen = Screen.Home
        }
        action.value = null
    }

    Themed {
        BackHandler(enabled = screen != Screen.Home) { screen = Screen.Home }
        when (val s = screen) {
            Screen.Home -> HomeScreen(
                version, snack,
                onEdit = { id, type, photo -> screen = Screen.Edit(id, type, photo) },
                onSettings = { screen = Screen.Settings },
                onVoice = startVoice,
                onPaste = {
                    val cm = ctx.getSystemService(Context.CLIPBOARD_SERVICE) as android.content.ClipboardManager
                    val text = cm.primaryClip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.coerceToText(ctx)?.toString()
                    if (text.isNullOrBlank()) Toast.makeText(ctx, "اول متن پیامک بانک را کپی کنید", Toast.LENGTH_LONG).show()
                    else takeText(text)
                },
            )
            is Screen.Edit -> EditScreen(s.id, s.type, s.photo) { screen = Screen.Home }
            Screen.Settings -> SettingsScreen(version) { screen = Screen.Home }
        }
    }
}

// ---------------------------------------------------------------- Home

@Composable
fun HomeScreen(
    version: Int,
    snack: SnackbarHostState,
    onEdit: (Long, Int, Boolean) -> Unit,
    onSettings: () -> Unit,
    onVoice: () -> Unit,
    onPaste: () -> Unit,
) {
    val ctx = LocalContext.current
    val db = Db.get(ctx)
    val prefs = remember { Prefs(ctx) }
    val totals = remember(version) { db.totals() }
    val all = remember(version) { db.all() }
    val month = remember(version) { Jalali.monthRange(System.currentTimeMillis()) }
    var filter by rememberSaveable { mutableIntStateOf(0) }
    var query by rememberSaveable { mutableStateOf("") }
    var showExport by remember { mutableStateOf(false) }

    val filters = listOf("همه", "هزینه‌ها", "واریزها", "ناقص", "این ماه", "بدون رسید")
    val q = Money.latinDigits(query.trim())
    val shown = all.filter {
        when (filter) {
            1 -> it.type == EXPENSE
            2 -> it.type == DEPOSIT
            3 -> it.incomplete
            4 -> it.date >= month[0] && it.date < month[1]
            5 -> it.type == EXPENSE && it.image == null
            else -> true
        }
    }.filter {
        q.isEmpty() || it.title.contains(q) || it.note.contains(q) || it.category.contains(q) ||
            it.amount.toString().contains(q.filter { c -> c.isDigit() }.ifEmpty { "\u0000" })
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("تنخواه گردان", fontWeight = FontWeight.Bold) },
                actions = {
                    IconButton(onClick = onPaste) { Icon(Icons.Default.ContentPaste, "چسباندن پیامک بانک") }
                    IconButton(onClick = { showExport = true }) { Icon(Icons.Default.Share, "خروجی اکسل و پی‌دی‌اف") }
                    IconButton(onClick = onSettings) { Icon(Icons.Default.Settings, "تنظیمات") }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Teal, titleContentColor = Color.White, actionIconContentColor = Color.White),
            )
        },
        snackbarHost = { SnackbarHost(snack) },
        bottomBar = {
            Surface(shadowElevation = 8.dp) {
                Row(
                    Modifier.fillMaxWidth().navigationBarsPadding().padding(horizontal = 12.dp, vertical = 10.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically,
                ) {
                    Button(
                        onClick = { onEdit(0, EXPENSE, false) }, modifier = Modifier.weight(1f).height(52.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = Gold, contentColor = Color(0xFF14202B)),
                    ) {
                        Icon(Icons.Default.Add, null); Spacer(Modifier.width(4.dp)); Text("ثبت هزینه", fontWeight = FontWeight.Bold, fontSize = 16.sp)
                    }
                    FilledTonalIconButton(onClick = { onEdit(0, EXPENSE, true) }, modifier = Modifier.size(52.dp)) { Icon(Icons.Default.PhotoCamera, "عکس رسید") }
                    FilledTonalIconButton(onClick = onVoice, modifier = Modifier.size(52.dp)) { Icon(Icons.Default.Mic, "ثبت صوتی") }
                    OutlinedButton(onClick = { onEdit(0, DEPOSIT, false) }, modifier = Modifier.height(52.dp)) { Text("واریز") }
                }
            }
        },
    ) { pad ->
        LazyColumn(
            Modifier.fillMaxSize().padding(pad),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            item { SummaryCard(totals, prefs) { filter = it } }
            item {
                LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    items(filters.size) { i ->
                        FilterChip(selected = filter == i, onClick = { filter = i }, label = { Text(filters[i]) })
                    }
                }
            }
            item {
                OutlinedTextField(
                    value = query, onValueChange = { query = it }, modifier = Modifier.fillMaxWidth(),
                    singleLine = true, placeholder = { Text("جستجو در شرح، دسته یا مبلغ") }, shape = RoundedCornerShape(14.dp),
                )
            }
            if (shown.isEmpty()) item {
                Column(Modifier.fillMaxWidth().padding(32.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Icon(Icons.AutoMirrored.Filled.ReceiptLong, null, Modifier.size(48.dp), tint = Soft)
                    Spacer(Modifier.height(8.dp))
                    Text(if (all.isEmpty()) "هنوز چیزی ثبت نشده. اول مبلغ شارژ تنخواه را با «واریز» ثبت کنید." else "موردی پیدا نشد", color = Soft)
                }
            }
            items(shown, key = { it.id }) { t -> TxnRow(t) { onEdit(t.id, t.type, false) } }
        }
    }
    if (showExport) ExportDialog(all) { showExport = false }
}

@Composable
fun SummaryCard(t: Totals, prefs: Prefs, setFilter: (Int) -> Unit) {
    Card(colors = CardDefaults.cardColors(containerColor = Teal, contentColor = Color.White), shape = RoundedCornerShape(20.dp)) {
        Column(Modifier.fillMaxWidth().padding(18.dp)) {
            Text("مانده تنخواه", color = Color(0xFFCFE3E8), fontSize = 14.sp)
            Text(
                Money.toman(t.balance), fontSize = 30.sp, fontWeight = FontWeight.Bold,
                color = if (t.balance < 0) Color(0xFFFFB4A9) else Color.White, maxLines = 1,
            )
            if (t.deficit > 0) {
                Spacer(Modifier.height(6.dp))
                Surface(color = Color(0xFFFFDAD4), contentColor = Color(0xFF7A1A10), shape = RoundedCornerShape(10.dp)) {
                    Row(Modifier.fillMaxWidth().padding(10.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.Warning, null, Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("کسری تنخواه: " + Money.toman(t.deficit), fontWeight = FontWeight.Bold)
                    }
                }
            }
            Spacer(Modifier.height(12.dp))
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Stat("جمع واریز", t.deposits, Modifier.weight(1f))
                Stat("جمع هزینه", t.expenses, Modifier.weight(1f))
                Stat("هزینه این ماه", t.month, Modifier.weight(1f))
            }
            val notes = buildList {
                if (t.incomplete > 0) add(Triple(Money.group(t.incomplete.toLong()) + " ردیف ناقص (مبلغ یا شرح ندارد)", 3, true))
                if (t.noReceipt > 0) add(Triple(Money.group(t.noReceipt.toLong()) + " هزینه بدون عکس رسید", 5, false))
            }
            for ((text, f, warn) in notes) {
                Text(
                    text, color = if (warn) Gold else Color(0xFFCFE3E8), fontSize = 13.sp,
                    modifier = Modifier.padding(top = 8.dp).clickable { setFilter(f) },
                )
            }
            if (prefs.bankBalance >= 0) {
                val diff = prefs.bankBalance - t.balance
                Text(
                    "مانده طبق آخرین پیامک بانک: " + Money.toman(prefs.bankBalance) +
                        if (diff != 0L) "  (اختلاف با دفتر: " + Money.group(diff) + ")" else "  (برابر با دفتر)",
                    color = Color(0xFFCFE3E8), fontSize = 12.sp, modifier = Modifier.padding(top = 8.dp),
                )
            }
        }
    }
}

@Composable
fun Stat(label: String, value: Long, m: Modifier) {
    Column(m.clip(RoundedCornerShape(12.dp)).background(Color(0xFF1F6B7D)).padding(8.dp)) {
        Text(label, fontSize = 12.sp, color = Color(0xFFCFE3E8), maxLines = 1)
        Text(Money.group(value), fontSize = 15.sp, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
}

@Composable
fun TxnRow(t: Txn, onClick: () -> Unit) {
    val ctx = LocalContext.current
    Card(onClick = onClick, colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(14.dp)) {
        Row(Modifier.fillMaxWidth().padding(10.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier.size(46.dp).clip(RoundedCornerShape(10.dp))
                    .background(if (t.type == DEPOSIT) Color(0xFFDDF0DF) else Color(0xFFE3EEF1)),
                contentAlignment = Alignment.Center,
            ) {
                if (t.image != null) AsyncImage(
                    model = receiptFile(ctx, t.image), contentDescription = "رسید",
                    contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize(),
                ) else Icon(
                    if (t.type == DEPOSIT) Icons.Default.AccountBalanceWallet else if (t.source == SRC_SMS) Icons.Default.Sms else Icons.AutoMirrored.Filled.ReceiptLong,
                    null, tint = if (t.type == DEPOSIT) Green else Teal,
                )
            }
            Spacer(Modifier.width(10.dp))
            Column(Modifier.weight(1f)) {
                Text(
                    t.title.ifBlank { "بدون شرح" }, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis,
                    color = if (t.title.isBlank()) Soft else Color(0xFF14202B),
                )
                val meta = listOf(Money.faDigits(Jalali.date(t.date)), t.category, if (t.source != SRC_MANUAL) sourceName(t) else "")
                    .filter { it.isNotBlank() }.joinToString(" · ")
                Text(meta, fontSize = 12.sp, color = Soft, maxLines = 1, overflow = TextOverflow.Ellipsis)
                if (t.incomplete) Text("ناقص — بزنید و تکمیل کنید", fontSize = 12.sp, color = Orange, fontWeight = FontWeight.SemiBold)
            }
            Spacer(Modifier.width(8.dp))
            Text(
                if (t.amount == 0L) "؟" else (if (t.type == DEPOSIT) "+" else "−") + Money.group(t.amount),
                color = if (t.type == DEPOSIT) Green else Red, fontWeight = FontWeight.Bold, fontSize = 15.sp,
            )
        }
    }
}

@Composable
fun ExportDialog(all: List<Txn>, onClose: () -> Unit) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    var period by remember { mutableIntStateOf(0) }
    var busy by remember { mutableStateOf(false) }
    val now = System.currentTimeMillis()
    val periods = listOf("ماه جاری", "ماه قبل", "همه موارد")

    fun run(excel: Boolean) {
        val range = when (period) {
            0 -> Jalali.monthRange(now)
            1 -> Jalali.monthRange(now, -1)
            else -> longArrayOf(0, Long.MAX_VALUE)
        }
        val j = Jalali.of(range[0])
        val title = if (period == 2) "همه موارد" else Jalali.monthTitle(j[0], j[1])
        val list = all.filter { it.date >= range[0] && it.date < range[1] }
        val opening = all.filter { it.date < range[0] }.sumOf { if (it.type == DEPOSIT) it.amount else -it.amount }
        busy = true
        scope.launch {
            try {
                val f = withContext(Dispatchers.IO) {
                    if (excel) Exporter.excel(ctx, list, opening, Money.faDigits(title)) else Exporter.pdf(ctx, list, opening, Money.faDigits(title))
                }
                Exporter.share(
                    ctx, f, if (excel) "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" else "application/pdf"
                )
                onClose()
            } catch (e: Exception) {
                Toast.makeText(ctx, "خطا در ساخت فایل: " + e.message, Toast.LENGTH_LONG).show()
            } finally { busy = false }
        }
    }

    AlertDialog(
        onDismissRequest = onClose,
        title = { Text("خروجی گزارش") },
        text = {
            Column {
                periods.forEachIndexed { i, p ->
                    Row(Modifier.fillMaxWidth().clickable { period = i }, verticalAlignment = Alignment.CenterVertically) {
                        RadioButton(selected = period == i, onClick = { period = i }); Text(p)
                    }
                }
                if (busy) LinearProgressIndicator(Modifier.fillMaxWidth().padding(top = 8.dp))
                Text("پی‌دی‌اف شامل جدول، جمع‌ها، کسری و عکس رسیدهاست.", fontSize = 12.sp, color = Soft, modifier = Modifier.padding(top = 8.dp))
            }
        },
        confirmButton = { Button(onClick = { run(true) }, enabled = !busy) { Text("اکسل") } },
        dismissButton = { Button(onClick = { run(false) }, enabled = !busy) { Text("پی‌دی‌اف") } },
    )
}

// ---------------------------------------------------------------- Add / edit

@Composable
fun EditScreen(id: Long, type0: Int, autoPhoto: Boolean, onDone: () -> Unit) {
    val ctx = LocalContext.current
    val db = Db.get(ctx)
    val scope = rememberCoroutineScope()
    val orig = remember(id) { if (id != 0L) db.get(id) else null }
    val now = remember { System.currentTimeMillis() }
    var type by remember { mutableIntStateOf(orig?.type ?: type0) }
    var amount by remember {
        val s = orig?.amount?.takeIf { it > 0 }?.let { Money.group(it) } ?: ""
        mutableStateOf(TextFieldValue(s, TextRange(s.length)))
    }
    var title by remember { mutableStateOf(orig?.title ?: "") }
    var category by remember { mutableStateOf(orig?.category ?: if (type0 == DEPOSIT) "شارژ تنخواه" else "") }
    var note by remember { mutableStateOf(orig?.note ?: "") }
    var date by remember { mutableStateOf(Money.faDigits(Jalali.date(orig?.date ?: now))) }
    var image by remember { mutableStateOf(orig?.image) }
    var confirmDelete by remember { mutableStateOf(false) }
    var viewImage by remember { mutableStateOf(false) }
    var camPath by rememberSaveable { mutableStateOf<String?>(null) }
    var dictate by remember { mutableStateOf("") }

    fun setAmount(v: Long) { val s = Money.group(v); amount = TextFieldValue(s, TextRange(s.length)) }

    val takePic = rememberLauncherForActivityResult(ActivityResultContracts.TakePicture()) { ok ->
        val p = camPath
        if (ok && p != null) scope.launch { withContext(Dispatchers.IO) { storeReceipt(ctx, File(p)) }?.let { image = it } }
    }
    val pick = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        if (uri != null) scope.launch { withContext(Dispatchers.IO) { storeReceipt(ctx, uri) }?.let { image = it } }
    }
    val voice = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        val text = r.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()
        if (r.resultCode != Activity.RESULT_OK || text.isNullOrBlank()) return@rememberLauncherForActivityResult
        val sp = Money.fromSpeech(text)
        when (dictate) {
            "title" -> {
                if (sp.amount != null && (amount.text.isBlank() || Money.parseTyped(amount.text) == 0L)) setAmount(sp.amount)
                if (sp.rest.isNotBlank()) title = sp.rest
                if (category.isBlank()) category = Category.guess(text)
                if (depositWords.any { text.contains(it) }) type = DEPOSIT
            }
            "amount" -> sp.amount?.let { setAmount(it) }
            "note" -> note = (note + " " + text).trim()
        }
    }

    fun camera() {
        val f = File(File(ctx.cacheDir, "camera").apply { mkdirs() }, "shot-${System.currentTimeMillis()}.jpg")
        camPath = f.path
        try { takePic.launch(FileProvider.getUriForFile(ctx, ctx.packageName + ".files", f)) }
        catch (e: ActivityNotFoundException) { Toast.makeText(ctx, "برنامه دوربین پیدا نشد", Toast.LENGTH_LONG).show() }
    }

    fun listen(target: String) {
        dictate = target
        try { voice.launch(voiceIntent(if (target == "amount") "مبلغ را بگویید" else "بگویید")) } catch (e: ActivityNotFoundException) { noVoice(ctx) }
    }

    LaunchedEffect(Unit) { if (autoPhoto && orig == null) camera() }

    fun cancel() {
        if (image != null && image != orig?.image) receiptFile(ctx, image!!).delete()
        onDone()
    }

    fun save() {
        val amt = Money.parseTyped(amount.text) ?: 0L
        val when0 = orig?.date ?: now
        val d = Jalali.parse(date, when0) ?: when0
        val t = (orig ?: Txn(source = SRC_MANUAL)).copy(
            type = type, amount = amt, title = title.trim(), category = category, note = note.trim(), date = d,
            image = image, incomplete = amt == 0L || (type == EXPENSE && title.isBlank()),
        )
        if (orig?.image != null && orig.image != image) receiptFile(ctx, orig.image).delete()
        db.save(t)
        Store.changed(ctx)
        Toast.makeText(ctx, if (t.incomplete) "ذخیره شد (ناقص)" else "ذخیره شد", Toast.LENGTH_SHORT).show()
        onDone()
    }

    BackHandler { cancel() }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(if (orig == null) (if (type == DEPOSIT) "واریز / شارژ تنخواه" else "ثبت هزینه") else "ویرایش") },
                navigationIcon = { IconButton(onClick = { cancel() }) { Icon(Icons.AutoMirrored.Filled.ArrowForward, "بازگشت") } },
                actions = { if (orig != null) IconButton(onClick = { confirmDelete = true }) { Icon(Icons.Default.Delete, "حذف") } },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Teal, titleContentColor = Color.White, navigationIconContentColor = Color.White, actionIconContentColor = Color.White),
            )
        },
        bottomBar = {
            Surface(shadowElevation = 8.dp) {
                Button(
                    onClick = { save() }, modifier = Modifier.fillMaxWidth().navigationBarsPadding().imePadding().padding(12.dp).height(52.dp),
                ) { Text("ذخیره", fontSize = 17.sp, fontWeight = FontWeight.Bold) }
            }
        },
    ) { pad ->
        Column(
            Modifier.fillMaxSize().padding(pad).verticalScroll(rememberScrollState()).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                SegmentedButton(selected = type == EXPENSE, onClick = { type = EXPENSE }, shape = SegmentedButtonDefaults.itemShape(0, 2)) { Text("هزینه") }
                SegmentedButton(selected = type == DEPOSIT, onClick = { type = DEPOSIT; if (category.isBlank()) category = "شارژ تنخواه" }, shape = SegmentedButtonDefaults.itemShape(1, 2)) { Text("واریز / شارژ") }
            }
            OutlinedTextField(
                value = amount,
                onValueChange = { v ->
                    val n = Money.parseTyped(v.text)
                    val s = if (n == null) "" else Money.group(n)
                    amount = TextFieldValue(s, TextRange(s.length))
                },
                label = { Text("مبلغ (تومان)") }, singleLine = true, modifier = Modifier.fillMaxWidth(),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                textStyle = LocalTextStyle.current.copy(fontSize = 22.sp, fontWeight = FontWeight.Bold),
                trailingIcon = { IconButton(onClick = { listen("amount") }) { Icon(Icons.Default.Mic, "گفتن مبلغ") } },
            )
            OutlinedTextField(
                value = title, onValueChange = { title = it }, label = { Text("شرح (مثلاً ناهار جلسه)") },
                modifier = Modifier.fillMaxWidth(), singleLine = true,
                trailingIcon = { IconButton(onClick = { listen("title") }) { Icon(Icons.Default.Mic, "گفتن شرح و مبلغ") } },
            )
            Text("دسته", fontSize = 13.sp, color = Soft)
            LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                items(CATEGORIES) { c -> FilterChip(selected = category == c, onClick = { category = if (category == c) "" else c }, label = { Text(c) }) }
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                OutlinedTextField(value = date, onValueChange = { date = it }, label = { Text("تاریخ") }, singleLine = true, modifier = Modifier.weight(1f))
                TextButton(onClick = { date = Money.faDigits(Jalali.date(System.currentTimeMillis())) }) { Text("امروز") }
                TextButton(onClick = { date = Money.faDigits(Jalali.date(System.currentTimeMillis() - 86_400_000L)) }) { Text("دیروز") }
            }
            Text("عکس رسید / فاکتور", fontSize = 13.sp, color = Soft)
            val img = image
            if (img != null) {
                AsyncImage(
                    model = receiptFile(ctx, img), contentDescription = "عکس رسید", contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxWidth().height(220.dp).clip(RoundedCornerShape(14.dp)).clickable { viewImage = true },
                )
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilledTonalButton(onClick = { camera() }) { Icon(Icons.Default.PhotoCamera, null); Spacer(Modifier.width(4.dp)); Text("دوربین") }
                FilledTonalButton(onClick = { pick.launch("image/*") }) { Icon(Icons.Default.Image, null); Spacer(Modifier.width(4.dp)); Text("گالری") }
                if (img != null) TextButton(onClick = { if (img != orig?.image) receiptFile(ctx, img).delete(); image = null }) { Text("حذف عکس") }
            }
            OutlinedTextField(
                value = note, onValueChange = { note = it }, label = { Text("توضیحات") }, modifier = Modifier.fillMaxWidth(), minLines = 2,
                trailingIcon = { IconButton(onClick = { listen("note") }) { Icon(Icons.Default.Mic, "گفتن توضیحات") } },
            )
            orig?.sms?.let {
                Card(colors = CardDefaults.cardColors(containerColor = Color(0xFFEFF3F5))) {
                    Column(Modifier.padding(12.dp)) {
                        Text("متن پیامک بانک", fontSize = 12.sp, color = Soft)
                        Text(it, fontSize = 13.sp)
                    }
                }
            }
            Spacer(Modifier.height(24.dp))
        }
    }

    if (confirmDelete) AlertDialog(
        onDismissRequest = { confirmDelete = false },
        title = { Text("حذف این ردیف؟") },
        text = { Text("این ردیف و عکس رسیدش پاک می‌شود.") },
        confirmButton = {
            TextButton(onClick = {
                orig?.let { o -> o.image?.let { receiptFile(ctx, it).delete() }; db.delete(o.id) }
                if (image != null && image != orig?.image) receiptFile(ctx, image!!).delete()
                Store.changed(ctx); onDone()
            }) { Text("حذف", color = Red) }
        },
        dismissButton = { TextButton(onClick = { confirmDelete = false }) { Text("انصراف") } },
    )
    if (viewImage && image != null) Dialog(onDismissRequest = { viewImage = false }) {
        AsyncImage(
            model = receiptFile(ctx, image!!), contentDescription = "عکس رسید", contentScale = ContentScale.Fit,
            modifier = Modifier.fillMaxWidth().clickable { viewImage = false },
        )
    }
}

// ---------------------------------------------------------------- Settings

@Composable
fun SettingsScreen(version: Int, onDone: () -> Unit) {
    val ctx = LocalContext.current
    val prefs = remember { Prefs(ctx) }
    val scope = rememberCoroutineScope()
    var senders by remember { mutableStateOf(prefs.senders) }
    var auto by remember { mutableStateOf(prefs.smsAuto) }
    var rial by remember { mutableStateOf(prefs.smsInRial) }
    var holder by remember { mutableStateOf(prefs.holder) }
    var quick by remember { mutableStateOf(prefs.quickNotification) }
    var smsGranted by remember(version) { mutableStateOf(ctx.checkSelfPermission(Manifest.permission.RECEIVE_SMS) == android.content.pm.PackageManager.PERMISSION_GRANTED) }
    var confirmRestore by remember { mutableStateOf<Uri?>(null) }

    fun persist() {
        prefs.senders = senders; prefs.smsAuto = auto; prefs.smsInRial = rial; prefs.holder = holder; prefs.quickNotification = quick
    }

    val smsPerm = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { r ->
        smsGranted = r[Manifest.permission.RECEIVE_SMS] == true
        if (!smsGranted) Toast.makeText(ctx, "اجازه پیامک داده نشد. اگر گزینه غیرفعال بود، از «اطلاعات برنامه» ⋮ «اجازه تنظیمات محدود» را بزنید.", Toast.LENGTH_LONG).show()
    }
    val notifPerm = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        QuickNotification.update(ctx)
        if (!ok) Toast.makeText(ctx, "بدون اجازه اعلان، دسترسی سریع نشان داده نمی‌شود", Toast.LENGTH_LONG).show()
    }
    val restorePick = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri -> confirmRestore = uri }

    BackHandler { persist(); onDone() }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("تنظیمات") },
                navigationIcon = { IconButton(onClick = { persist(); onDone() }) { Icon(Icons.AutoMirrored.Filled.ArrowForward, "بازگشت") } },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Teal, titleContentColor = Color.White, navigationIconContentColor = Color.White),
            )
        },
    ) { pad ->
        Column(
            Modifier.fillMaxSize().padding(pad).verticalScroll(rememberScrollState()).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text("پیامک بانک تنخواه", fontWeight = FontWeight.Bold, fontSize = 17.sp)
            if (!BuildConfig.SMS_PERMISSION) {
                Text(
                    "این نسخه برای اینکه گوشی نصبش را مسدود نکند، اجازه خواندن پیامک ندارد. پیامک بانک را در برنامه پیامک نگه دارید، «اشتراک‌گذاری» را بزنید و «تنخواه» را انتخاب کنید؛ یا متن پیامک را کپی کنید و در صفحه اصلی دکمه «چسباندن» را بزنید. مبلغ، نوع و مانده خودکار خوانده می‌شود.",
                    fontSize = 13.sp, color = Soft,
                )
                SwitchRow("مبلغ پیامک‌ها به ریال است (تبدیل به تومان)", rial) { rial = it }
            } else {
            OutlinedTextField(
                value = senders, onValueChange = { senders = it },
                label = { Text("شماره یا پیش‌شماره فرستنده پیامک بانک") },
                supportingText = { Text("فقط پیامک‌هایی که فرستنده‌شان با این شماره شروع شود خوانده می‌شود. چند شماره را با ویرگول جدا کنید. مثال: 98700070") },
                modifier = Modifier.fillMaxWidth(),
            )
            SwitchRow("ثبت خودکار پیامک‌های جدید", auto) { auto = it }
            SwitchRow("مبلغ پیامک‌ها به ریال است (تبدیل به تومان)", rial) { rial = it }
            if (!smsGranted) {
                Button(onClick = { persist(); smsPerm.launch(arrayOf(Manifest.permission.RECEIVE_SMS, Manifest.permission.READ_SMS)) }, modifier = Modifier.fillMaxWidth()) {
                    Text("اجازه خواندن پیامک")
                }
                TextButton(onClick = {
                    ctx.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx.packageName)))
                }) { Text("باز کردن اطلاعات برنامه (اگر اجازه غیرفعال است)") }
            } else {
                Text("اجازه پیامک داده شده است.", color = Green, fontSize = 13.sp)
            }
            OutlinedButton(
                onClick = {
                    persist()
                    if (prefs.senders.isBlank()) { Toast.makeText(ctx, "اول شماره فرستنده را وارد کنید", Toast.LENGTH_LONG).show(); return@OutlinedButton }
                    scope.launch {
                        val (a, m) = withContext(Dispatchers.IO) { SmsImport.importInbox(ctx) }
                        Toast.makeText(ctx, "${Money.faDigits(a.toString())} ردیف جدید، ${Money.faDigits(m.toString())} ردیف تطبیق شد", Toast.LENGTH_LONG).show()
                    }
                },
                enabled = smsGranted, modifier = Modifier.fillMaxWidth(),
            ) { Text("خواندن پیامک‌های ۶۰ روز گذشته همین شماره") }
            }

            HorizontalDivider()
            Text("عمومی", fontWeight = FontWeight.Bold, fontSize = 17.sp)
            OutlinedTextField(value = holder, onValueChange = { holder = it }, label = { Text("نام تنخواه‌دار یا واحد (برای سربرگ گزارش)") }, singleLine = true, modifier = Modifier.fillMaxWidth())
            SwitchRow("اعلان دسترسی سریع (همیشه در نوار اعلان)", quick) {
                quick = it; prefs.quickNotification = it
                if (it && Build.VERSION.SDK_INT >= 33) notifPerm.launch(Manifest.permission.POST_NOTIFICATIONS) else QuickNotification.update(ctx)
            }

            HorizontalDivider()
            Text("پشتیبان", fontWeight = FontWeight.Bold, fontSize = 17.sp)
            Text("قبل از حذف یا نصب دوباره برنامه، پشتیبان بگیرید؛ همه ردیف‌ها و عکس رسیدها در یک فایل ذخیره می‌شود.", fontSize = 13.sp, color = Soft)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(onClick = {
                    scope.launch {
                        val f = withContext(Dispatchers.IO) { Exporter.backup(ctx) }
                        Exporter.share(ctx, f, "application/zip")
                    }
                }) { Text("گرفتن پشتیبان") }
                OutlinedButton(onClick = { restorePick.launch("*/*") }) { Text("بازگردانی") }
            }
            Spacer(Modifier.height(24.dp))
        }
    }

    confirmRestore?.let { uri ->
        AlertDialog(
            onDismissRequest = { confirmRestore = null },
            title = { Text("بازگردانی پشتیبان؟") },
            text = { Text("همه ردیف‌های فعلی با محتوای فایل پشتیبان جایگزین می‌شود.") },
            confirmButton = {
                TextButton(onClick = {
                    confirmRestore = null
                    scope.launch {
                        try {
                            val n = withContext(Dispatchers.IO) { Exporter.restore(ctx, uri) }
                            Store.changed(ctx)
                            Toast.makeText(ctx, Money.faDigits(n.toString()) + " ردیف بازگردانی شد", Toast.LENGTH_LONG).show()
                        } catch (e: Exception) {
                            Toast.makeText(ctx, "فایل پشتیبان خوانده نشد", Toast.LENGTH_LONG).show()
                        }
                    }
                }) { Text("جایگزین کن", color = Red) }
            },
            dismissButton = { TextButton(onClick = { confirmRestore = null }) { Text("انصراف") } },
        )
    }
}

@Composable
fun SwitchRow(label: String, value: Boolean, onChange: (Boolean) -> Unit) {
    Row(Modifier.fillMaxWidth().clickable { onChange(!value) }, verticalAlignment = Alignment.CenterVertically) {
        Text(label, Modifier.weight(1f))
        Switch(checked = value, onCheckedChange = onChange)
    }
}
