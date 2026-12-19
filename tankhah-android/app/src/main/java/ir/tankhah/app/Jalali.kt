package ir.tankhah.app

import java.util.Calendar
import java.util.TimeZone

/** Jalali (Shamsi) calendar conversions. Pure Kotlin. */
object Jalali {
    val monthNames = arrayOf(
        "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
        "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"
    )

    fun fromGregorian(gy: Int, gm: Int, gd: Int): IntArray {
        val gdm = intArrayOf(0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334)
        val gy2 = if (gm > 2) gy + 1 else gy
        var days = 355666L + 365L * gy + (gy2 + 3) / 4 - (gy2 + 99) / 100 + (gy2 + 399) / 400 + gd + gdm[gm - 1]
        var jy = -1595 + 33 * (days / 12053).toInt()
        days %= 12053
        jy += 4 * (days / 1461).toInt()
        days %= 1461
        if (days > 365) {
            jy += ((days - 1) / 365).toInt()
            days = (days - 1) % 365
        }
        val d = days.toInt()
        val jm: Int
        val jd: Int
        if (d < 186) { jm = 1 + d / 31; jd = 1 + d % 31 } else { jm = 7 + (d - 186) / 30; jd = 1 + (d - 186) % 30 }
        return intArrayOf(jy, jm, jd)
    }

    fun toGregorian(jy0: Int, jm: Int, jd: Int): IntArray {
        val jy = jy0 + 1595
        var days = -355668L + 365L * jy + (jy / 33) * 8 + ((jy % 33) + 3) / 4 + jd +
            if (jm < 7) (jm - 1) * 31 else (jm - 7) * 30 + 186
        var gy = 400 * (days / 146097).toInt()
        days %= 146097
        if (days > 36524) {
            days--
            gy += 100 * (days / 36524).toInt()
            days %= 36524
            if (days >= 365) days++
        }
        gy += 4 * (days / 1461).toInt()
        days %= 1461
        if (days > 365) {
            gy += ((days - 1) / 365).toInt()
            days = (days - 1) % 365
        }
        var gd = (days + 1).toInt()
        val leap = (gy % 4 == 0 && gy % 100 != 0) || gy % 400 == 0
        val sal = intArrayOf(0, 31, if (leap) 29 else 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31)
        var gm = 0
        while (gm < 13 && gd > sal[gm]) { gd -= sal[gm]; gm++ }
        return intArrayOf(gy, gm, gd)
    }

    private fun cal(ms: Long): Calendar = Calendar.getInstance(TimeZone.getDefault()).apply { timeInMillis = ms }

    fun of(ms: Long): IntArray {
        val c = cal(ms)
        return fromGregorian(c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH))
    }

    /** "1403/09/28" */
    fun date(ms: Long): String {
        val j = of(ms)
        return "%04d/%02d/%02d".format(j[0], j[1], j[2])
    }

    fun dateTime(ms: Long): String {
        val c = cal(ms)
        return date(ms) + " " + "%02d:%02d".format(c.get(Calendar.HOUR_OF_DAY), c.get(Calendar.MINUTE))
    }

    fun monthTitle(jy: Int, jm: Int) = monthNames[jm - 1] + " " + jy

    /** Epoch ms at 00:00 local of a Jalali date. */
    fun startOf(jy: Int, jm: Int, jd: Int): Long {
        val g = toGregorian(jy, jm, jd)
        return Calendar.getInstance(TimeZone.getDefault()).apply {
            clear(); set(g[0], g[1] - 1, g[2], 0, 0, 0)
        }.timeInMillis
    }

    fun monthLength(jy: Int, jm: Int): Int = when {
        jm <= 6 -> 31
        jm <= 11 -> 30
        else -> Math.round((startOf(jy + 1, 1, 1) - startOf(jy, 12, 1)) / 86_400_000.0).toInt()
    }

    /** [start, end) of the Jalali month containing ms, shifted by [offset] months. */
    fun monthRange(ms: Long, offset: Int = 0): LongArray {
        val j = of(ms)
        var y = j[0]
        var m = j[1] + offset
        while (m < 1) { m += 12; y-- }
        while (m > 12) { m -= 12; y++ }
        val start = startOf(y, m, 1)
        var ny = y
        var nm = m + 1
        if (nm > 12) { nm = 1; ny++ }
        return longArrayOf(start, startOf(ny, nm, 1))
    }

    fun dayStart(ms: Long): Long {
        val c = cal(ms)
        c.set(Calendar.HOUR_OF_DAY, 0); c.set(Calendar.MINUTE, 0); c.set(Calendar.SECOND, 0); c.set(Calendar.MILLISECOND, 0)
        return c.timeInMillis
    }

    /** Parses "1403/9/28" (Persian or Latin digits, / or - separators). Keeps the time of day of [keepTimeOf]. */
    fun parse(text: String, keepTimeOf: Long): Long? {
        val parts = Money.latinDigits(text).trim().split('/', '-', '.', ' ').filter { it.isNotBlank() }
        if (parts.size < 3) return null
        var y = parts[0].toIntOrNull() ?: return null
        val m = parts[1].toIntOrNull() ?: return null
        val d = parts[2].toIntOrNull() ?: return null
        if (y < 100) y += 1400
        if (m !in 1..12 || d !in 1..31) return null
        val c = cal(keepTimeOf)
        return startOf(y, m, d) + c.get(Calendar.HOUR_OF_DAY) * 3600_000L + c.get(Calendar.MINUTE) * 60_000L
    }
}
