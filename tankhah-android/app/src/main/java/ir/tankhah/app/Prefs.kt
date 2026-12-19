package ir.tankhah.app

import android.content.Context

class Prefs(ctx: Context) {
    private val p = ctx.applicationContext.getSharedPreferences("tankhah", Context.MODE_PRIVATE)

    /** Sender numbers / prefixes whose SMS are read, comma separated. Empty = read none. */
    var senders: String
        get() = p.getString("senders", "") ?: ""
        set(v) = p.edit().putString("senders", v.trim()).apply()

    var smsAuto: Boolean
        get() = p.getBoolean("smsAuto", true)
        set(v) = p.edit().putBoolean("smsAuto", v).apply()

    var smsInRial: Boolean
        get() = p.getBoolean("smsInRial", true)
        set(v) = p.edit().putBoolean("smsInRial", v).apply()

    var holder: String
        get() = p.getString("holder", "") ?: ""
        set(v) = p.edit().putString("holder", v.trim()).apply()

    var quickNotification: Boolean
        get() = p.getBoolean("quickNotif", false)
        set(v) = p.edit().putBoolean("quickNotif", v).apply()

    /** Last balance a bank SMS reported, in Toman; -1 = none yet. */
    var bankBalance: Long
        get() = p.getLong("bankBalance", -1)
        set(v) = p.edit().putLong("bankBalance", v).apply()

    var bankBalanceAt: Long
        get() = p.getLong("bankBalanceAt", 0)
        set(v) = p.edit().putLong("bankBalanceAt", v).apply()

    var lastSmsNotice: String
        get() = p.getString("lastSmsNotice", "") ?: ""
        set(v) = p.edit().putString("lastSmsNotice", v).apply()
}

object Store {
    /** Called after every change: refreshes the Home-screen widget and the quick-access notification. */
    fun changed(ctx: Context) {
        TankhahWidget.refreshAll(ctx)
        QuickNotification.update(ctx)
        listeners.forEach { it() }
    }

    val listeners = mutableSetOf<() -> Unit>()
}
