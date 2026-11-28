package com.sentinel.secscan.scanner;

/**
 * Thrown by ScannerSupport.get() when a URI's resolved address is
 * private, loopback, or link-local, closing finding I-4 in
 * docs/THREAT_MODEL.md: the scanner engine previously had no protection
 * against being pointed at internal network targets, since
 * WebsiteService.validateUrl only checks URL scheme, not destination.
 *
 * A RuntimeException so get()'s existing `throws Exception` signature
 * doesn't need widening. Each ScanCheck catches it specifically, ahead
 * of its own generic catch, the same pattern SslCertificateCheck already
 * uses for SSLHandshakeException, so a refused target is reported as a
 * clear, distinct finding rather than folded into a vague "could not
 * verify" result.
 */
public class UnsafeScanTargetException extends RuntimeException {

    public UnsafeScanTargetException(String message) {
        super(message);
    }
}
