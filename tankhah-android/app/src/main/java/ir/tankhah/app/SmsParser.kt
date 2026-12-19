package ir.tankhah.app

/** Reads Iranian bank SMS texts. Pure Kotlin. */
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
            .any { a.startsWith(it) || a == it }
    }

    private val depositWords = listOf("واریز", "بستانکار", "افزایش", "انتقال به", "دریافت", "شارژ حساب", "شارژ کارت", "سپرده گذاری")
    private val expenseWords = listOf("برداشت", "خرید", "پرداخت", "بدهکار", "کسر", "انتقال از", "کارت به کارت", "انتقال", "قبض", "شارژ")
    private val balanceWords = listOf("مانده", "موجودی", "ماند")
    private val num = Regex("([+-]?)\\s*(\\d{3,15})\\s*([+-]?)")

    fun parse(body0: String, amountsInRial: Boolean): Result? {
        val body = Money.normalize(body0).replace('\r', '\n')
        val lines = body.split('\n').map { it.trim() }.filter { it.isNotEmpty() }
        var amount: Long? = null
        var deposit: Boolean? = null
        var balance: Long? = null

        fun toToman(v: Long) = if (amountsInRial) v / 10 else v

        for (line in lines) {
            val isBalance = balanceWords.any { line.contains(it) }
            val m = num.find(line) ?: continue
            val v = m.groupValues[2].toLongOrNull() ?: continue
            if (looksLikeDateOrCard(line, m.groupValues[2])) continue
            if (isBalance) {
                if (balance == null) balance = toToman(v)
                continue
            }
            if (amount == null) {
                val sign = m.groupValues[1].ifEmpty { m.groupValues[3] }
                val d = when {
                    sign == "+" -> true
                    sign == "-" -> false
                    depositWords.any { line.contains(it) } -> true
                    expenseWords.any { line.contains(it) } -> false
                    else -> null
                }
                if (d != null || line.contains("مبلغ")) {
                    amount = toToman(v)
                    deposit = d
                }
            }
        }
        if (amount == null || amount <= 0) return null
        val whole = body
        val dep = deposit ?: when {
            depositWords.any { whole.contains(it) } && expenseWords.none { whole.contains(it) } -> true
            else -> false
        }
        val title = when {
            dep -> "واریز به تنخواه (پیامک)"
            whole.contains("خرید") -> "خرید با کارت (پیامک)"
            whole.contains("انتقال") || whole.contains("کارت به کارت") -> "انتقال وجه (پیامک)"
            else -> "برداشت (پیامک)"
        }
        return Result(dep, amount, balance, title)
    }

    private fun looksLikeDateOrCard(line: String, digits: String): Boolean {
        if (Regex("\\d{2,4}/\\d{1,2}/\\d{1,2}").containsMatchIn(line) && digits.length <= 4) return true
        if (Regex("\\d{1,2}:\\d{2}").containsMatchIn(line) && digits.length <= 4) return true
        val l = line
        if ((l.contains("کارت") || l.contains("حساب") || l.contains("شماره")) && !l.contains("مبلغ") &&
            depositWords.none { l.contains(it) } && expenseWords.none { l.contains(it) && it != "کارت به کارت" }
        ) return true
        return false
    }
}
