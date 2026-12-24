package com.zhinvites.app

import android.Manifest
import android.animation.ObjectAnimator
import android.animation.ValueAnimator
import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.Message
import android.os.SystemClock
import android.provider.MediaStore
import android.provider.Settings
import android.view.View
import android.view.ViewGroup
import android.view.animation.DecelerateInterpolator
import android.view.animation.OvershootInterpolator
import android.webkit.CookieManager
import android.webkit.MimeTypeMap
import android.webkit.PermissionRequest
import android.webkit.RenderProcessGoneDetail
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.ProgressBar
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.core.view.isVisible
import androidx.webkit.WebSettingsCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import java.io.File
import kotlin.math.max

class MainActivity : AppCompatActivity() {

    private lateinit var contentFrame: FrameLayout
    private lateinit var webView: WebView
    private var adminLock: AdminLock? = null
    private lateinit var pageProgress: ProgressBar
    private lateinit var splashOverlay: View
    private lateinit var splashProgress: ProgressBar
    private lateinit var offlineView: View
    private lateinit var retryProgress: ProgressBar
    private lateinit var fullscreenContainer: FrameLayout

    private lateinit var auth: AuthBridge
    private lateinit var downloads: DownloadHelper

    private val handler = Handler(Looper.getMainLooper())

    // Splash state
    private var splashStartedAt = 0L
    private var splashDismissed = false
    private var glowAnimator: ValueAnimator? = null

    // Page state
    private var mainFrameError = false
    private var lastFailedUrl: String? = null
    private var pendingInitialUrl: String? = null
    private var webViewDead = false
    private var lastBackPress = 0L

    // Fullscreen video
    private var customView: View? = null
    private var customViewCallback: WebChromeClient.CustomViewCallback? = null

    // File upload
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var cameraImageFile: File? = null
    private var cameraImageUri: Uri? = null

    // Permissions
    private var pendingWebPermission: PermissionRequest? = null
    private var pendingExtraGrants: List<String> = emptyList()
    private var pendingStorageAction: (() -> Unit)? = null

    private var networkCallback: ConnectivityManager.NetworkCallback? = null

    private val fileChooserLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            onFileChooserResult(result.resultCode, result.data)
        }

    private val micPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            onMicPermissionResult(granted)
        }

    private val storagePermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            val action = pendingStorageAction
            pendingStorageAction = null
            if (granted) action?.invoke()
            else Toast.makeText(this, R.string.storage_permission_denied, Toast.LENGTH_LONG).show()
        }

    // ───────────────────────────── Lifecycle ─────────────────────────────

    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)
        com.zhcreative.update.ZhUpdate.start(this, BuildConfig.UPDATE_KEY)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        setContentView(R.layout.activity_main)
        Push.init(this)

        contentFrame = findViewById(R.id.content_frame)
        webView = findViewById(R.id.web_view)
        pageProgress = findViewById(R.id.page_progress)
        splashOverlay = findViewById(R.id.splash_overlay)
        splashProgress = findViewById(R.id.splash_progress)
        offlineView = findViewById(R.id.offline_view)
        retryProgress = findViewById(R.id.retry_progress)
        fullscreenContainer = findViewById(R.id.fullscreen_container)

        WindowInsetsControllerCompat(window, window.decorView).apply {
            isAppearanceLightStatusBars = false
            isAppearanceLightNavigationBars = false
        }
        applyWindowInsets()

        auth = AuthBridge(this)
        downloads = DownloadHelper(this)

        setupWebView()
        setupBackNavigation()
        findViewById<View>(R.id.retry_button).setOnClickListener { retry() }

        val restored = savedInstanceState != null && webView.restoreState(savedInstanceState) != null
        val callbackUrl = auth.consumeCallback(intent)
        when {
            callbackUrl != null -> { startSplash(); loadOrShowOffline(callbackUrl) }
            restored -> dismissSplash(immediate = true)
            else -> { startSplash(); loadOrShowOffline(WebAppConfig.START_URL) }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        auth.consumeCallback(intent)?.let { url ->
            hideOffline()
            webView.loadUrl(url)
        }
    }

    override fun onResume() {
        super.onResume()
        adminLock?.onResume()
        if (!webViewDead) webView.onResume()
        registerNetworkCallback()
    }

    override fun onPause() {
        if (!webViewDead) webView.onPause()
        CookieManager.getInstance().flush()
        unregisterNetworkCallback()
        super.onPause()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        if (!webViewDead) webView.saveState(outState)
    }

    override fun onStop() {
        adminLock?.onStop()
        super.onStop()
    }

    override fun onDestroy() {
        glowAnimator?.cancel()
        handler.removeCallbacksAndMessages(null)
        filePathCallback?.onReceiveValue(null)
        filePathCallback = null
        if (!webViewDead) {
            (webView.parent as? ViewGroup)?.removeView(webView)
            webView.stopLoading()
            webView.destroy()
        }
        super.onDestroy()
    }

    // ───────────────────────────── Layout & insets ─────────────────────────────

    private fun applyWindowInsets() {
        ViewCompat.setOnApplyWindowInsetsListener(contentFrame) { v, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val ime = insets.getInsets(WindowInsetsCompat.Type.ime())
            v.setPadding(bars.left, bars.top, bars.right, max(bars.bottom, ime.bottom))
            WindowInsetsCompat.CONSUMED
        }
    }

    // ───────────────────────────── WebView setup ─────────────────────────────

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupWebView() {
        webView.setBackgroundColor(ContextCompat.getColor(this, R.color.zh_black))

        with(webView.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            loadWithOverviewMode = true
            useWideViewPort = true
            javaScriptCanOpenWindowsAutomatically = true
            setSupportMultipleWindows(true)
            allowFileAccess = false
            allowContentAccess = true
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            cacheMode = WebSettings.LOAD_DEFAULT
            textZoom = 100
            userAgentString = "$userAgentString ${WebAppConfig.USER_AGENT_SUFFIX}"
        }
        // Keep the website's own black & gold colours (no forced dark-mode recolouring).
        if (WebViewFeature.isFeatureSupported(WebViewFeature.ALGORITHMIC_DARKENING)) {
            WebSettingsCompat.setAlgorithmicDarkeningAllowed(webView.settings, false)
        }

        CookieManager.getInstance().apply {
            setAcceptCookie(true)
            setAcceptThirdPartyCookies(webView, true)
        }

        webView.addJavascriptInterface(downloads.bridge, DownloadHelper.JS_NAME)
        if (BuildConfig.FLAVOR == "admin" && adminLock == null) {
            adminLock = AdminLock(this, webView, Uri.parse(BuildConfig.START_URL).host ?: "", 0xFFE2C07A.toInt())
                .also { it.install(findViewById(android.R.id.content)) }
        }
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            WebViewCompat.addDocumentStartJavaScript(
                webView, DownloadHelper.INJECT_SCRIPT, setOf("https://*.zhsurprise.workers.dev")
            )
        }

        webView.webViewClient = ZhWebViewClient()
        webView.webChromeClient = ZhChromeClient()
        webView.setDownloadListener { url, userAgent, contentDisposition, mimeType, _ ->
            downloads.onDownloadRequested(webView, url, userAgent, contentDisposition, mimeType)
        }
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
    }

    private fun loadOrShowOffline(url: String) {
        if (isOnline()) {
            webView.loadUrl(url)
        } else {
            pendingInitialUrl = url
            showOffline()
        }
    }

    // ───────────────────────────── URL routing ─────────────────────────────

    /** @return true if the URL was handled outside the WebView. */
    private fun routeUrl(uri: Uri): Boolean {
        when (uri.scheme?.lowercase()) {
            "http", "https" -> Unit
            "about", "data", "blob", "javascript" -> return false
            "intent" -> { openIntentUri(uri.toString()); return true }
            null -> return false
            else -> { CustomTabs.openWithAnyApp(this, uri); return true } // tel:, mailto:, sms:, whatsapp:, geo:, market: …
        }
        if (auth.isOAuthAuthorize(uri)) { auth.startOAuth(uri, webView.url); return true }
        if (auth.isGoogleSignIn(uri)) { CustomTabs.open(this, uri); return true }
        if (WebAppConfig.isInternal(uri)) return false
        if (WebAppConfig.isAppHandoff(uri)) { CustomTabs.openWithAnyApp(this, uri); return true }
        CustomTabs.open(this, uri)
        return true
    }

    private fun openIntentUri(raw: String) {
        try {
            val intent = Intent.parseUri(raw, Intent.URI_INTENT_SCHEME).apply {
                addCategory(Intent.CATEGORY_BROWSABLE)
                component = null
                selector = null
            }
            try {
                startActivity(intent)
            } catch (e: ActivityNotFoundException) {
                val fallback = intent.getStringExtra("browser_fallback_url")
                when {
                    fallback != null -> routeUrl(Uri.parse(fallback)).let { handled -> if (!handled) webView.loadUrl(fallback) }
                    intent.`package` != null -> CustomTabs.openWithAnyApp(this, Uri.parse("market://details?id=${intent.`package`}"))
                    else -> Toast.makeText(this, R.string.no_app_found, Toast.LENGTH_SHORT).show()
                }
            }
        } catch (e: Exception) {
            Toast.makeText(this, R.string.no_app_found, Toast.LENGTH_SHORT).show()
        }
    }

    /** window.open(...) / target="_blank" links. */
    private fun handlePopupUrl(uri: Uri) {
        val url = uri.toString()
        when (uri.scheme?.lowercase()) {
            "blob", "data" -> downloads.onDownloadRequested(webView, url, null, null, null)
            "about", "javascript", null -> Unit
            else -> if (!routeUrl(uri)) webView.loadUrl(url)
        }
    }

    private inner class ZhWebViewClient : WebViewClient() {

        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            if (!request.isForMainFrame) return false
            return routeUrl(request.url)
        }

        override fun onPageStarted(view: WebView, url: String?, favicon: Bitmap?) {
            mainFrameError = false
            downloads.trustedPage = WebAppConfig.isInternal(url)
            pageProgress.isVisible = true
        }

        override fun onPageFinished(view: WebView, url: String?) {
            adminLock?.pageFinished(url)
            pageProgress.isVisible = false
            CookieManager.getInstance().flush()
            downloads.trustedPage = WebAppConfig.isInternal(url)
            if (downloads.trustedPage && !WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
                view.evaluateJavascript(DownloadHelper.INJECT_SCRIPT, null)
            }
            if (!mainFrameError) {
                hideOffline()
                requestSplashDismiss()
            }
        }

        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            if (request.isForMainFrame) {
                mainFrameError = true
                lastFailedUrl = request.url.toString()
                showOffline()
            }
        }

        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            // The website renderer crashed or was killed: rebuild the screen cleanly.
            webViewDead = true
            (view.parent as? ViewGroup)?.removeView(view)
            view.destroy()
            recreate()
            return true
        }
    }

    private inner class ZhChromeClient : WebChromeClient() {

        override fun onProgressChanged(view: WebView, newProgress: Int) {
            pageProgress.setProgress(newProgress, true)
            if (!splashDismissed) splashProgress.setProgress(newProgress, true)
            if (newProgress >= 100) pageProgress.isVisible = false
        }

        override fun onShowFileChooser(
            webView: WebView,
            callback: ValueCallback<Array<Uri>>,
            params: FileChooserParams
        ): Boolean {
            filePathCallback?.onReceiveValue(null)
            filePathCallback = callback
            return try {
                fileChooserLauncher.launch(buildFileChooserIntent(params))
                true
            } catch (e: Exception) {
                filePathCallback = null
                Toast.makeText(this@MainActivity, R.string.no_app_found, Toast.LENGTH_SHORT).show()
                false
            }
        }

        override fun onPermissionRequest(request: PermissionRequest) {
            runOnUiThread { handleWebPermission(request) }
        }

        override fun onPermissionRequestCanceled(request: PermissionRequest) {
            if (pendingWebPermission == request) pendingWebPermission = null
        }

        override fun onCreateWindow(view: WebView, isDialog: Boolean, isUserGesture: Boolean, resultMsg: Message): Boolean {
            val popup = WebView(this@MainActivity)
            popup.webViewClient = object : WebViewClient() {
                private var handled = false
                private fun take(v: WebView, url: String?) {
                    if (handled || url.isNullOrEmpty() || url == "about:blank") return
                    handled = true
                    handlePopupUrl(Uri.parse(url))
                    v.stopLoading()
                    handler.post { v.destroy() }
                }
                override fun shouldOverrideUrlLoading(v: WebView, request: WebResourceRequest): Boolean {
                    take(v, request.url.toString()); return true
                }
                override fun onPageStarted(v: WebView, url: String?, favicon: Bitmap?) { take(v, url) }
            }
            val transport = resultMsg.obj as? WebView.WebViewTransport ?: return false
            transport.webView = popup
            resultMsg.sendToTarget()
            return true
        }

        override fun onShowCustomView(view: View, callback: CustomViewCallback) {
            if (customView != null) { callback.onCustomViewHidden(); return }
            customView = view
            customViewCallback = callback
            fullscreenContainer.addView(view, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
            fullscreenContainer.isVisible = true
            WindowInsetsControllerCompat(window, window.decorView).apply {
                hide(WindowInsetsCompat.Type.systemBars())
                systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            }
        }

        override fun onHideCustomView() = exitFullscreen()

        /** Avoids the grey default "play" poster on videos. */
        override fun getDefaultVideoPoster(): Bitmap = Bitmap.createBitmap(1, 1, Bitmap.Config.ARGB_8888)
    }

    private fun exitFullscreen() {
        val view = customView ?: return
        fullscreenContainer.removeView(view)
        fullscreenContainer.isVisible = false
        customView = null
        customViewCallback?.onCustomViewHidden()
        customViewCallback = null
        WindowInsetsControllerCompat(window, window.decorView).show(WindowInsetsCompat.Type.systemBars())
    }

    // ───────────────────────────── File uploads (photos, videos, audio) ─────────────────────────────

    private fun buildFileChooserIntent(params: WebChromeClient.FileChooserParams): Intent {
        val mimeTypes = params.acceptTypes
            .flatMap { it.split(',') }
            .map { it.trim().lowercase() }
            .filter { it.isNotEmpty() }
            .map { accept ->
                if (accept.startsWith(".")) MimeTypeMap.getSingleton().getMimeTypeFromExtension(accept.drop(1)) ?: "*/*"
                else accept
            }
            .distinct()

        val anyType = mimeTypes.isEmpty() || "*/*" in mimeTypes
        val content = Intent(Intent.ACTION_GET_CONTENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            if (anyType || mimeTypes.size > 1) {
                type = "*/*"
                if (!anyType) putExtra(Intent.EXTRA_MIME_TYPES, mimeTypes.toTypedArray())
            } else {
                type = mimeTypes.first()
            }
            putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.mode == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE)
        }

        val wantsImage = anyType || mimeTypes.any { it.startsWith("image/") }
        val wantsVideo = anyType || mimeTypes.any { it.startsWith("video/") }
        val extras = mutableListOf<Intent>()
        cameraImageFile = null
        cameraImageUri = null
        if (wantsImage) createPhotoCaptureIntent()?.let(extras::add)
        if (wantsVideo) {
            val video = Intent(MediaStore.ACTION_VIDEO_CAPTURE)
            if (video.resolveActivity(packageManager) != null) extras += video
        }

        return Intent.createChooser(content, getString(R.string.file_chooser_title)).apply {
            if (extras.isNotEmpty()) putExtra(Intent.EXTRA_INITIAL_INTENTS, extras.toTypedArray())
        }
    }

    private fun createPhotoCaptureIntent(): Intent? {
        val intent = Intent(MediaStore.ACTION_IMAGE_CAPTURE)
        if (intent.resolveActivity(packageManager) == null) return null
        return try {
            val dir = File(cacheDir, "camera").apply { mkdirs() }
            val file = File(dir, "ZH_${System.currentTimeMillis()}.jpg")
            val uri = FileProvider.getUriForFile(this, "$packageName.fileprovider", file)
            cameraImageFile = file
            cameraImageUri = uri
            intent.apply {
                putExtra(MediaStore.EXTRA_OUTPUT, uri)
                clipData = ClipData.newRawUri("", uri)
                addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
        } catch (e: Exception) {
            null
        }
    }

    private fun onFileChooserResult(resultCode: Int, data: Intent?) {
        val callback = filePathCallback ?: return
        filePathCallback = null
        if (resultCode != RESULT_OK) { callback.onReceiveValue(null); return }

        val uris = mutableListOf<Uri>()
        data?.clipData?.let { clip ->
            for (i in 0 until clip.itemCount) clip.getItemAt(i).uri?.let(uris::add)
        }
        if (uris.isEmpty()) data?.data?.let(uris::add)
        if (uris.isEmpty()) {
            val file = cameraImageFile
            val uri = cameraImageUri
            if (file != null && uri != null && file.exists() && file.length() > 0) uris += uri
        }
        callback.onReceiveValue(if (uris.isEmpty()) null else uris.toTypedArray())
    }

    // ───────────────────────────── Microphone permission (voice recording) ─────────────────────────────

    private fun handleWebPermission(request: PermissionRequest) {
        if (!WebAppConfig.isInternal(request.origin)) { request.deny(); return }

        val extra = request.resources.filter { it == PermissionRequest.RESOURCE_PROTECTED_MEDIA_ID }
        val wantsMic = PermissionRequest.RESOURCE_AUDIO_CAPTURE in request.resources

        if (!wantsMic) {
            if (extra.isEmpty()) request.deny() else request.grant(extra.toTypedArray())
            return
        }
        if (hasPermission(Manifest.permission.RECORD_AUDIO)) {
            request.grant((extra + PermissionRequest.RESOURCE_AUDIO_CAPTURE).toTypedArray())
            return
        }
        pendingWebPermission = request
        pendingExtraGrants = extra
        if (shouldShowRequestPermissionRationale(Manifest.permission.RECORD_AUDIO)) {
            zhDialog()
                .setTitle(R.string.mic_permission_title)
                .setMessage(R.string.mic_permission_message)
                .setPositiveButton(R.string.allow) { _, _ -> micPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO) }
                .setNegativeButton(R.string.cancel) { _, _ -> onMicPermissionResult(false, askSettings = false) }
                .setCancelable(false)
                .show()
        } else {
            micPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
        }
    }

    private fun onMicPermissionResult(granted: Boolean, askSettings: Boolean = true) {
        val request = pendingWebPermission ?: return
        pendingWebPermission = null
        if (granted) {
            request.grant((pendingExtraGrants + PermissionRequest.RESOURCE_AUDIO_CAPTURE).toTypedArray())
            return
        }
        if (pendingExtraGrants.isNotEmpty()) request.grant(pendingExtraGrants.toTypedArray()) else request.deny()
        // Permanently denied → offer to open Settings.
        if (askSettings && !shouldShowRequestPermissionRationale(Manifest.permission.RECORD_AUDIO)) {
            zhDialog()
                .setTitle(R.string.mic_permission_title)
                .setMessage(R.string.mic_permission_settings)
                .setPositiveButton(R.string.open_settings) { _, _ ->
                    startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", packageName, null)))
                }
                .setNegativeButton(R.string.cancel, null)
                .show()
        }
    }

    /** Android 8–9 need storage permission to save into Downloads; Android 10+ do not. */
    fun runWithLegacyStoragePermission(action: () -> Unit) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q || hasPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE)) {
            action()
        } else {
            pendingStorageAction = action
            storagePermissionLauncher.launch(Manifest.permission.WRITE_EXTERNAL_STORAGE)
        }
    }

    private fun hasPermission(permission: String) =
        ContextCompat.checkSelfPermission(this, permission) == PackageManager.PERMISSION_GRANTED

    private fun zhDialog() = AlertDialog.Builder(this, R.style.ThemeOverlay_ZH_Dialog)

    // ───────────────────────────── Back button ─────────────────────────────

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                when {
                    customView != null -> exitFullscreen()
                    webView.canGoBack() -> { hideOffline(); webView.goBack() }
                    else -> {
                        val now = SystemClock.elapsedRealtime()
                        if (now - lastBackPress < 2000) finish()
                        else {
                            lastBackPress = now
                            Toast.makeText(this@MainActivity, R.string.press_back_again, Toast.LENGTH_SHORT).show()
                        }
                    }
                }
            }
        })
    }

    // ───────────────────────────── Splash / loading screen ─────────────────────────────

    private fun startSplash() {
        splashStartedAt = SystemClock.elapsedRealtime()
        splashDismissed = false
        splashOverlay.isVisible = true
        splashOverlay.alpha = 1f

        val glow = findViewById<View>(R.id.splash_glow)
        val logo = findViewById<View>(R.id.splash_logo)
        val title = findViewById<View>(R.id.splash_title)
        val divider = findViewById<View>(R.id.splash_divider)
        val tagline = findViewById<View>(R.id.splash_tagline)
        val lift = resources.displayMetrics.density * 18

        logo.alpha = 0f; logo.scaleX = 0.72f; logo.scaleY = 0.72f
        logo.animate().alpha(1f).scaleX(1f).scaleY(1f).setDuration(900)
            .setInterpolator(OvershootInterpolator(1.2f)).start()

        glow.alpha = 0f
        glowAnimator = ObjectAnimator.ofFloat(glow, View.ALPHA, 0.35f, 1f).apply {
            duration = 1400
            startDelay = 400
            repeatMode = ValueAnimator.REVERSE
            repeatCount = ValueAnimator.INFINITE
            start()
        }

        title.alpha = 0f; title.translationY = lift
        title.animate().alpha(1f).translationY(0f).setStartDelay(380).setDuration(700)
            .setInterpolator(DecelerateInterpolator()).start()

        divider.scaleX = 0f
        divider.animate().scaleX(1f).setStartDelay(700).setDuration(650)
            .setInterpolator(DecelerateInterpolator()).start()

        tagline.alpha = 0f
        tagline.animate().alpha(1f).setStartDelay(950).setDuration(700).start()

        // Safety net: never keep the splash longer than 15 s.
        handler.postDelayed({ dismissSplash() }, 15_000)
    }

    private fun requestSplashDismiss() {
        if (splashDismissed) return
        val elapsed = SystemClock.elapsedRealtime() - splashStartedAt
        val wait = (MIN_SPLASH_MS - elapsed).coerceAtLeast(0)
        handler.postDelayed({ dismissSplash() }, wait)
    }

    private fun dismissSplash(immediate: Boolean = false) {
        if (splashDismissed) return
        splashDismissed = true
        if (immediate) {
            glowAnimator?.cancel()
            splashOverlay.isVisible = false
            return
        }
        splashOverlay.animate().alpha(0f).scaleX(1.06f).scaleY(1.06f).setDuration(480)
            .setInterpolator(DecelerateInterpolator())
            .withEndAction {
                glowAnimator?.cancel()
                splashOverlay.isVisible = false
                splashOverlay.scaleX = 1f; splashOverlay.scaleY = 1f
            }.start()
    }

    // ───────────────────────────── Offline screen ─────────────────────────────

    private fun showOffline() {
        dismissSplash()
        pageProgress.isVisible = false
        retryProgress.isVisible = false
        if (offlineView.isVisible) return
        offlineView.alpha = 0f
        offlineView.isVisible = true
        offlineView.animate().alpha(1f).setDuration(300).start()
    }

    private fun hideOffline() {
        if (!offlineView.isVisible) return
        offlineView.animate().alpha(0f).setDuration(250).withEndAction { offlineView.isVisible = false }.start()
    }

    private fun retry() {
        retryProgress.isVisible = true
        handler.postDelayed({
            if (!isOnline()) {
                retryProgress.isVisible = false
                Toast.makeText(this, R.string.still_offline, Toast.LENGTH_SHORT).show()
                return@postDelayed
            }
            val target = pendingInitialUrl ?: lastFailedUrl ?: webView.url ?: WebAppConfig.START_URL
            pendingInitialUrl = null
            lastFailedUrl = null
            webView.loadUrl(target)
        }, 600)
    }

    private fun isOnline(): Boolean {
        val cm = getSystemService(ConnectivityManager::class.java) ?: return true
        val caps = cm.getNetworkCapabilities(cm.activeNetwork) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    /** Automatically retries when the connection comes back while the offline screen is shown. */
    private fun registerNetworkCallback() {
        if (networkCallback != null) return
        val cm = getSystemService(ConnectivityManager::class.java) ?: return
        val cb = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                handler.post { if (offlineView.isVisible && !retryProgress.isVisible) retry() }
            }
        }
        try {
            cm.registerDefaultNetworkCallback(cb)
            networkCallback = cb
        } catch (e: Exception) { /* ignore */ }
    }

    private fun unregisterNetworkCallback() {
        val cb = networkCallback ?: return
        networkCallback = null
        try { getSystemService(ConnectivityManager::class.java)?.unregisterNetworkCallback(cb) } catch (e: Exception) { }
    }

    private companion object {
        const val MIN_SPLASH_MS = 1800L
    }
}
