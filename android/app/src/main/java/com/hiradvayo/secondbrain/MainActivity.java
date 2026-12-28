package com.hiradvayo.secondbrain;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.TextView;

import java.util.Locale;

/** Shows a SecondBrain server. The library and the AI live on that server, not on the phone. */
public class MainActivity extends Activity {
    private static final String SERVER = "server";

    private SharedPreferences preferences;
    private WebView web;
    private View setup;
    private EditText address;
    private TextView message;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setContentView(R.layout.main);
        preferences = getSharedPreferences("secondbrain", MODE_PRIVATE);
        web = findViewById(R.id.web);
        setup = findViewById(R.id.setup);
        address = findViewById(R.id.address);
        message = findViewById(R.id.message);
        findViewById(R.id.connect).setOnClickListener(v -> connect());
        configureWebView();

        String server = preferences.getString(SERVER, null);
        if (server == null) showSetup(null);
        else open(server, null);
    }

    private void configureWebView() {
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setUserAgentString(settings.getUserAgentString() + " SecondBrainApp/1");
        web.setBackgroundColor(Color.parseColor("#101010"));
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri target = request.getUrl();
                if (isOurServer(target)) return false;
                // Links that leave the server open in the phone's browser.
                String scheme = target.getScheme();
                if ("http".equals(scheme) || "https".equals(scheme)) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, target));
                    } catch (ActivityNotFoundException ignored) {
                        // no browser installed
                    }
                }
                return true;
            }

            @Override
            public void onReceivedError(
                    WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) showSetup(getString(R.string.unreachable));
            }
        });
    }

    private boolean isOurServer(Uri target) {
        String server = preferences.getString(SERVER, null);
        if (server == null) return false;
        Uri ours = Uri.parse(server);
        return ours.getScheme().equals(target.getScheme())
                && ours.getAuthority().equalsIgnoreCase(target.getAuthority());
    }

    private void connect() {
        ServerAddress parsed = ServerAddress.parse(address.getText().toString());
        if (parsed == null) {
            showMessage(getString(R.string.bad_address));
            return;
        }
        preferences.edit().putString(SERVER, parsed.origin).apply();
        open(parsed.origin, parsed.invite);
    }

    private void open(String server, String invite) {
        String language = "fa".equals(Locale.getDefault().getLanguage()) ? "fa" : "en";
        String path = invite == null ? "/dashboard" : "/register#invite=" + invite;
        setup.setVisibility(View.GONE);
        web.setVisibility(View.VISIBLE);
        web.loadUrl(server + "/" + language + path);
    }

    private void showSetup(String text) {
        web.setVisibility(View.GONE);
        setup.setVisibility(View.VISIBLE);
        address.setText(preferences.getString(SERVER, ""));
        showMessage(text);
    }

    private void showMessage(String text) {
        message.setText(text);
        message.setVisibility(text == null ? View.GONE : View.VISIBLE);
    }

    @Override
    @SuppressWarnings("deprecation") // the replacement needs Android 13; we support Android 8
    public void onBackPressed() {
        if (web.getVisibility() == View.VISIBLE && web.canGoBack()) {
            web.goBack();
        } else if (web.getVisibility() == View.VISIBLE) {
            new AlertDialog.Builder(this)
                    .setMessage(R.string.leave)
                    .setPositiveButton(R.string.exit, (d, w) -> finish())
                    .setNeutralButton(R.string.change_server, (d, w) -> showSetup(null))
                    .show();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush(); // stay signed in after the app is closed
    }
}
