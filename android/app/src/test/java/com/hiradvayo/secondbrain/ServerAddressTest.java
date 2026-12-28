package com.hiradvayo.secondbrain;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import org.junit.Test;

public class ServerAddressTest {
    private static String origin(String input) {
        ServerAddress address = ServerAddress.parse(input);
        return address == null ? null : address.origin;
    }

    @Test
    public void publicHostsUseHttps() {
        assertEquals("https://brain.example.com", origin(" brain.example.com/ "));
        assertEquals("https://brain.example.com:8443", origin("https://Brain.Example.com:8443/fa"));
        assertNull(origin("http://brain.example.com"));
    }

    @Test
    public void homeNetworkMayUseHttp() {
        assertEquals("http://192.168.1.20:8080", origin("192.168.1.20:8080"));
        assertEquals("http://10.0.2.2:8080", origin("http://10.0.2.2:8080"));
        assertEquals("http://my-mac.local:8080", origin("my-mac.local:8080"));
    }

    @Test
    public void lookalikesAreNotLocal() {
        assertNull(origin("http://10.example.com"));
        assertNull(origin("http://192.168.1.1.example.com"));
        assertNull(origin("http://172.32.0.1"));
    }

    @Test
    public void rubbishIsRefused() {
        assertNull(origin(""));
        assertNull(origin("not an address"));
        assertNull(origin("ftp://192.168.1.2"));
        assertNull(origin("https://user:pass@example.com"));
    }

    @Test
    public void invitationLinkKeepsTheToken() {
        ServerAddress address =
                ServerAddress.parse("http://192.168.1.20:8080/en/register#invite=ab_C-9");
        assertEquals("http://192.168.1.20:8080", address.origin);
        assertEquals("ab_C-9", address.invite);
        assertNull(ServerAddress.parse("example.com").invite);
    }
}
