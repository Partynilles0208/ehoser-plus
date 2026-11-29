package de.ehoser.plus;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

public class MainActivity extends Activity {
    private static final String START_URL_ONLINE = "https://ehoser.de/mobile/";
    private static final String CHAT_APP_URL = "https://ehoser.de/chat/?app=1";
    private static final String SNAPSHOT_FILE = "offline_snapshot.json";
    private static final int REQ_FILE_CHOOSER = 1001;
    private static final int REQ_MEDIA_PERMS = 1002;

    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;
    private PermissionRequest pendingWebPermission;
    private boolean triedCacheFallback = false;

    public class OfflineBridge {
        @JavascriptInterface
        public void saveOfflineSnapshot(String json) {
            if (json == null || json.isEmpty()) return;
            try {
                File f = new File(getFilesDir(), SNAPSHOT_FILE);
                try (FileOutputStream fos = new FileOutputStream(f)) {
                    fos.write(json.getBytes(StandardCharsets.UTF_8));
                }
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public String getOfflineSnapshot() {
            try {
                File f = new File(getFilesDir(), SNAPSHOT_FILE);
                if (!f.exists()) return "{}";
                byte[] buf = new byte[4096];
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                try (FileInputStream fis = new FileInputStream(f)) {
                    int n;
                    while ((n = fis.read(buf)) > 0) {
                        bos.write(buf, 0, n);
                    }
                }
                return new String(bos.toByteArray(), StandardCharsets.UTF_8);
            } catch (Exception e) {
                return "{}";
            }
        }

        @JavascriptInterface
        public boolean isOnline() {
            return isNetworkAvailable();
        }

        @JavascriptInterface
        public void retryOnline() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    triedCacheFallback = false;
                    if (isNetworkAvailable()) {
                        webView.getSettings().setCacheMode(WebSettings.LOAD_DEFAULT);
                        webView.loadUrl(START_URL_ONLINE);
                    } else {
                        webView.getSettings().setCacheMode(WebSettings.LOAD_CACHE_ELSE_NETWORK);
                        webView.loadUrl(CHAT_APP_URL);
                    }
                }
            });
        }
    }

    private boolean isNetworkAvailable() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return false;
            Network active = cm.getActiveNetwork();
            if (active == null) return false;
            NetworkCapabilities caps = cm.getNetworkCapabilities(active);
            return caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
        } catch (Exception e) {
            return false;
        }
    }

    private String buildNativeOfflineReaderHtml() {
        return "<!DOCTYPE html><html lang='de'><head><meta charset='utf-8'/>"
            + "<meta name='viewport' content='width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no'/>"
            + "<style>"
            + "*{box-sizing:border-box}body{margin:0;background:#090704;color:#f3eadb;font-family:system-ui,-apple-system,sans-serif;height:100vh;display:flex;flex-direction:column}"
            + ".top{padding:14px 16px;background:#120e07;border-bottom:1px solid rgba(245,158,11,.25);display:flex;align-items:center;justify-content:space-between;gap:10px}"
            + ".brand{font-weight:800;font-size:19px;color:#f5b82e}.badge{padding:6px 10px;border-radius:10px;background:rgba(245,158,11,.15);border:1px solid rgba(245,158,11,.4);color:#fde68a;font-size:12px;font-weight:700}"
            + ".btn{padding:10px 14px;border-radius:12px;border:none;background:linear-gradient(135deg,#fde68a,#e59f1c);color:#140e04;font-weight:800;font-size:14px}"
            + ".list{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:10px}"
            + ".card{padding:14px;border-radius:16px;background:#151109;border:1px solid rgba(245,158,11,.25)}"
            + ".title{font-weight:700;font-size:16px;color:#fff4c2}.sub{font-size:13px;color:#b8ab96;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
            + ".msg{padding:12px 14px;border-radius:16px;background:#1a140a;border:1px solid rgba(245,158,11,.18);margin-bottom:8px;max-width:88%}"
            + ".own{align-self:flex-end;background:rgba(245,158,11,.18);border-color:rgba(245,158,11,.4)}"
            + ".sender{font-size:12px;font-weight:700;color:#f5b82e;margin-bottom:4px}.body{font-size:15px;line-height:1.45;word-break:break-word}"
            + "</style></head><body>"
            + "<div class='top'><div><div class='brand'>ehoser plus</div><div style='font-size:12px;color:#b8ab96'>Offline · Gespeicherte Chats (Nur Lesen)</div></div>"
            + "<button class='btn' onclick='window.EhoserAndroid.retryOnline()'>Verbinden</button></div>"
            + "<div class='list' id='app'></div>"
            + "<script>"
            + "let snap={};try{snap=JSON.parse(window.EhoserAndroid.getOfflineSnapshot()||'{}');}catch{}"
            + "const cache=snap.cache||{};const threads=cache.threads||[];const msgs=cache.messagesByThread||{};"
            + "const app=document.getElementById('app');"
            + "function showList(){if(!threads.length){app.innerHTML=\"<div class='card'><div class='title'>Keine gespeicherten Chats auf diesem Gerät</div><div class='sub'>Bitte verbinde dich einmal mit dem Internet, um deine Chats zu laden.</div></div>\";return;}"
            + "app.innerHTML=threads.map(t=>`<div class='card' onclick=\\\"showRoom('${String(t.id).replace(/'/g,'')}')\\\"><div class='title'>${(t.peer_display_name||t.name||'Chat').replace(/</g,'&lt;')}</div><div class='sub'>${(t.last_message||'Gespeicherter Chat').replace(/</g,'&lt;')}</div></div>`).join('');}"
            + "function showRoom(id){const t=threads.find(x=>x.id===id);const arr=msgs[id]||[];app.innerHTML=`<button class='badge' style='align-self:flex-start;margin-bottom:6px' onclick='showList()'>← Zurück</button><div class='title' style='margin-bottom:8px'>${(t?(t.peer_display_name||t.name):'Chat').replace(/</g,'&lt;')}</div>`+(arr.length?arr.map(m=>`<div class='msg ${m.is_own?'own':''}'><div class='sender'>${String(m.sender||'').replace(/</g,'&lt;')}</div><div class='body'>${String(m.body||'').replace(/</g,'&lt;')}</div></div>`).join(''):\"<div class='card'><div class='sub'>Für diesen Chat sind lokal noch keine Nachrichten gespeichert.</div></div>\")+\"<div class='badge' style='margin-top:8px;text-align:center'>Offline – Schreiben erst wieder mit Internet möglich</div>\";}"
            + "showList();"
            + "</script></body></html>";
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        w.setStatusBarColor(Color.parseColor("#090704"));
        w.setNavigationBarColor(Color.parseColor("#090704"));

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#090704"));
        root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets insets) {
                if (Build.VERSION.SDK_INT >= 30) {
                    Insets sys = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.ime() | WindowInsets.Type.displayCutout()
                    );
                    v.setPadding(sys.left, sys.top, sys.right, sys.bottom);
                    return WindowInsets.CONSUMED;
                } else {
                    v.setPadding(
                        insets.getSystemWindowInsetLeft(),
                        insets.getSystemWindowInsetTop(),
                        insets.getSystemWindowInsetRight(),
                        insets.getSystemWindowInsetBottom()
                    );
                    return insets.consumeSystemWindowInsets();
                }
            }
        });

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#090704"));
        webView.addJavascriptInterface(new OfflineBridge(), "EhoserAndroid");
        root.addView(webView, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ));
        setContentView(root);

        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(webView, true);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(true);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(false);
        settings.setTextZoom(112);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        String defaultUa = settings.getUserAgentString();
        if (defaultUa == null) defaultUa = "";
        if (!defaultUa.contains("EhoserPlusApp")) {
            settings.setUserAgentString((defaultUa + " EhoserPlusApp/1.0").trim());
        }

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri == null) return false;
                String host = uri.getHost();
                if (host != null && (host.equalsIgnoreCase("ehoser.de") || host.endsWith(".ehoser.de"))) {
                    return false;
                }
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (Exception ignored) {
                }
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                CookieManager.getInstance().flush();
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                super.onReceivedError(view, request, error);
                if (request != null && request.isForMainFrame()) {
                    if (!triedCacheFallback) {
                        triedCacheFallback = true;
                        view.getSettings().setCacheMode(WebSettings.LOAD_CACHE_ELSE_NETWORK);
                        view.loadUrl(CHAT_APP_URL);
                    } else {
                        view.loadDataWithBaseURL("https://ehoser.de/offline/", buildNativeOfflineReaderHtml(), "text/html", "UTF-8", null);
                    }
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        Uri origin = request.getOrigin();
                        if (origin == null || origin.getHost() == null || !origin.getHost().endsWith("ehoser.de")) {
                            request.deny();
                            return;
                        }
                        if (hasMediaPermissions()) {
                            request.grant(request.getResources());
                        } else {
                            if (pendingWebPermission != null) {
                                try { pendingWebPermission.deny(); } catch (Exception ignored) {}
                            }
                            pendingWebPermission = request;
                            ensureMediaPermissions();
                        }
                    }
                });
            }

            @Override
            public void onPermissionRequestCanceled(PermissionRequest request) {
                if (pendingWebPermission == request) {
                    pendingWebPermission = null;
                }
            }

            @Override
            public boolean onShowFileChooser(
                WebView webView,
                ValueCallback<Uri[]> callback,
                FileChooserParams fileChooserParams
            ) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                try {
                    Intent intent = fileChooserParams.createIntent();
                    startActivityForResult(intent, REQ_FILE_CHOOSER);
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
                return true;
            }
        });

        ensureMediaPermissions();
        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else if (isNetworkAvailable()) {
            settings.setCacheMode(WebSettings.LOAD_DEFAULT);
            webView.loadUrl(START_URL_ONLINE);
        } else {
            triedCacheFallback = true;
            settings.setCacheMode(WebSettings.LOAD_CACHE_ELSE_NETWORK);
            webView.loadUrl(CHAT_APP_URL);
        }
    }

    private boolean hasMediaPermissions() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return true;
        return checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED
            && checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
    }

    private void ensureMediaPermissions() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return;
        List<String> needed = new ArrayList<>();
        if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            needed.add(Manifest.permission.CAMERA);
        }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            needed.add(Manifest.permission.RECORD_AUDIO);
        }
        if (!needed.isEmpty()) {
            requestPermissions(needed.toArray(new String[0]), REQ_MEDIA_PERMS);
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_MEDIA_PERMS && pendingWebPermission != null) {
            PermissionRequest req = pendingWebPermission;
            pendingWebPermission = null;
            if (hasMediaPermissions()) {
                req.grant(req.getResources());
            } else {
                req.deny();
            }
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_FILE_CHOOSER) {
            if (filePathCallback == null) return;
            Uri[] results = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
