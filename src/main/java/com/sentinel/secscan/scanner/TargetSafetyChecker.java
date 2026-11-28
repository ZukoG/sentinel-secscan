package com.sentinel.secscan.scanner;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;

/**
 * Closes finding I-4 in docs/THREAT_MODEL.md. Resolves a URI's host and
 * refuses to connect if any resolved address is private (RFC 1918),
 * loopback, or link-local (this also covers the AWS/cloud metadata
 * endpoint, 169.254.169.254, a link-local address), so the scanner
 * engine can't be used to reach internal infrastructure the registering
 * user could not otherwise access directly.
 *
 * Checking every address InetAddress.getAllByName() returns, not just
 * the first, matters: a hostname can have multiple DNS records, and only
 * checking the first would let an attacker hide an unsafe address behind
 * an additional safe-looking one.
 *
 * allowLoopbackTargets exists purely for tests: every existing scanner
 * test (and ScanServiceIntegrationTest's full orchestration test) points
 * at a local HttpServer on "localhost" for deterministic results, which
 * is itself a loopback address. Defaults to false (the real, enforced
 * behavior); only test wiring ever sets it true, explicitly and visibly,
 * never silently. Private/site-local/link-local ranges are never
 * exempted by this flag, tests never need to touch those ranges, so
 * narrowing the escape hatch to loopback only keeps the real guard
 * meaningfully intact.
 */
@Component
public class TargetSafetyChecker {

    private final boolean allowLoopbackTargets;

    public TargetSafetyChecker(@Value("${sentinel.scanner.allow-loopback-targets:false}") boolean allowLoopbackTargets) {
        this.allowLoopbackTargets = allowLoopbackTargets;
    }

    public void assertSafe(URI uri) throws UnknownHostException {
        String host = uri.getHost();
        if (host == null) {
            throw new UnsafeScanTargetException("Refusing to scan " + uri + ", it has no host.");
        }

        for (InetAddress address : InetAddress.getAllByName(host)) {
            if (address.isLoopbackAddress() && allowLoopbackTargets) {
                continue;
            }
            if (address.isLoopbackAddress() || address.isLinkLocalAddress()
                    || address.isSiteLocalAddress() || address.isAnyLocalAddress()) {
                throw new UnsafeScanTargetException(
                        "Refusing to scan " + host + ", it resolves to a private or internal address ("
                                + address.getHostAddress() + ").");
            }
        }
    }
}
