package com.zhinvites.app

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri

/**
 * Google does not allow sign-in inside an embedded WebView ("disallowed_useragent").
 *
 * So when the website starts Supabase OAuth (…supabase.co/auth/v1/authorize?provider=google…),
 * the app opens that same request in a secure Chrome Custom Tab, with redirect_to pointing at
 * zhsurprise://auth-callback. After Google login, Supabase sends the browser to that address,
 * Android hands it back to the app, and the app loads the website's own redirect page in the
 * WebView with the returned ?code= / #access_token. The website's existing Supabase code then
 * finishes the login exactly as it does in a normal browser (PKCE verifier is in WebView storage).
 */
class AuthBridge(private val activity: Activity) {

    private val prefs = activity.getSharedPreferences("zh_auth", Context.MODE_PRIVATE)

    fun isOAuthAuthorize(uri: Uri): Boolean {
        val host = uri.host?.lowercase() ?: return false
        val isSupabase = host.endsWith(".supabase.co") || host.endsWith(".supabase.in")
        return isSupabase && (uri.path ?: "").startsWith("/auth/v1/authorize")
    }

    /** Direct Google sign-in pages (fallback if the site ever goes to Google directly). */
    fun isGoogleSignIn(uri: Uri): Boolean = uri.host.equals("accounts.google.com", ignoreCase = true)

    fun startOAuth(authorizeUri: Uri, currentPageUrl: String?) {
        val requested = authorizeUri.getQueryParameter("redirect_to")
        val returnUrl = when {
            WebAppConfig.isInternal(requested) -> requested
            WebAppConfig.isInternal(currentPageUrl) -> currentPageUrl
            else -> WebAppConfig.START_URL
        }
        prefs.edit().putString(KEY_RETURN_URL, returnUrl).apply()

        val builder = authorizeUri.buildUpon().clearQuery()
        for (name in authorizeUri.queryParameterNames) {
            if (name == "redirect_to") continue
            for (value in authorizeUri.getQueryParameters(name)) builder.appendQueryParameter(name, value)
        }
        builder.appendQueryParameter("redirect_to", WebAppConfig.AUTH_CALLBACK)
        CustomTabs.open(activity, builder.build())
    }

    /**
     * If [intent] is a login callback, returns the website URL to load in the WebView
     * (and clears the intent so it is not handled twice). Otherwise returns null.
     */
    fun consumeCallback(intent: Intent?): String? {
        val data = intent?.data ?: return null
        if (!data.scheme.equals(WebAppConfig.AUTH_SCHEME, true) || !data.host.equals("auth-callback", true)) return null
        intent.data = null

        val saved = prefs.getString(KEY_RETURN_URL, null)
        prefs.edit().remove(KEY_RETURN_URL).apply()
        val base = Uri.parse(if (WebAppConfig.isInternal(saved)) saved else WebAppConfig.START_URL)

        val builder = base.buildUpon()
        for (name in data.queryParameterNames) {
            for (value in data.getQueryParameters(name)) builder.appendQueryParameter(name, value)
        }
        data.encodedFragment?.let { builder.encodedFragment(it) }
        return builder.build().toString()
    }

    private companion object {
        const val KEY_RETURN_URL = "oauth_return_url"
    }
}
