package com.mrzestaro.zestseva

import android.Manifest
import android.annotation.SuppressLint
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.webkit.*
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

/** Zestseva: the web app (always up to date) in a WebView, with system notifications for invitations. */
class MainActivity : AppCompatActivity() {
    private lateinit var web: WebView
    private val home = "https://zestaro.foo.ng/Zestseva/app/"
    private var fileCb: ValueCallback<Array<Uri>>? = null
    private var nid = 1

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= 26) getSystemService(NotificationManager::class.java)
            .createNotificationChannel(NotificationChannel("zs", "Invitations & updates", NotificationManager.IMPORTANCE_HIGH))
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
        web = WebView(this)
        setContentView(web)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.databaseEnabled = true
        web.setBackgroundColor(0xFFFBF8EC.toInt())
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(v: WebView, cb: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
                fileCb?.onReceiveValue(null); fileCb = cb
                return try { startActivityForResult(p.createIntent(), 7); true } catch (e: Exception) { fileCb = null; false }
            }
        }
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val u = request.url
                if (u.scheme == "tel") { startActivity(Intent(Intent.ACTION_DIAL, u)); return true }
                if (u.host == "zestaro.foo.ng" && u.path?.startsWith("/Zestseva/app") == true) return false
                startActivity(Intent(Intent.ACTION_VIEW, u)); return true
            }
            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                if (request.isForMainFrame) view.loadData("<body style='font-family:sans-serif;background:#14361F;color:#e8f2df;padding:40px;text-align:center'><h2>You're offline</h2><p>Zestseva needs the internet.</p><p><a style='color:#f6d32d' href='$home'>Try again</a></p></body>", "text/html", "utf-8")
            }
        }
        web.addJavascriptInterface(Bridge(), "ZestsevaAndroid")
        if (savedInstanceState == null) web.loadUrl(home + (intent.getStringExtra("hash") ?: "")) else web.restoreState(savedInstanceState)
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(req: Int, res: Int, data: Intent?) {
        super.onActivityResult(req, res, data)
        if (req == 7) { fileCb?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data)); fileCb = null }
    }

    override fun onNewIntent(i: Intent) { super.onNewIntent(i); i.getStringExtra("hash")?.let { web.loadUrl(home + it) } }

    inner class Bridge {
        @JavascriptInterface fun notify(title: String, body: String) {
            val pi = PendingIntent.getActivity(this@MainActivity, 0, Intent(this@MainActivity, MainActivity::class.java).putExtra("hash", "#/notifications"),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            val n = NotificationCompat.Builder(this@MainActivity, "zs").setSmallIcon(android.R.drawable.ic_popup_reminder)
                .setContentTitle(title).setContentText(body).setStyle(NotificationCompat.BigTextStyle().bigText(body))
                .setAutoCancel(true).setContentIntent(pi).setPriority(NotificationCompat.PRIORITY_HIGH).build()
            try { NotificationManagerCompat.from(this@MainActivity).notify(nid++, n) } catch (_: SecurityException) {}
        }
        @JavascriptInterface fun openUrl(url: String) { runOnUiThread { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) } }
    }

    override fun onSaveInstanceState(outState: Bundle) { super.onSaveInstanceState(outState); web.saveState(outState) }
    @Suppress("DEPRECATION", "OVERRIDE_DEPRECATION") override fun onBackPressed() { if (web.canGoBack()) web.goBack() else super.onBackPressed() }
}
