# Keep the JavaScript bridge used for blob/data downloads
-keepattributes JavascriptInterface
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.zhinvites.app.DownloadHelper$Bridge { *; }
