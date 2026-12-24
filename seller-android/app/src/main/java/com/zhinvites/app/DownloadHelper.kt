package com.zhinvites.app

import android.app.DownloadManager
import android.content.ContentValues
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.provider.MediaStore
import android.util.Base64
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.MimeTypeMap
import android.webkit.URLUtil
import android.webkit.WebView
import android.widget.Toast
import org.json.JSONObject
import java.io.File
import java.net.URLDecoder

/**
 * Handles every kind of download the website can trigger:
 *  - normal https files  → Android DownloadManager (with login cookies)
 *  - blob: and data: URLs (e.g. QR codes, generated images) → read through JavaScript and saved to Downloads
 */
class DownloadHelper(private val activity: MainActivity) {

    private val main = Handler(Looper.getMainLooper())

    /** Updated by MainActivity: the bridge only works while a trusted ZH SURPRISE page is shown. */
    @Volatile
    var trustedPage: Boolean = false

    val bridge = Bridge()

    fun onDownloadRequested(webView: WebView, url: String, userAgent: String?, contentDisposition: String?, mimeType: String?) {
        when {
            url.startsWith("blob:") || url.startsWith("data:") -> {
                val name = URLUtil.guessFileName(url, contentDisposition, mimeType)
                webView.evaluateJavascript(
                    "window.__zhSave && window.__zhSave(${JSONObject.quote(url)}, ${JSONObject.quote(name)});",
                    null
                )
            }
            url.startsWith("http://") || url.startsWith("https://") ->
                activity.runWithLegacyStoragePermission { enqueue(url, userAgent, contentDisposition, mimeType) }
            else -> toast(R.string.download_failed)
        }
    }

    private fun enqueue(url: String, userAgent: String?, contentDisposition: String?, mimeType: String?) {
        try {
            val fileName = URLUtil.guessFileName(url, contentDisposition, mimeType)
            val request = DownloadManager.Request(Uri.parse(url)).apply {
                if (!mimeType.isNullOrBlank()) setMimeType(mimeType)
                CookieManager.getInstance().getCookie(url)?.let { addRequestHeader("Cookie", it) }
                if (!userAgent.isNullOrBlank()) addRequestHeader("User-Agent", userAgent)
                setTitle(fileName)
                setDescription(activity.getString(R.string.app_name))
                setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName)
            }
            val dm = activity.getSystemService(DownloadManager::class.java)
            dm.enqueue(request)
            toast(R.string.downloading)
        } catch (e: Exception) {
            toast(R.string.download_failed)
        }
    }

    /** Saves a data: URL (base64 or plain) into the public Downloads folder. */
    private fun saveDataUrl(dataUrl: String, suggestedName: String?) {
        val comma = dataUrl.indexOf(',')
        if (!dataUrl.startsWith("data:") || comma < 0) { toast(R.string.download_failed); return }
        val meta = dataUrl.substring(5, comma)
        val payload = dataUrl.substring(comma + 1)
        val isBase64 = meta.endsWith(";base64", ignoreCase = true)
        val mime = meta.substringBefore(';').ifBlank { "application/octet-stream" }
        val bytes = try {
            if (isBase64) Base64.decode(payload, Base64.DEFAULT)
            else URLDecoder.decode(payload, "UTF-8").toByteArray()
        } catch (e: Exception) { toast(R.string.download_failed); return }

        val fileName = buildFileName(suggestedName, mime)
        activity.runWithLegacyStoragePermission { writeToDownloads(bytes, fileName, mime) }
    }

    private fun buildFileName(suggested: String?, mime: String): String {
        val clean = suggested?.trim()?.replace(Regex("[\\\\/:*?\"<>|]"), "_")
            ?.takeIf { it.isNotEmpty() && it != "downloadfile.bin" && it != "download.bin" }
        val ext = MimeTypeMap.getSingleton().getExtensionFromMimeType(mime) ?: "bin"
        return when {
            clean == null -> "ZH-SURPRISE-${System.currentTimeMillis()}.$ext"
            clean.contains('.') -> clean
            else -> "$clean.$ext"
        }
    }

    private fun writeToDownloads(bytes: ByteArray, fileName: String, mime: String) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val resolver = activity.contentResolver
                val values = ContentValues().apply {
                    put(MediaStore.MediaColumns.DISPLAY_NAME, fileName)
                    put(MediaStore.MediaColumns.MIME_TYPE, mime)
                    put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                    put(MediaStore.MediaColumns.IS_PENDING, 1)
                }
                val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                    ?: throw IllegalStateException("insert failed")
                resolver.openOutputStream(uri)?.use { it.write(bytes) }
                    ?: throw IllegalStateException("stream failed")
                values.clear()
                values.put(MediaStore.MediaColumns.IS_PENDING, 0)
                resolver.update(uri, values, null, null)
            } else {
                @Suppress("DEPRECATION")
                val dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
                if (!dir.exists()) dir.mkdirs()
                var target = File(dir, fileName)
                var i = 1
                while (target.exists()) {
                    target = File(dir, "${fileName.substringBeforeLast('.')}($i).${fileName.substringAfterLast('.', "bin")}")
                    i++
                }
                target.writeBytes(bytes)
                android.media.MediaScannerConnection.scanFile(activity, arrayOf(target.absolutePath), arrayOf(mime), null)
            }
            main.post { Toast.makeText(activity, activity.getString(R.string.saved_to_downloads, fileName), Toast.LENGTH_LONG).show() }
        } catch (e: Exception) {
            toast(R.string.download_failed)
        }
    }

    private fun toast(res: Int) = main.post { Toast.makeText(activity, res, Toast.LENGTH_SHORT).show() }

    /** Exposed to the page as window.ZHAndroid (only acts on trusted ZH SURPRISE pages). */
    inner class Bridge {
        @JavascriptInterface
        fun saveBase64(dataUrl: String?, fileName: String?) {
            if (!trustedPage || dataUrl == null) return
            main.post { saveDataUrl(dataUrl, fileName) }
        }

        @JavascriptInterface
        fun onError(message: String?) {
            if (!trustedPage) return
            toast(R.string.download_failed)
        }
    }

    companion object {
        const val JS_NAME = "ZHAndroid"

        /**
         * Injected into ZH SURPRISE pages. It does not change the page; it only makes
         * <a download href="blob:/data:"> links save correctly inside the Android app.
         */
        val INJECT_SCRIPT = """
            (function () {
              if (window.__zhDlReady || !window.$JS_NAME) return;
              window.__zhDlReady = true;
              window.__zhSave = function (url, name) {
                try {
                  if (url.indexOf('data:') === 0) { $JS_NAME.saveBase64(url, name || ''); return; }
                  fetch(url).then(function (r) { return r.blob(); }).then(function (b) {
                    var fr = new FileReader();
                    fr.onloadend = function () { $JS_NAME.saveBase64(fr.result, name || ''); };
                    fr.readAsDataURL(b);
                  }).catch(function (e) { $JS_NAME.onError(String(e)); });
                } catch (e) { $JS_NAME.onError(String(e)); }
              };
              function isLocal(h) { return h && (h.indexOf('blob:') === 0 || h.indexOf('data:') === 0); }
              document.addEventListener('click', function (e) {
                var a = e.target && e.target.closest ? e.target.closest('a[download]') : null;
                if (!a || !isLocal(a.href)) return;
                e.preventDefault();
                window.__zhSave(a.href, a.getAttribute('download') || '');
              }, true);
              var origClick = HTMLAnchorElement.prototype.click;
              HTMLAnchorElement.prototype.click = function () {
                if (this.hasAttribute('download') && isLocal(this.href) && !this.isConnected) {
                  window.__zhSave(this.href, this.getAttribute('download') || '');
                  return;
                }
                return origClick.apply(this, arguments);
              };
            })();
        """.trimIndent()
    }
}
