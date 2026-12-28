package com.hiradvayo.secondbrain;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Reads what the user typed: a server address, or a whole invitation link. */
final class ServerAddress {
    private static final Pattern IPV4 =
            Pattern.compile("(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})");
    private static final Pattern INVITE = Pattern.compile("invite=([A-Za-z0-9_-]{1,200})");

    /** Scheme, host and port only, for example "https://brain.example.com". */
    final String origin;
    /** The invitation token, or null. */
    final String invite;

    private ServerAddress(String origin, String invite) {
        this.origin = origin;
        this.invite = invite;
    }

    /** Returns null when the text is not an address this app will connect to. */
    static ServerAddress parse(String input) {
        String text = input == null ? "" : input.trim();
        if (text.isEmpty()) return null;
        boolean hasScheme = text.contains("://");
        try {
            URI uri = new URI(hasScheme ? text : "https://" + text);
            String host = uri.getHost();
            String scheme = uri.getScheme().toLowerCase(Locale.ROOT);
            if (host == null || uri.getUserInfo() != null) return null;
            host = host.toLowerCase(Locale.ROOT);

            boolean local = isLocal(host);
            // A home server typed without a scheme almost certainly has no certificate.
            if (!hasScheme && local) scheme = "http";
            if (!scheme.equals("https") && !(scheme.equals("http") && local)) return null;

            String port = uri.getPort() == -1 ? "" : ":" + uri.getPort();
            String fragment = uri.getFragment();
            Matcher invite = INVITE.matcher(fragment == null ? "" : fragment);
            return new ServerAddress(
                    scheme + "://" + host + port, invite.find() ? invite.group(1) : null);
        } catch (URISyntaxException e) {
            return null;
        }
    }

    /** Addresses that only exist on this device, a home network or a private VPN. */
    static boolean isLocal(String host) {
        if (host.equals("localhost") || host.endsWith(".local")) return true;
        Matcher m = IPV4.matcher(host);
        if (!m.matches()) return false;
        int a = Integer.parseInt(m.group(1));
        int b = Integer.parseInt(m.group(2));
        return a == 10
                || a == 127
                || (a == 192 && b == 168)
                || (a == 172 && b >= 16 && b <= 31)
                || (a == 100 && b >= 64 && b <= 127); // Tailscale and similar
    }
}
