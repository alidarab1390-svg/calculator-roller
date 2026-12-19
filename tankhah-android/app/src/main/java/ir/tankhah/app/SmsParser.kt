package ir.tankhah.app

/** Reads Iranian bank SMS texts, in one line or many. Pure Kotlin. */
object SmsParser {
    data class Result(
        val deposit: Boolean,
        val amountToman: Long,
        val bankBalanceToman: Long?,
        val title: String,
    )

    /** Normalizes a phone number or sender so 0912…, +98912… and 0098912… compare alike. */
    fun normSender(s: String): String {
        var t = Money.latinDigits(s).lowercase().filter { !it.isWhitespace() && it != '-' }
        t = t.removePrefix("+")
        if (t.startsWith("0098")) t = t.substring(2)
        else if (t.startsWith("0") && t.length > 4) t = "98" + t.substring(1)
        return t
    }

    /** True if [address] starts with one of the configured sender prefixes (comma or newline separated). */
    fun senderAllowed(address: String?, configured: String): Boolean {
        if (address.isNullOrBlank()) return false
        val a = normSender(address)
        return configured.split(',', '،', '\n', ';').map { normSender(it) }.filter { it.isNotEmpty() }
            .any { a.startsWith(it) }
    }

    private val depositWords = listOf("واریز", "بستانکار", "افزایش", "انتقال به", "دریافت", "شارژ حساب", "سپرده گذاری")
    private val expenseWords = listOf("برداشت", "خرید", "پرداخت", "بدهکار", "کسر", "انتقال از", "کارت به کارت", "انتقال", "قبض", "شارژ")
    private val balanceWords = listOf("مانده", "موجودی", "ماند")
    private val idWords = listOf("کارت", "حساب", "شماره", "کد", "پیگیری", "مرجع", "ترمینال", "پایانه", "رمز")
    private val num = Regex("([+-]?)[ \\t]*(\\d{3,15})([ \\t]*[+-](?![ \\t]*\\d))?")

    fun parse(body0: String, amountsInRial: Boolean): Result? {
        val body = Money.normalize(body0).replace('\r', '\n')
        var amount: Long? = null
        var deposit: Boolean? = null
        var balance: Long? = null
        fun toToman(v: Long) = if (amountsInRial) v / 10 else v

        var prevEnd = 0
        for (m in num.findAll(body)) {
            val start = m.range.first
            val lineStart = body.lastIndexOf('\n', start).let { if (it < 0) 0 else it + 1 }
            // The words that stand right before this number (since the previous number or the line start).
            val context = body.substring(maxOf(prevEnd, lineStart), start)
            prevEnd = m.range.last + 1
            val digits = m.groupValues[2]
            val v = digits.toLongOrNull() ?: continue
            val after = body.substring(m.range.last + 1).trimStart().firstOrNull()
            if (after == '/' || after == ':' || after == '*') continue
            if (body.substring(lineStart, start).trimEnd().endsWith("/")) continue
            if (balanceWords.any { context.contains(it) }) {
                if (balance == null) balance = toToman(v)
                continue
            }
            if (amount != null) continue
            val hasMoneyWord = context.contains("مبلغ")
            if (idWords.any { context.contains(it) } && !hasMoneyWord &&
                depositWords.none { context.contains(it) } && expenseWords.none { context.contains(it) && it != "شارژ" }
            ) continue
            val sign = m.groupValues[1].ifEmpty { m.groupValues[3].trim() }
            val d = when {
                sign == "+" -> true
                sign == "-" -> false
                depositWords.any { context.contains(it) } -> true
                expenseWords.any { context.contains(it) } -> false
                else -> null
            }
            if (d != null || hasMoneyWord) {
                amount = toToman(v)
                deposit = d
            }
        }
        if (amount == null || amount <= 0) return null
        val dep = deposit ?: (depositWords.any { body.contains(it) } && expenseWords.none { body.contains(it) })
        val title = when {
            dep -> "واریز به تنخواه (پیامک)"
            body.contains("خرید") -> "خرید با کارت (پیامک)"
            body.contains("انتقال") || body.contains("کارت به کارت") -> "انتقال وجه (پیامک)"
            else -> "برداشت (پیامک)"
        }
        return Result(dep, amount, balance, title)
    }
}
