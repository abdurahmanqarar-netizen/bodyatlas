package af.alnibras.app.common

import android.icu.util.Calendar
import android.icu.util.TimeZone
import android.icu.util.ULocale
import java.util.Date
import kotlin.math.floor

/** Calendar helpers shared by the poster and the rates/date poster (same rules as the web). */
object Dates {
    const val EAST = "۰۱۲۳۴۵۶۷۸۹"
    val SOLAR_MONTHS = listOf("حمل", "ثور", "جوزا", "سرطان", "اسد", "سنبله", "میزان", "عقرب", "قوس", "جدی", "دلو", "حوت")

    /** Persian digits: fa() on the web */
    fun fa(s: Any): String = s.toString().map { if (it in '0'..'9') EAST[it - '0'] else it }.joinToString("")

    fun pad2(n: Int) = (if (n < 10) "0" else "") + n

    /** fallback Gregorian → Jalali (solar Hijri), same arithmetic as the web's g2j() */
    fun g2j(gy: Int, gm: Int, gd: Int): IntArray {
        val gdm = intArrayOf(0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334)
        val gy2 = if (gm > 2) gy + 1 else gy
        var days = 355666 + 365 * gy + (gy2 + 3) / 4 - (gy2 + 99) / 100 + (gy2 + 399) / 400 + gd + gdm[gm - 1]
        var jy = -1595 + 33 * (days / 12053)
        days %= 12053
        jy += 4 * (days / 1461)
        days %= 1461
        if (days > 365) { jy += (days - 1) / 365; days = (days - 1) % 365 }
        val jm: Int; val jd: Int
        if (days < 186) { jm = 1 + days / 31; jd = 1 + days % 31 } else { jm = 7 + (days - 186) / 30; jd = 1 + (days - 186) % 30 }
        return intArrayOf(jy, jm, jd)
    }

    /** ICU persian calendar (what Intl "persian" uses on the web), g2j as fallback */
    fun solar(gy: Int, gm: Int, gd: Int): IntArray {
        try {
            val tz = TimeZone.getTimeZone("UTC")
            val g = Calendar.getInstance(tz, ULocale("en_US@calendar=gregorian"))
            g.clear(); g.set(gy, gm - 1, gd, 12, 0, 0)
            val p = Calendar.getInstance(tz, ULocale("fa_AF@calendar=persian"))
            if (p.type == "persian") {
                p.timeInMillis = g.timeInMillis
                val y = p.get(Calendar.EXTENDED_YEAR).let { if (it < 1000) p.get(Calendar.YEAR) else it }
                val m = p.get(Calendar.MONTH) + 1; val d = p.get(Calendar.DAY_OF_MONTH)
                if (y > 1000 && m in 1..12 && d >= 1) return intArrayOf(y, m, d)
            }
        } catch (_: Throwable) {}
        return g2j(gy, gm, gd)
    }

    /** civil (tabular) Hijri — the web's hijriCivil() fallback */
    fun hijriCivil(ms: Long): IntArray {
        val jd = floor(ms / 864e5).toLong() + 2440588
        var l = jd - 1948440 + 10632
        val n = (l - 1) / 10631
        l = l - 10631 * n + 354
        val j = ((10985 - l) / 5316) * ((50 * l) / 17719) + (l / 5670) * ((43 * l) / 15238)
        l = l - ((30 - j) / 15) * ((17719 * j) / 50) - (j / 16) * ((15238 * j) / 43) + 29
        val m = (24 * l) / 709
        return intArrayOf((30 * n + j - 30).toInt(), m.toInt(), (l - (709 * m) / 24).toInt())
    }

    /** Umm al-Qura Hijri at a UTC instant, read in Asia/Kabul (Intl islamic-umalqura) */
    fun hijri(ms: Long): IntArray {
        try {
            val c = Calendar.getInstance(TimeZone.getTimeZone("Asia/Kabul"), ULocale("ar@calendar=islamic-umalqura"))
            if (c.type.startsWith("islamic")) {
                c.timeInMillis = ms
                val y = c.get(Calendar.EXTENDED_YEAR).let { if (it < 1000) c.get(Calendar.YEAR) else it }
                val m = c.get(Calendar.MONTH) + 1; val d = c.get(Calendar.DAY_OF_MONTH)
                if (y in 1..1700 && m in 1..12) return intArrayOf(y, m, d)
            }
        } catch (_: Throwable) {}
        return hijriCivil(ms)
    }

    /** today's y/m/d on the device clock */
    fun todayLocal(): IntArray {
        val c = java.util.Calendar.getInstance()
        return intArrayOf(c.get(java.util.Calendar.YEAR), c.get(java.util.Calendar.MONTH) + 1, c.get(java.util.Calendar.DAY_OF_MONTH))
    }
    /** today's y/m/d in Asia/Kabul */
    fun todayKabul(): IntArray {
        val c = java.util.Calendar.getInstance(java.util.TimeZone.getTimeZone("Asia/Kabul"))
        c.time = Date()
        return intArrayOf(c.get(java.util.Calendar.YEAR), c.get(java.util.Calendar.MONTH) + 1, c.get(java.util.Calendar.DAY_OF_MONTH))
    }
    fun iso(y: Int, m: Int, d: Int) = "$y-${pad2(m)}-${pad2(d)}"
    fun parseIso(s: String?): IntArray? {
        val m = Regex("""^(\d{4})-(\d{2})-(\d{2})$""").find(s ?: "") ?: return null
        return intArrayOf(m.groupValues[1].toInt(), m.groupValues[2].toInt(), m.groupValues[3].toInt())
    }
    /** 0 = Sunday … 6 = Saturday */
    fun weekday(y: Int, m: Int, d: Int): Int {
        val c = java.util.Calendar.getInstance(java.util.TimeZone.getTimeZone("UTC"))
        c.clear(); c.set(y, m - 1, d, 12, 0, 0)
        return c.get(java.util.Calendar.DAY_OF_WEEK) - 1
    }
    fun utcNoon(y: Int, m: Int, d: Int): Long {
        val c = java.util.Calendar.getInstance(java.util.TimeZone.getTimeZone("UTC"))
        c.clear(); c.set(y, m - 1, d, 12, 0, 0)
        return c.timeInMillis
    }
    fun kabulHM(ms: Long): String {
        val f = java.text.SimpleDateFormat("HH:mm", java.util.Locale.US)
        f.timeZone = java.util.TimeZone.getTimeZone("Asia/Kabul")
        return f.format(Date(ms))
    }
    fun kabulHour(): Int {
        val c = java.util.Calendar.getInstance(java.util.TimeZone.getTimeZone("Asia/Kabul"))
        return c.get(java.util.Calendar.HOUR_OF_DAY)
    }
}
