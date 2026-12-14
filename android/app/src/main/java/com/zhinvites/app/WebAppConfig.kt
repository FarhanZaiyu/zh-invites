package com.zhinvites.app

import android.net.Uri

/**
 * Central place for the live website settings.
 * Change START_URL here if the website address ever changes.
 */
object WebAppConfig {

    /** The live website opened when the app starts (set per app in app/build.gradle.kts). */
    val START_URL: String = BuildConfig.START_URL

    /** Where Google / OAuth login returns to the app (add this in Supabase → Auth → Redirect URLs). */
    val AUTH_SCHEME: String = BuildConfig.AUTH_SCHEME
    val AUTH_CALLBACK: String = "$AUTH_SCHEME://auth-callback"

    /** Added to the WebView user agent so the website can detect the app if ever needed. */
    const val USER_AGENT_SUFFIX = "ZHInvitesApp/1.0 (Android)"

    /** Hosts that always stay inside the app. Sub-domains are included automatically. */
    private val internalHosts = listOf(
        "zhsurprise.workers.dev",   // main site, viewer, admin site
        "supabase.co",              // storage / auth endpoints
        "supabase.in"
    )

    /** Hosts that should open in their own Android app (WhatsApp, Maps, YouTube…). */
    private val appHandoffHosts = listOf(
        "wa.me", "whatsapp.com", "api.whatsapp.com", "chat.whatsapp.com",
        "maps.google.com", "maps.app.goo.gl", "goo.gl",
        "play.google.com",
        "youtube.com", "youtu.be",
        "instagram.com", "facebook.com", "fb.me", "m.me",
        "tiktok.com", "t.me", "telegram.me",
        "x.com", "twitter.com"
    )

    fun isInternal(uri: Uri?): Boolean {
        if (uri == null || !uri.scheme.equals("https", ignoreCase = true)) return false
        return matches(uri.host, internalHosts)
    }

    fun isInternal(url: String?): Boolean = url != null && isInternal(Uri.parse(url))

    fun isAppHandoff(uri: Uri): Boolean = matches(uri.host, appHandoffHosts)

    private fun matches(host: String?, list: List<String>): Boolean {
        val h = host?.lowercase() ?: return false
        return list.any { h == it || h.endsWith(".$it") }
    }
}
