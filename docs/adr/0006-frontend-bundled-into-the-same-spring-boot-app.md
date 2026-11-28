# ADR 0006: Serve the frontend from the same Spring Boot app, not a separate service

## Status
Accepted (frontend build, issues #73-#75)

## Context
The frontend (`frontend/`, React + TypeScript + Vite + Tailwind +
react-three-fiber) needed a deployment story once it existed as more
than a local `npm run dev` process: something `docker compose up` and
a production container both actually serve.

The two realistic options were bundling the built SPA into the existing
Spring Boot app's own static resources, or running it as its own
container (an Nginx or Node static-file server) alongside the API.

## Decision
`infra/docker/Dockerfile` gained a `frontend-build` stage
(`node:22-alpine`, `npm ci && npm run build`), and the existing Maven
stage copies that stage's `dist/` output into
`src/main/resources/static/` before `./mvnw package`. Spring Boot
already serves `static/**` from the classpath at the web root with no
new dependency (`spring-boot-starter-webmvc` already does this), so the
built jar serves the SPA and the API from one process, one container,
one port, no `infra/docker-compose.yml` changes needed at all, the
`app` service's build context already covers `frontend/` since it's
already `..` (the repo root) relative to `infra/`.

`SecurityConfig` scopes its JWT requirement to `/api/**` specifically
(added in #73) so the SPA's own static shell loads without a token it
can't have yet, and `SpaWebConfig`'s `PathResourceResolver` (also #73)
serves a real file when one exists on disk and falls back to
`index.html` only when it doesn't, the standard way to support
client-side routes surviving a direct navigation or refresh.

For local dev without Docker, `frontend/vite.config.ts` proxies
`/api/**` to `http://localhost:8080`, so the Vite dev server is also
same-origin from the browser's perspective, no CORS configuration
needed there either.

## Alternatives considered
- **A separate frontend container** (Nginx or a small Node server
  serving `dist/`, its own entry in `infra/docker-compose.yml`, fronted
  by its own port or a reverse proxy). Rejected: the frontend and API
  would then be different origins (different ports at minimum), forcing
  CORS configuration onto `SecurityConfig` that doesn't exist anywhere
  in this project today, for every environment (local dev, Docker
  Compose, and eventually the Kubernetes manifests in `infra/k8s/`,
  which `docs/CLOUD_ARCHITECTURE.md` already flags as not yet fronted
  by any Ingress/TLS, finding T-1 in `docs/THREAT_MODEL.md`). A second
  container is also a second thing to build, version, and keep in sync
  with the API it talks to, for an app this size that's complexity with
  no real benefit to offset the CORS surface it opens.
- **Serve the frontend as a GitHub Pages / static-hosting deployment,
  calling the API cross-origin.** Same CORS problem as above, plus it
  would split "where is this app" across two separate deployment
  targets for what is, to a user, one single-page application.
- **A reverse proxy (e.g. Nginx) in front of both, same origin via
  path-based routing.** Would solve the CORS problem too, but adds a
  whole new piece of infrastructure (another container, another config
  file to maintain, another thing that can misroute) to solve a problem
  the Spring Boot app's own classpath static-resource serving already
  solves for free, with code this project already has (`SpaWebConfig`,
  from #73).

## Consequences
- One container, one port, no CORS configuration anywhere in
  `SecurityConfig`, in dev or production.
- The Docker build is now slower (an added `npm ci` + `npm run build`
  stage), a real cost accepted for the simplicity gained; Docker's own
  layer caching keeps this cheap on repeat builds where only backend
  source changed, since the `COPY frontend/package.json
  frontend/package-lock.json` step is cached independently of
  `COPY frontend .`.
- A production deployment needs Node only at image-build time, never at
  runtime, the final runtime stage is still the plain `eclipse-temurin
  :25-jre` image with just the fat jar, unchanged.
- `docs/DEPLOYMENT.md` gained a short prerequisite note: a non-Docker
  frontend-only dev loop needs Node 20+ installed locally (for
  `npm run dev`), the Docker Compose path (the primary one) still needs
  nothing beyond Docker Desktop, since the frontend build happens
  inside the image, not on the host.
- If the frontend and backend ever need to scale independently (the
  frontend is static and trivially cheap to serve at any scale, the
  backend is the actual compute cost), revisiting this decision in favor
  of a separate static-hosting target becomes reasonable, but that's a
  real scaling problem to have, not a concern for this project's actual
  current deployment (`docs/CLOUD_ARCHITECTURE.md` Section 1 already
  marks the current setup as Docker Compose, documentation-grade
  Terraform/Kubernetes beyond that).
