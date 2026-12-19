package ir.tankhah.app

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Build
import android.widget.RemoteViews
import androidx.core.app.NotificationCompat

const val EXTRA_ACTION = "tankhah.action"
const val ACT_EXPENSE = "expense"
const val ACT_PHOTO = "photo"
const val ACT_VOICE = "voice"
const val ACT_DEPOSIT = "deposit"
const val ACT_OPEN = "open"
const val EXTRA_ID = "tankhah.id"

fun openApp(ctx: Context, action: String, code: Int, id: Long = 0): PendingIntent {
    val i = Intent(ctx, MainActivity::class.java).apply {
        putExtra(EXTRA_ACTION, action)
        if (id != 0L) putExtra(EXTRA_ID, id)
        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
    }
    return PendingIntent.getActivity(ctx, code, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
}

class TankhahWidget : AppWidgetProvider() {
    override fun onUpdate(ctx: Context, mgr: AppWidgetManager, ids: IntArray) {
        for (id in ids) mgr.updateAppWidget(id, views(ctx))
    }

    companion object {
        fun refreshAll(ctx: Context) {
            val mgr = AppWidgetManager.getInstance(ctx)
            val ids = mgr.getAppWidgetIds(ComponentName(ctx, TankhahWidget::class.java))
            if (ids.isNotEmpty()) {
                val v = views(ctx)
                for (id in ids) mgr.updateAppWidget(id, v)
            }
        }

        fun views(ctx: Context): RemoteViews {
            val t = Db.get(ctx).totals()
            val v = RemoteViews(ctx.packageName, R.layout.widget_tankhah)
            v.setTextViewText(R.id.w_balance, Money.toman(t.balance))
            v.setTextColor(R.id.w_balance, if (t.balance < 0) Color.parseColor("#FFB4A9") else Color.WHITE)
            v.setTextViewText(R.id.w_today, "امروز " + Money.group(t.today))
            val sub = when {
                t.deficit > 0 -> "کسری " + Money.toman(t.deficit)
                t.incomplete > 0 -> Money.group(t.incomplete.toLong()) + " مورد ناقص"
                else -> "هزینه این ماه " + Money.group(t.month)
            }
            v.setTextViewText(R.id.w_sub, sub)
            v.setOnClickPendingIntent(R.id.w_head, openApp(ctx, ACT_OPEN, 10))
            v.setOnClickPendingIntent(R.id.w_balance, openApp(ctx, ACT_OPEN, 11))
            v.setOnClickPendingIntent(R.id.w_add, openApp(ctx, ACT_EXPENSE, 12))
            v.setOnClickPendingIntent(R.id.w_photo, openApp(ctx, ACT_PHOTO, 13))
            v.setOnClickPendingIntent(R.id.w_voice, openApp(ctx, ACT_VOICE, 14))
            v.setOnClickPendingIntent(R.id.w_deposit, openApp(ctx, ACT_DEPOSIT, 15))
            return v
        }
    }
}

object QuickNotification {
    private const val CH_QUICK = "quick"
    private const val CH_SMS = "sms"
    private const val ID_QUICK = 1
    private var smsId = 100

    private fun channels(ctx: Context) {
        if (Build.VERSION.SDK_INT < 26) return
        val nm = ctx.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CH_QUICK, "دسترسی سریع", NotificationManager.IMPORTANCE_LOW))
        nm.createNotificationChannel(NotificationChannel(CH_SMS, "پیامک‌های ثبت‌شده", NotificationManager.IMPORTANCE_DEFAULT))
    }

    private fun allowed(ctx: Context) = Build.VERSION.SDK_INT < 33 ||
        ctx.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    /** A quiet, always-there notification with quick buttons (optional, in Settings). */
    fun update(ctx: Context) {
        val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (!Prefs(ctx).quickNotification || !allowed(ctx)) { nm.cancel(ID_QUICK); return }
        channels(ctx)
        val t = Db.get(ctx).totals()
        val text = if (t.deficit > 0) "کسری " + Money.toman(t.deficit) else "امروز " + Money.toman(t.today)
        val n = NotificationCompat.Builder(ctx, CH_QUICK)
            .setSmallIcon(R.drawable.ic_notify)
            .setContentTitle("مانده تنخواه: " + Money.toman(t.balance))
            .setContentText(text)
            .setOngoing(true)
            .setShowWhen(false)
            .setOnlyAlertOnce(true)
            .setContentIntent(openApp(ctx, ACT_OPEN, 20))
            .addAction(0, "هزینه", openApp(ctx, ACT_EXPENSE, 21))
            .addAction(0, "رسید", openApp(ctx, ACT_PHOTO, 22))
            .addAction(0, "صوتی", openApp(ctx, ACT_VOICE, 23))
            .build()
        nm.notify(ID_QUICK, n)
    }

    fun smsAdded(ctx: Context, body: String, matched: Boolean) {
        if (!allowed(ctx)) return
        channels(ctx)
        val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val title = if (matched) "پیامک بانک با یک ردیف تطبیق شد" else "پیامک بانک در تنخواه ثبت شد"
        val n = NotificationCompat.Builder(ctx, CH_SMS)
            .setSmallIcon(R.drawable.ic_notify)
            .setContentTitle(title)
            .setContentText("برای افزودن شرح و رسید بزنید")
            .setStyle(NotificationCompat.BigTextStyle().bigText(body.take(300)))
            .setAutoCancel(true)
            .setContentIntent(openApp(ctx, ACT_OPEN, 30))
            .build()
        nm.notify(smsId++, n)
    }
}
