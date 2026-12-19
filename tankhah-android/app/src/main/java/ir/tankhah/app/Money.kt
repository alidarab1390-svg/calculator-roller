package ir.tankhah.app

/** Amounts are stored as whole Toman (Long). Pure Kotlin. */
object Money {
    private const val FA = "۰۱۲۳۴۵۶۷۸۹"
    private const val AR = "٠١٢٣٤٥٦٧٨٩"

    fun latinDigits(s: String): String {
        val b = StringBuilder(s.length)
        for (ch in s) {
            val i = FA.indexOf(ch).takeIf { it >= 0 } ?: AR.indexOf(ch)
            b.append(if (i >= 0) ('0' + i) else ch)
        }
        return b.toString()
    }

    fun faDigits(s: String): String {
        val b = StringBuilder(s.length)
        for (ch in s) b.append(if (ch in '0'..'9') FA[ch - '0'] else ch)
        return b.toString()
    }

    /** 1250000 -> "۱٬۲۵۰٬۰۰۰" */
    fun group(n: Long): String {
        val neg = n < 0
        val s = kotlin.math.abs(n).toString()
        val b = StringBuilder()
        for ((i, ch) in s.withIndex()) {
            if (i > 0 && (s.length - i) % 3 == 0) b.append('٬')
            b.append(ch)
        }
        return (if (neg) "−" else "") + faDigits(b.toString())
    }

    fun toman(n: Long) = group(n) + " تومان"

    /** Parses digits typed by a person: "1,250,000" / "۱٬۲۵۰٬۰۰۰" / "1.250.000". */
    fun parseTyped(s: String): Long? {
        val d = latinDigits(s).filter { it.isDigit() }
        if (d.isEmpty() || d.length > 15) return null
        return d.toLongOrNull()
    }

    private val small = mapOf(
        "صفر" to 0, "یک" to 1, "یه" to 1, "دو" to 2, "سه" to 3, "چهار" to 4, "پنج" to 5, "شش" to 6, "شیش" to 6,
        "هفت" to 7, "هشت" to 8, "نه" to 9, "ده" to 10, "یازده" to 11, "دوازده" to 12, "سیزده" to 13,
        "چهارده" to 14, "پانزده" to 15, "پونزده" to 15, "شانزده" to 16, "شونزده" to 16, "هفده" to 17, "هیفده" to 17,
        "هجده" to 18, "هیجده" to 18, "نوزده" to 19, "بیست" to 20, "سی" to 30, "چهل" to 40, "پنجاه" to 50,
        "شصت" to 60, "هفتاد" to 70, "هشتاد" to 80, "نود" to 90, "صد" to 100, "یکصد" to 100, "دویست" to 200,
        "سیصد" to 300, "چهارصد" to 400, "پانصد" to 500, "پونصد" to 500, "ششصد" to 600, "شیشصد" to 600,
        "هفتصد" to 700, "هشتصد" to 800, "نهصد" to 900
    )
    private val mult = mapOf(
        "هزار" to 1_000L, "تومن" to -1L, "میلیون" to 1_000_000L, "ملیون" to 1_000_000L,
        "میلیارد" to 1_000_000_000L, "ملیارد" to 1_000_000_000L
    ).filterValues { it > 0 }
    val unitWords = setOf("تومان", "تومن", "ریال", "تومانی", "تومنی")

    data class Spoken(val amount: Long?, val rest: String, val rial: Boolean)

    /** Splits "۵۰۰هزار" into "500 هزار", removes thousands separators between digits. */
    fun normalize(text: String): String {
        var t = latinDigits(text).replace('ي', 'ی').replace('ك', 'ک').replace('\u200c', ' ')
        t = t.replace(Regex("(?<=\\d)[,٬،.](?=\\d{3})"), "")
        t = t.replace(Regex("(?<=\\d)(?=[^\\d\\s])|(?<=[^\\d\\s])(?=\\d)"), " ")
        return t
    }

    /**
     * Finds the first spoken or written amount in a sentence, e.g.
     * "ناهار جلسه دویست و پنجاه هزار تومان" -> 250000, rest "ناهار جلسه".
     * "یک و نیم میلیون" -> 1500000. Amounts said in ریال are returned as Toman.
     */
    fun fromSpeech(text: String): Spoken {
        val tokens = normalize(text).split(Regex("\\s+")).filter { it.isNotBlank() }
        var i = 0
        var found: Long? = null
        var spanStart = -1
        var spanEnd = -1
        // Every number span is read; the largest wins, so a stray "نه" (no) or "یه" does not become the amount.
        while (i < tokens.size) {
            if (isNumberToken(tokens[i])) {
                var total = 0.0
                var current = 0.0
                var j = i
                var any = false
                while (j < tokens.size) {
                    val w = tokens[j]
                    val n = w.toLongOrNull()
                    when {
                        n != null -> { current += n; any = true }
                        small.containsKey(w) -> { current += small.getValue(w); any = true }
                        w == "نیم" && any -> current += 0.5
                        mult.containsKey(w) -> {
                            if (current == 0.0) current = 1.0
                            total += current * mult.getValue(w); current = 0.0; any = true
                        }
                        w == "و" && j + 1 < tokens.size && (isNumberToken(tokens[j + 1]) || tokens[j + 1] == "نیم") -> {}
                        else -> break
                    }
                    j++
                }
                val value = (total + current).toLong()
                if (any && value > 0 && (found == null || value > found)) {
                    found = value; spanStart = i; spanEnd = j
                }
                i = j.coerceAtLeast(i + 1)
            } else i++
        }
        if (found != null && found < 100 && (spanEnd >= tokens.size || tokens[spanEnd] !in unitWords)) found = null
        var rial = false
        if (found != null && spanEnd < tokens.size && tokens[spanEnd] in unitWords) {
            rial = tokens[spanEnd] == "ریال"
            spanEnd++
        }
        val rest = if (found == null) tokens else tokens.subList(0, spanStart) + tokens.subList(spanEnd, tokens.size)
        val clean = rest.filter { it !in unitWords }.joinToString(" ").trim()
        val amount = found?.let { if (rial) it / 10 else it }
        return Spoken(amount, clean, rial)
    }

    private fun isNumberToken(w: String) = w.toLongOrNull() != null || small.containsKey(w) || mult.containsKey(w)
}
