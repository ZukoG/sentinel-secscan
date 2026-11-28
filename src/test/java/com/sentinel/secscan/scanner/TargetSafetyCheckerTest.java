package com.sentinel.secscan.scanner;

import org.junit.jupiter.api.Test;

import java.net.URI;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Literal IP addresses in the test URIs below (never hostnames needing a
 * real DNS lookup, "localhost" aside, which resolves via the local
 * resolver, not the network) keep this deterministic and offline, same
 * reasoning as every other check's evaluate()-only test.
 */
class TargetSafetyCheckerTest {

    @Test
    void loopbackIsRefusedByDefault() {
        TargetSafetyChecker checker = new TargetSafetyChecker(false);

        assertThatThrownBy(() -> checker.assertSafe(URI.create("http://127.0.0.1:8080/")))
                .isInstanceOf(UnsafeScanTargetException.class)
                .hasMessageContaining("private or internal address");
    }

    @Test
    void loopbackIsAllowedWhenExplicitlyPermitted() {
        TargetSafetyChecker checker = new TargetSafetyChecker(true);

        assertThatCode(() -> checker.assertSafe(URI.create("http://localhost:8080/")))
                .doesNotThrowAnyException();
    }

    @Test
    void privateRfc1918AddressIsAlwaysRefused() {
        TargetSafetyChecker checker = new TargetSafetyChecker(true);

        assertThatThrownBy(() -> checker.assertSafe(URI.create("http://10.0.0.5/")))
                .isInstanceOf(UnsafeScanTargetException.class);
        assertThatThrownBy(() -> checker.assertSafe(URI.create("http://172.16.0.1/")))
                .isInstanceOf(UnsafeScanTargetException.class);
        assertThatThrownBy(() -> checker.assertSafe(URI.create("http://192.168.1.1/")))
                .isInstanceOf(UnsafeScanTargetException.class);
    }

    @Test
    void linkLocalAddressIsAlwaysRefused() {
        TargetSafetyChecker checker = new TargetSafetyChecker(true);

        // 169.254.169.254: the AWS/GCP/Azure cloud metadata endpoint, the
        // single most common real-world SSRF target this guard exists for.
        assertThatThrownBy(() -> checker.assertSafe(URI.create("http://169.254.169.254/")))
                .isInstanceOf(UnsafeScanTargetException.class);
    }

    @Test
    void anyLocalAddressIsAlwaysRefused() {
        TargetSafetyChecker checker = new TargetSafetyChecker(true);

        assertThatThrownBy(() -> checker.assertSafe(URI.create("http://0.0.0.0/")))
                .isInstanceOf(UnsafeScanTargetException.class);
    }

    @Test
    void publicAddressIsSafe() {
        TargetSafetyChecker checker = new TargetSafetyChecker(false);

        // 8.8.8.8: a stable, well-known public address, used only as a
        // literal IP so this needs no real DNS lookup either.
        assertThatCode(() -> checker.assertSafe(URI.create("http://8.8.8.8/")))
                .doesNotThrowAnyException();
    }

    @Test
    void uriWithNoHostIsRefused() {
        TargetSafetyChecker checker = new TargetSafetyChecker(true);

        assertThatThrownBy(() -> checker.assertSafe(URI.create("mailto:nobody@example.com")))
                .isInstanceOf(UnsafeScanTargetException.class);
    }
}
