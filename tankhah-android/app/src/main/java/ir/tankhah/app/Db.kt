package ir.tankhah.app

import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper

const val EXPENSE = 0
const val DEPOSIT = 1

const val SRC_MANUAL = 0
const val SRC_SMS = 1
const val SRC_VOICE = 2

data class Txn(
    val id: Long = 0,
    val type: Int = EXPENSE,
    val amount: Long = 0,
    val title: String = "",
    val category: String = "",
    val note: String = "",
    val date: Long = System.currentTimeMillis(),
    val image: String? = null,
    val source: Int = SRC_MANUAL,
    val sms: String? = null,
    val incomplete: Boolean = false,
)

data class Totals(
    val deposits: Long,
    val expenses: Long,
    val today: Long,
    val month: Long,
    val noReceipt: Int,
    val incomplete: Int,
) {
    val balance get() = deposits - expenses
    val deficit get() = if (balance < 0) -balance else 0
}

class Db private constructor(ctx: Context) : SQLiteOpenHelper(ctx, "tankhah.db", null, 1) {
    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            """CREATE TABLE txn(
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                type INTEGER NOT NULL, amount INTEGER NOT NULL, title TEXT NOT NULL, category TEXT NOT NULL,
                note TEXT NOT NULL, date INTEGER NOT NULL, image TEXT, source INTEGER NOT NULL, sms TEXT,
                incomplete INTEGER NOT NULL DEFAULT 0)"""
        )
        db.execSQL("CREATE INDEX txn_date ON txn(date)")
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {}

    private fun values(t: Txn) = ContentValues().apply {
        put("type", t.type); put("amount", t.amount); put("title", t.title); put("category", t.category)
        put("note", t.note); put("date", t.date); put("image", t.image); put("source", t.source)
        put("sms", t.sms); put("incomplete", if (t.incomplete) 1 else 0)
    }

    private fun read(c: Cursor) = Txn(
        id = c.getLong(0), type = c.getInt(1), amount = c.getLong(2), title = c.getString(3),
        category = c.getString(4), note = c.getString(5), date = c.getLong(6),
        image = if (c.isNull(7)) null else c.getString(7), source = c.getInt(8),
        sms = if (c.isNull(9)) null else c.getString(9), incomplete = c.getInt(10) == 1,
    )

    private val cols = "id,type,amount,title,category,note,date,image,source,sms,incomplete"

    fun save(t: Txn): Long {
        val w = writableDatabase
        return if (t.id == 0L) w.insert("txn", null, values(t))
        else { w.update("txn", values(t), "id=?", arrayOf(t.id.toString())); t.id }
    }

    fun delete(id: Long) { writableDatabase.delete("txn", "id=?", arrayOf(id.toString())) }

    fun get(id: Long): Txn? = readableDatabase.rawQuery("SELECT $cols FROM txn WHERE id=?", arrayOf(id.toString())).use {
        if (it.moveToFirst()) read(it) else null
    }

    fun all(from: Long = 0, to: Long = Long.MAX_VALUE): List<Txn> =
        readableDatabase.rawQuery(
            "SELECT $cols FROM txn WHERE date>=? AND date<? ORDER BY date DESC, id DESC",
            arrayOf(from.toString(), to.toString())
        ).use { c -> buildList { while (c.moveToNext()) add(read(c)) } }

    fun smsExists(body: String, near: Long): Boolean =
        readableDatabase.rawQuery(
            "SELECT 1 FROM txn WHERE sms=? AND date BETWEEN ? AND ? LIMIT 1",
            arrayOf(body, (near - 120_000).toString(), (near + 120_000).toString())
        ).use { it.moveToFirst() }

    fun findBySms(body: String): Txn? =
        readableDatabase.rawQuery("SELECT $cols FROM txn WHERE sms=? ORDER BY id DESC LIMIT 1", arrayOf(body)).use {
            if (it.moveToFirst()) read(it) else null
        }

    /** A hand-made entry that an SMS can confirm or complete instead of adding a duplicate. */
    fun findMatchForSms(type: Int, amount: Long, at: Long): Txn? {
        val list = all(at - 2 * 86_400_000L, at + 3_600_000L).filter { it.sms == null && it.type == type }
        return list.firstOrNull { it.amount == amount } ?: list.filter { it.incomplete && it.amount == 0L }
            .minByOrNull { kotlin.math.abs(it.date - at) }
    }

    fun totals(now: Long = System.currentTimeMillis()): Totals {
        val day = Jalali.dayStart(now)
        val month = Jalali.monthRange(now)
        readableDatabase.rawQuery(
            """SELECT
                COALESCE(SUM(CASE WHEN type=1 THEN amount END),0),
                COALESCE(SUM(CASE WHEN type=0 THEN amount END),0),
                COALESCE(SUM(CASE WHEN type=0 AND date>=? THEN amount END),0),
                COALESCE(SUM(CASE WHEN type=0 AND date>=? AND date<? THEN amount END),0),
                COALESCE(SUM(CASE WHEN type=0 AND image IS NULL THEN 1 ELSE 0 END),0),
                COALESCE(SUM(incomplete),0)
               FROM txn""",
            arrayOf(day.toString(), month[0].toString(), month[1].toString())
        ).use {
            it.moveToFirst()
            return Totals(it.getLong(0), it.getLong(1), it.getLong(2), it.getLong(3), it.getInt(4), it.getInt(5))
        }
    }

    fun replaceAll(list: List<Txn>) {
        val w = writableDatabase
        w.beginTransaction()
        try {
            w.delete("txn", null, null)
            for (t in list) w.insert("txn", null, values(t.copy(id = 0)))
            w.setTransactionSuccessful()
        } finally { w.endTransaction() }
    }

    companion object {
        @Volatile private var inst: Db? = null
        fun get(ctx: Context): Db = inst ?: synchronized(this) { inst ?: Db(ctx.applicationContext).also { inst = it } }
    }
}
