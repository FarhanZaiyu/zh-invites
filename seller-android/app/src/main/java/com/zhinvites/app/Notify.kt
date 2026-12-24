package com.zhinvites.app

import android.Manifest
import android.app.Activity
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.webkit.JavascriptInterface
import androidx.core.app.ActivityCompat
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.TimeUnit

/** Asks the server about every 15 minutes for news (new sale, commission, withdraw) and shows it. */
object Notify {
    private const val PREFS = "zh_notify"
    private const val WORK = "zh_poll"
    private const val CHANNEL = "zh_news"

    class Bridge(private val act: Activity, private val trusted: () -> Boolean) {
        @JavascriptInterface
        fun setPoll(token: String?) {
            if (!trusted()) return
            val t = token.orEmpty()
            if (t.isNotEmpty() && !Regex("[0-9a-f]{48}").matches(t)) return
            act.runOnUiThread { use(act, t) }
        }

        @JavascriptInterface
        fun share(text: String?) {
            if (!trusted() || text.isNullOrBlank() || text.length > 2000) return
            act.runOnUiThread {
                val i = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text)
                act.startActivity(Intent.createChooser(i, null))
            }
        }
    }

    private fun use(act: Activity, token: String) {
        val p = act.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val wm = WorkManager.getInstance(act)
        if (token.isEmpty()) { p.edit().clear().apply(); wm.cancelUniqueWork(WORK); return }
        if (p.getString("token", null) != token) p.edit().putString("token", token).putLong("last", -1L).apply()
        if (Build.VERSION.SDK_INT >= 33 && !p.getBoolean("asked", false) &&
            ContextCompat.checkSelfPermission(act, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            p.edit().putBoolean("asked", true).apply()
            ActivityCompat.requestPermissions(act, arrayOf(Manifest.permission.POST_NOTIFICATIONS), 77)
        }
        wm.enqueueUniquePeriodicWork(
            WORK, ExistingPeriodicWorkPolicy.KEEP,
            PeriodicWorkRequestBuilder<PollWorker>(15, TimeUnit.MINUTES)
                .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()).build()
        )
    }

    class PollWorker(ctx: Context, params: WorkerParameters) : Worker(ctx, params) {
        override fun doWork(): Result {
            val p = applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            val token = p.getString("token", null) ?: return Result.success()
            val last = p.getLong("last", -1L)
            return try {
                val news = ask(token, last)
                var newest = last
                for (i in 0 until news.length()) {
                    val n = news.getJSONObject(i)
                    newest = maxOf(newest, n.getLong("id"))
                    if (last >= 0) show(applicationContext, n.getLong("id").toInt(), n.optString("title"), n.optString("body"))
                }
                if (newest != last) p.edit().putLong("last", newest).apply()
                Result.success()
            } catch (_: Exception) {
                Result.success()
            }
        }
    }

    private fun ask(token: String, after: Long): JSONArray {
        val c = URL("https://ntabqyjhrfhjybzuuzem.supabase.co/rest/v1/rpc/seller_poll").openConnection() as HttpURLConnection
        c.requestMethod = "POST"; c.connectTimeout = 15000; c.readTimeout = 15000; c.doOutput = true
        c.setRequestProperty("Content-Type", "application/json")
        c.setRequestProperty("apikey", "sb_publishable_w4ThDCkjCDMtYe5PVfDGvQ_gXJZxQ5j")
        c.outputStream.use { it.write(JSONObject().put("p_token", token).put("p_after", after).toString().toByteArray()) }
        try {
            if (c.responseCode != 200) return JSONArray()
            return JSONArray(c.inputStream.bufferedReader().use { it.readText() })
        } finally { c.disconnect() }
    }

    private fun show(ctx: Context, id: Int, title: String, body: String) {
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) return
        val nm = ctx.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CHANNEL, "Sales and payments", NotificationManager.IMPORTANCE_HIGH))
        val open = PendingIntent.getActivity(
            ctx, 0, Intent(ctx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        nm.notify(
            id, NotificationCompat.Builder(ctx, CHANNEL).setSmallIcon(R.drawable.ic_stat_zh)
                .setContentTitle(title).setContentText(body).setStyle(NotificationCompat.BigTextStyle().bigText(body))
                .setAutoCancel(true).setContentIntent(open).setPriority(NotificationCompat.PRIORITY_HIGH).build()
        )
    }
}
