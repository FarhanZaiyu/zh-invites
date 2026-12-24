package com.zhinvites.app

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.browser.customtabs.CustomTabColorSchemeParams
import androidx.browser.customtabs.CustomTabsIntent
import androidx.core.content.ContextCompat

/** Opens external pages in a black & gold Chrome Custom Tab, falling back to any browser. */
object CustomTabs {

    fun open(context: Context, uri: Uri) {
        val black = ContextCompat.getColor(context, R.color.zh_black)
        val colors = CustomTabColorSchemeParams.Builder()
            .setToolbarColor(black)
            .setNavigationBarColor(black)
            .build()
        val intent = CustomTabsIntent.Builder()
            .setDefaultColorSchemeParams(colors)
            .setColorScheme(CustomTabsIntent.COLOR_SCHEME_DARK)
            .setShowTitle(true)
            .build()
        try {
            intent.launchUrl(context, uri)
        } catch (e: ActivityNotFoundException) {
            openWithAnyApp(context, uri)
        }
    }

    fun openWithAnyApp(context: Context, uri: Uri): Boolean {
        return try {
            context.startActivity(Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE))
            true
        } catch (e: ActivityNotFoundException) {
            Toast.makeText(context, R.string.no_app_found, Toast.LENGTH_SHORT).show()
            false
        } catch (e: SecurityException) {
            Toast.makeText(context, R.string.no_app_found, Toast.LENGTH_SHORT).show()
            false
        }
    }
}
