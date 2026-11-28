# ADR 0005: Resolve-and-reject guard against private/internal scan targets

## Status
Accepted (Day 22)

## Context
Finding I-4 in `docs/THREAT_MODEL.md` (HIGH, the highest-severity
unmitigated finding in that document, and roadmap item 1 in
`docs/ROADMAP.md`): `WebsiteService.validateUrl` only checks that a
registered URL is well-formed and uses http or https, nothing resolves
the hostname or rejects private, loopback, or link-local address ranges
before the scanner engine makes a real outbound connection to it. A
registered URL pointing at internal infrastructure the server can reach
(a cloud metadata endpoint, another container on the same network, the
application's own admin surface) would be scanned exactly like any
public site, and the findings returned (status codes, headers, TLS
certificate details) are enough to fingerprint an internal service
without ever seeing its response body, the classic SSRF pattern.

A check-once-at-registration fix would miss two real cases the threat
model's own recommended mitigation calls out specifically: DNS
rebinding (a hostname resolves to a public address when registered, a
private one later, when actually scanned) and a malicious mid-chain
redirect (`RedirectAnalysisCheck` follows a chain manually; a `Location`
header on hop 3 could point anywhere, including somewhere the original
URL never did).

## Decision
`TargetSafetyChecker.assertSafe(URI)` resolves the URI's host via
`InetAddress.getAllByName` and refuses to proceed if *any* resolved
address (not just the first, a hostname can carry multiple DNS records)
is loopback, link-local, site-local (the JDK's own name for RFC 1918
private ranges), or the wildcard any-local address. It's called from
`ScannerSupport.get()`, the single chokepoint every check's request,
and every redirect hop `RedirectAnalysisCheck` follows, already goes
through, so one guard in one place covers all six checks and every hop
of a redirect chain, not just the originally registered URL, with no
changes needed to `ScannerEngine` or the checks' own control flow.
A refused target throws `UnsafeScanTargetException`, which each check
catches ahead of its own generic catch (the same pattern
`SslCertificateCheck` already used for `SSLHandshakeException`),
reporting a clear `HIGH` finding rather than a vague "could not verify."

A direct consequence worth being upfront about: every existing scanner
test, and `ScanServiceIntegrationTest`'s full orchestration test, points
at a local `HttpServer` on `localhost` for deterministic results, itself
a loopback address, exactly what this guard now refuses by default.
`TargetSafetyChecker` takes a narrow, explicit `allowLoopbackTargets`
flag (`sentinel.scanner.allow-loopback-targets`, defaults to `false`,
the real and only production behavior), used only by test wiring,
visibly and deliberately, and limited to loopback only, private/
site-local/link-local ranges stay refused unconditionally regardless of
the flag, since no test ever needs to touch those ranges.

## Alternatives considered
- **Validate only once, at website registration** (inside
  `WebsiteService.validateUrl`). Simpler, and worth keeping as a future
  fast-fail addition, but rejected as the *only* control: it does
  nothing against DNS rebinding or a malicious mid-chain redirect, both
  explicitly named in the threat model's own recommended mitigation as
  exactly what "re-checked per redirect hop" is for.
- **Enforce this at the network/infrastructure layer** (a firewall
  rule, egress filtering, Docker network isolation). Out of this
  application's own control, and this project's actual deployment is
  still Docker Compose, not yet a live cloud account with a real
  network boundary to configure (`docs/CLOUD_ARCHITECTURE.md` Section
  1). This is also a distinct concern from finding T-1 (no TLS
  termination/ingress yet), not a substitute for a code-level guard.
- **A hand-rolled CIDR blocklist of "known bad" ranges.** Rejected:
  inherently incomplete (new private ranges, IPv6 equivalents, a range
  someone forgot to list) and more code to maintain than reusing the
  JDK's own `InetAddress` classification methods, which already encode
  these definitions correctly.
- **Rearchitect every existing test off local loopback servers**
  (Testcontainers, a routable test fixture, mocked DNS). Rejected: this
  project made a deliberate, repeated choice since Day 2 never to use
  Testcontainers or H2, preferring a real local `HttpServer` for
  determinism (see the testing notes throughout Days 7 to 14).
  Reaching for a non-loopback address for a throwaway local test server
  isn't practically achievable portably across Windows and Linux lab
  PCs (NFR-5) either. The narrow, explicit, logged-in-code test
  exemption is the pragmatic choice consistent with that existing
  philosophy, not a weakening of it.

## Consequences
- Closes finding I-4. The scanner engine can no longer be pointed at
  loopback, link-local, or RFC 1918 private addresses, checked at the
  moment of every real connection, not just once at registration.
- A refused target now surfaces as its own clear `HIGH` finding per
  check (`"Refusing to scan ..., it resolves to a private or internal
  address (...)"`), not folded into the generic `MEDIUM` "could not
  verify" path every check already had for unrelated network failures.
- `sentinel.scanner.allow-loopback-targets` is a new, documented
  property (`application.properties`), defaulting to the safe,
  enforced value; only test configuration ever overrides it, and only
  for loopback, never for private or link-local ranges.
- Every `ScanCheck` constructor gained a `TargetSafetyChecker`
  parameter alongside its existing `HttpClient`, a small, mechanical
  change across all six, not a sign the Strategy pattern from
  [ADR 0004](0004-strategy-pattern-for-the-scanner-engine.md) needed
  revisiting, adding a new check still requires no changes to
  `ScannerEngine` or any existing check.
- `WebsiteService.validateUrl` is unchanged. A registration-time
  fast-fail for the obvious case (an internal-looking URL rejected with
  a 400 before a scan is even triggered) remains a reasonable, smaller
  future addition, listed as a follow-up rather than done here, since
  the scan-time guard above is already the real, DNS-rebinding-resistant
  security boundary.
