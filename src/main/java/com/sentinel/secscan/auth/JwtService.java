package com.sentinel.secscan.auth;

import com.sentinel.secscan.domain.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.util.Date;

/**
 * Issues and validates the app's own JWTs, HS256 signed with a secret from
 * config (sentinel.jwt.secret). This is a self-issued-token setup, not an
 * OAuth2/JOSE resource server, that's for validating tokens issued by an
 * external identity provider.
 */
@Service
public class JwtService {

    private final Key signingKey;
    private final long expirationMs;

    public JwtService(
            @Value("${sentinel.jwt.secret}") String secret,
            @Value("${sentinel.jwt.expiration-ms}") long expirationMs) {
        this.signingKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = expirationMs;
    }

    public String generateToken(User user) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + expirationMs);

        return Jwts.builder()
                .setSubject(user.getEmail())
                .setIssuedAt(now)
                .setExpiration(expiry)
                .signWith(signingKey, SignatureAlgorithm.HS256)
                .compact();
    }

    public String extractEmail(String token) {
        return parseClaims(token).getSubject();
    }

    public boolean isTokenValid(String token) {
        try {
            parseClaims(token);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }

    private Claims parseClaims(String token) {
        // jjwt 0.13.0 removed Jwts.parserBuilder()/parseClaimsJws() (deprecated
        // since 0.12, now gone), replaced by this builder/verify/parse chain.
        // Everything else in this file (setSubject/setIssuedAt/signWith with
        // an explicit algorithm) is still deprecated-but-present in 0.13.0,
        // left as-is rather than an unrelated opportunistic rewrite.
        return Jwts.parser()
                .verifyWith((SecretKey) signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
