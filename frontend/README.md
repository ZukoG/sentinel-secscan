# Sentinel frontend

React + TypeScript + Vite. A dark, interactive scanning experience for
the Sentinel API, built around a 3D scene where the registered site's
scan happens "through" the robot's glowing eye.

## Local development

```bash
npm install
npm run dev
```

Needs the backend running separately (`docker compose -f
../infra/docker-compose.yml up`, from the repo root) for anything past
the login screen to work. `vite.config.ts` proxies `/api/**` to
`http://localhost:8080`, so no CORS configuration is needed, in dev or
in production (see [ADR 0006](../docs/adr/0006-bundle-the-frontend-into-the-spring-boot-app.md)
once it's written for the full reasoning).

## Build

```bash
npm run build
```

In production this isn't run standalone, `infra/docker/Dockerfile`
builds it and copies the output into the Spring Boot app's static
resources, so the whole application (API + frontend) ships as one
container. See the repo root [README](../README.md) and
[`docs/DEPLOYMENT.md`](../docs/DEPLOYMENT.md).

## Stack

- React 19 + TypeScript + Vite
- Tailwind CSS v4 (dark blue/black theme, `src/index.css`)
- react-router-dom
- @tanstack/react-query (polls scan status until it completes)
- @react-three/fiber + @react-three/drei (the 3D robot scene; camera and
  eye-color animation use plain `useFrame` lerps, not a separate
  animation library, one continuous transition between two fixed states
  doesn't earn that dependency)

Every dependency is pinned to an exact version in `package.json`, `npm
install` resolves everything else automatically, nothing here needs
installing by hand.
