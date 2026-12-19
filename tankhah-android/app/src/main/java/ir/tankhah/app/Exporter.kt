package ir.tankhah.app

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import android.media.ExifInterface
import android.net.Uri
import android.text.TextPaint
import android.text.TextUtils
import androidx.core.content.FileProvider
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream

fun receiptsDir(ctx: Context) = File(ctx.filesDir, "receipts").apply { mkdirs() }
fun receiptFile(ctx: Context, name: String) = File(receiptsDir(ctx), name)

fun typeName(t: Txn) = if (t.type == DEPOSIT) "واریز / شارژ" else "هزینه"
fun sourceName(t: Txn) = when (t.source) { SRC_SMS -> "پیامک"; SRC_VOICE -> "صوتی"; else -> "دستی" }

object Exporter {
    private fun outDir(ctx: Context) = File(ctx.cacheDir, "exports").apply { mkdirs(); listFiles()?.forEach { it.delete() } }

    private fun stamp() = Money.latinDigits(Jalali.date(System.currentTimeMillis())).replace('/', '-')

    /** Oldest first, with a running balance. */
    private fun withBalance(list: List<Txn>, opening: Long): List<Pair<Txn, Long>> {
        var b = opening
        return list.sortedWith(compareBy<Txn> { it.date }.thenBy { it.id }).map { t ->
            b += if (t.type == DEPOSIT) t.amount else -t.amount
            t to b
        }
    }

    fun excel(ctx: Context, list: List<Txn>, opening: Long, period: String): File {
        val f = File(outDir(ctx), "tankhah-${stamp()}.xlsx")
        val rows = mutableListOf<Xlsx.Row>()
        val head = listOf("ردیف", "تاریخ", "نوع", "شرح", "دسته", "واریز (تومان)", "هزینه (تومان)", "مانده (تومان)", "منبع", "رسید", "توضیحات")
        rows += Xlsx.Row(head.map { Xlsx.Cell.Text(it) }, header = true)
        var dep = 0L
        var exp = 0L
        withBalance(list, opening).forEachIndexed { i, (t, bal) ->
            if (t.type == DEPOSIT) dep += t.amount else exp += t.amount
            rows += Xlsx.Row(
                listOf(
                    Xlsx.Cell.Num(i + 1L), Xlsx.Cell.Text(Jalali.dateTime(t.date)), Xlsx.Cell.Text(typeName(t)),
                    Xlsx.Cell.Text(t.title.ifBlank { "—" } + if (t.incomplete) " (ناقص)" else ""), Xlsx.Cell.Text(t.category),
                    if (t.type == DEPOSIT) Xlsx.Cell.Num(t.amount) else Xlsx.Cell.Text(""),
                    if (t.type == EXPENSE) Xlsx.Cell.Num(t.amount) else Xlsx.Cell.Text(""),
                    Xlsx.Cell.Num(bal), Xlsx.Cell.Text(sourceName(t)),
                    Xlsx.Cell.Text(if (t.image != null) "دارد" else "ندارد"), Xlsx.Cell.Text(t.note),
                )
            )
        }
        val closing = opening + dep - exp
        rows += Xlsx.Row(
            listOf(
                Xlsx.Cell.Text(""), Xlsx.Cell.Text(period), Xlsx.Cell.Text("جمع"), Xlsx.Cell.Text("مانده ابتدای دوره: " + Money.group(opening)),
                Xlsx.Cell.Text(""), Xlsx.Cell.Num(dep), Xlsx.Cell.Num(exp), Xlsx.Cell.Num(closing),
                Xlsx.Cell.Text(if (closing < 0) "کسری" else ""), Xlsx.Cell.Text(""), Xlsx.Cell.Text(""),
            ), header = true
        )
        f.outputStream().use { Xlsx.write(it, "تنخواه", listOf(6, 17, 12, 34, 14, 15, 15, 15, 8, 7, 30), rows) }
        return f
    }

    fun pdf(ctx: Context, list: List<Txn>, opening: Long, period: String): File {
        val f = File(outDir(ctx), "tankhah-${stamp()}.pdf")
        val doc = PdfDocument()
        val W = 595
        val H = 842
        val M = 32f
        val ink = TextPaint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#14202B"); textSize = 9.5f }
        val bold = TextPaint(ink).apply { typeface = Typeface.DEFAULT_BOLD }
        val big = TextPaint(bold).apply { textSize = 16f }
        val soft = TextPaint(ink).apply { color = Color.parseColor("#5B6B78") }
        val red = TextPaint(bold).apply { color = Color.parseColor("#C62828") }
        val line = Paint().apply { color = Color.parseColor("#D5DDE2"); strokeWidth = 0.7f }
        val fill = Paint().apply { color = Color.parseColor("#E3EEF1") }
        // Right-to-left columns: x = right edge of each column; widths in points.
        val cols = listOf("#" to 22f, "تاریخ" to 62f, "شرح" to 170f, "دسته" to 62f, "واریز" to 62f, "هزینه" to 62f, "مانده" to 66f, "رسید" to 25f)
        var pageNo = 0
        var page: PdfDocument.Page? = null
        var c: Canvas? = null
        var y = 0f

        fun text(s: String, right: Float, width: Float, base: Float, p: TextPaint) {
            val t = TextUtils.ellipsize(s, p, width - 4, TextUtils.TruncateAt.END).toString()
            p.textAlign = Paint.Align.RIGHT
            c!!.drawText(t, right - 2, base, p)
        }

        fun header() {
            var x = W - M
            c!!.drawRect(M, y, W - M, y + 18, fill)
            for ((name, w) in cols) { text(name, x, w, y + 12.5f, bold); x -= w }
            y += 18
        }

        fun newPage() {
            page?.let { doc.finishPage(it) }
            pageNo++
            page = doc.startPage(PdfDocument.PageInfo.Builder(W, H, pageNo).create())
            c = page!!.canvas
            y = M
            text("صفحه " + Money.faDigits(pageNo.toString()), M + 60, 60f, H - 16f, soft)
        }

        newPage()
        val holder = Prefs(ctx).holder
        text("گزارش تنخواه گردان" + if (holder.isNotBlank()) " — $holder" else "", W - M, W - 2 * M, y + 16, big)
        y += 26
        text("دوره: $period    تاریخ تهیه: ${Money.faDigits(Jalali.dateTime(System.currentTimeMillis()))}", W - M, W - 2 * M, y + 10, soft)
        y += 20
        val dep = list.filter { it.type == DEPOSIT }.sumOf { it.amount }
        val exp = list.filter { it.type == EXPENSE }.sumOf { it.amount }
        val closing = opening + dep - exp
        val summary = listOf(
            "مانده ابتدای دوره" to Money.toman(opening), "جمع واریز" to Money.toman(dep),
            "جمع هزینه" to Money.toman(exp), (if (closing < 0) "کسری" else "مانده پایان دوره") to Money.toman(kotlin.math.abs(closing)),
        )
        var sx = W - M
        val sw = (W - 2 * M) / 4
        for ((k, v) in summary) {
            c!!.drawRoundRect(RectF(sx - sw + 3, y, sx - 3, y + 38), 6f, 6f, fill)
            text(k, sx - 4, sw - 8, y + 14, soft)
            text(v, sx - 4, sw - 8, y + 30, if (k == "کسری") red else bold)
            sx -= sw
        }
        y += 50
        header()
        val rows = withBalance(list, opening)
        val withImages = mutableListOf<Pair<Int, Txn>>()
        rows.forEachIndexed { i, (t, bal) ->
            if (y > H - M - 30) { newPage(); header() }
            var x = W - M
            val cells = listOf(
                Money.faDigits((i + 1).toString()), Money.faDigits(Jalali.date(t.date)),
                t.title.ifBlank { "—" } + if (t.incomplete) " (ناقص)" else "", t.category,
                if (t.type == DEPOSIT) Money.group(t.amount) else "", if (t.type == EXPENSE) Money.group(t.amount) else "",
                Money.group(bal), if (t.image != null) "✓" else "",
            )
            for ((k, s) in cells.withIndex()) {
                val w = cols[k].second
                text(s, x, w, y + 12, if (k == 6 && bal < 0) red else ink)
                x -= w
            }
            y += 17
            c!!.drawLine(M, y, W - M, y, line)
            if (t.image != null) withImages += (i + 1) to t
        }
        // Receipt photos, two per page.
        var slot = 2
        for ((n, t) in withImages) {
            val file = receiptFile(ctx, t.image!!)
            val bmp = loadScaled(file, 1400) ?: continue
            if (slot == 2) { newPage(); slot = 0 }
            val top = M + slot * ((H - 2 * M) / 2)
            text("رسید ردیف ${Money.faDigits(n.toString())} — ${t.title.ifBlank { "بدون شرح" }} — ${Money.toman(t.amount)} — ${Money.faDigits(Jalali.date(t.date))}", W - M, W - 2 * M, top + 12, bold)
            val boxW = W - 2 * M
            val boxH = (H - 2 * M) / 2 - 30
            val s = minOf(boxW / bmp.width, boxH / bmp.height)
            val dw = bmp.width * s
            val dh = bmp.height * s
            val left = M + (boxW - dw) / 2
            c!!.drawBitmap(bmp, null, RectF(left, top + 20, left + dw, top + 20 + dh), Paint(Paint.FILTER_BITMAP_FLAG))
            bmp.recycle()
            slot++
        }
        page?.let { doc.finishPage(it) }
        f.outputStream().use { doc.writeTo(it) }
        doc.close()
        return f
    }

    fun loadScaled(file: File, maxSide: Int): Bitmap? {
        if (!file.exists()) return null
        val o = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(file.path, o)
        var sample = 1
        while (maxOf(o.outWidth, o.outHeight) / (sample * 2) >= maxSide) sample *= 2
        val bmp = BitmapFactory.decodeFile(file.path, BitmapFactory.Options().apply { inSampleSize = sample }) ?: return null
        val deg = try {
            when (ExifInterface(file.path).getAttributeInt(ExifInterface.TAG_ORIENTATION, 1)) {
                ExifInterface.ORIENTATION_ROTATE_90 -> 90f
                ExifInterface.ORIENTATION_ROTATE_180 -> 180f
                ExifInterface.ORIENTATION_ROTATE_270 -> 270f
                else -> 0f
            }
        } catch (e: Exception) { 0f }
        if (deg == 0f) return bmp
        val r = Bitmap.createBitmap(bmp, 0, 0, bmp.width, bmp.height, Matrix().apply { postRotate(deg) }, true)
        if (r != bmp) bmp.recycle()
        return r
    }

    fun share(ctx: Context, f: File, mime: String) {
        val uri: Uri = FileProvider.getUriForFile(ctx, ctx.packageName + ".files", f)
        val send = Intent(Intent.ACTION_SEND).apply {
            type = mime
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        ctx.startActivity(Intent.createChooser(send, "ارسال یا ذخیره فایل").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    // ---- Backup: one .zip with data.json and the receipt photos ----

    fun backup(ctx: Context): File {
        val f = File(outDir(ctx), "tankhah-backup-${stamp()}.zip")
        val arr = JSONArray()
        for (t in Db.get(ctx).all()) arr.put(
            JSONObject().put("type", t.type).put("amount", t.amount).put("title", t.title).put("category", t.category)
                .put("note", t.note).put("date", t.date).put("image", t.image ?: JSONObject.NULL).put("source", t.source)
                .put("sms", t.sms ?: JSONObject.NULL).put("incomplete", t.incomplete)
        )
        ZipOutputStream(f.outputStream()).use { z ->
            z.putNextEntry(ZipEntry("data.json")); z.write(JSONObject().put("v", 1).put("items", arr).toString().toByteArray()); z.closeEntry()
            receiptsDir(ctx).listFiles()?.forEach { img ->
                z.putNextEntry(ZipEntry("receipts/" + img.name)); img.inputStream().use { it.copyTo(z) }; z.closeEntry()
            }
        }
        return f
    }

    /** Replaces all data with the backup's. Returns the number of rows. */
    fun restore(ctx: Context, uri: Uri): Int {
        var json: String? = null
        val tmp = File(ctx.cacheDir, "restore").apply { deleteRecursively(); mkdirs() }
        ctx.contentResolver.openInputStream(uri)!!.use { input ->
            ZipInputStream(input).use { z ->
                while (true) {
                    val e = z.nextEntry ?: break
                    val name = e.name
                    if (name == "data.json") json = z.readBytes().toString(Charsets.UTF_8)
                    else if (name.startsWith("receipts/") && !name.contains("..") && !e.isDirectory) {
                        File(tmp, name.removePrefix("receipts/")).outputStream().use { z.copyTo(it) }
                    }
                }
            }
        }
        val items = JSONObject(json ?: error("فایل پشتیبان معتبر نیست")).getJSONArray("items")
        val list = (0 until items.length()).map { i ->
            val o = items.getJSONObject(i)
            Txn(
                type = o.getInt("type"), amount = o.getLong("amount"), title = o.optString("title"),
                category = o.optString("category"), note = o.optString("note"), date = o.getLong("date"),
                image = if (o.isNull("image")) null else o.getString("image"), source = o.optInt("source"),
                sms = if (o.isNull("sms")) null else o.getString("sms"), incomplete = o.optBoolean("incomplete"),
            )
        }
        Db.get(ctx).replaceAll(list)
        tmp.listFiles()?.forEach { it.copyTo(receiptFile(ctx, it.name), overwrite = true) }
        tmp.deleteRecursively()
        return list.size
    }
}
