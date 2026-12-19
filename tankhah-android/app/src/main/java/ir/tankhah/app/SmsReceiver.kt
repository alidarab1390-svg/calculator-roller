package ir.tankhah.app

import android.Manifest
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.Telephony

object SmsImport {
    enum class Outcome { ADDED, MATCHED, SKIPPED }

    /** Puts one bank SMS into the table. Only call for senders the person configured. */
    fun handle(ctx: Context, body: String, at: Long): Outcome {
        val prefs = Prefs(ctx)
        val db = Db.get(ctx)
        if (db.smsExists(body, at)) return Outcome.SKIPPED
        val r = SmsParser.parse(body, prefs.smsInRial) ?: return Outcome.SKIPPED
        if (r.bankBalanceToman != null && at >= prefs.bankBalanceAt) {
            prefs.bankBalance = r.bankBalanceToman; prefs.bankBalanceAt = at
        }
        val type = if (r.deposit) DEPOSIT else EXPENSE
        val match = db.findMatchForSms(type, r.amountToman, at)
        return if (match != null) {
            // Completes a voice or hand entry: fills its amount and keeps its title, photo and note.
            db.save(match.copy(amount = r.amountToman, sms = body, incomplete = match.title.isBlank()))
            Outcome.MATCHED
        } else {
            db.save(
                Txn(
                    type = type, amount = r.amountToman, title = r.title,
                    category = if (r.deposit) "شارژ تنخواه" else "", date = at,
                    source = SRC_SMS, sms = body, incomplete = !r.deposit,
                )
            )
            Outcome.ADDED
        }
    }

    /** Reads earlier messages of the configured senders from the inbox (last [days] days). */
    fun importInbox(ctx: Context, days: Int = 60): Pair<Int, Int> {
        if (ctx.checkSelfPermission(Manifest.permission.READ_SMS) != PackageManager.PERMISSION_GRANTED) return 0 to 0
        val senders = Prefs(ctx).senders
        if (senders.isBlank()) return 0 to 0
        val since = System.currentTimeMillis() - days * 86_400_000L
        var added = 0
        var matched = 0
        ctx.contentResolver.query(
            Uri.parse("content://sms/inbox"), arrayOf("address", "body", "date"),
            "date>=?", arrayOf(since.toString()), "date ASC"
        )?.use { c ->
            while (c.moveToNext()) {
                val addr = c.getString(0) ?: continue
                if (!SmsParser.senderAllowed(addr, senders)) continue
                when (handle(ctx, c.getString(1) ?: continue, c.getLong(2))) {
                    Outcome.ADDED -> added++
                    Outcome.MATCHED -> matched++
                    Outcome.SKIPPED -> {}
                }
            }
        }
        if (added + matched > 0) Store.changed(ctx)
        return added to matched
    }
}

class SmsReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        if (intent.action != Telephony.Sms.Intents.SMS_RECEIVED_ACTION) return
        val prefs = Prefs(ctx)
        if (!prefs.smsAuto || prefs.senders.isBlank()) return
        val parts = Telephony.Sms.Intents.getMessagesFromIntent(intent) ?: return
        val pending = goAsync()
        Thread {
            try {
                var changed = false
                parts.groupBy { it.originatingAddress ?: "" }.forEach { (addr, msgs) ->
                    val allowed = SmsParser.senderAllowed(addr, prefs.senders)
                    android.util.Log.d("TankhahSms", "sender allowed=$allowed")
                    if (!allowed) return@forEach
                    val body = msgs.joinToString("") { it.messageBody ?: "" }
                    val at = msgs.first().timestampMillis.takeIf { it > 0 } ?: System.currentTimeMillis()
                    val out = SmsImport.handle(ctx, body, at)
                    android.util.Log.d("TankhahSms", "result=$out")
                    if (out != SmsImport.Outcome.SKIPPED) {
                        changed = true
                        QuickNotification.smsAdded(ctx, body, out == SmsImport.Outcome.MATCHED)
                    }
                }
                if (changed) Store.changed(ctx)
            } finally { pending.finish() }
        }.start()
    }
}

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        Store.changed(ctx)
    }
}
