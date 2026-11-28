# Frontend build stage: builds the Vite/React SPA. Its output is copied
# into the Maven stage's static resources below rather than served from
# a separate container, deliberately, to avoid adding any CORS surface
# to the backend at all. See ADR 0006 for the full reasoning and the
# separate-service alternative that was rejected.
FROM node:22-alpine AS frontend-build
WORKDIR /frontend
# Same dependency-caching reasoning as the Maven stage below: copy the
# lockfile first so npm ci is only re-run when dependencies actually
# change, not on every source edit.
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend .
RUN npm run build

# Build stage: uses the repo's own Maven wrapper so the build matches
# local development exactly, no separate Maven version to keep in sync.
FROM eclipse-temurin:25-jdk AS build
WORKDIR /workspace

# Copy wrapper and POM first so dependency resolution is cached in its own
# Docker layer, only re-run when pom.xml actually changes.
COPY mvnw .
COPY .mvn .mvn
COPY pom.xml .
RUN ./mvnw -q dependency:go-offline

COPY src src
# The built SPA lands in src/main/resources/static before packaging, so
# Spring Boot's own classpath static-resource serving picks it up, the
# same mechanism it already uses for any other static file. No new
# dependency, and SpaWebConfig's PathResourceResolver (added for #73)
# already handles the client-side-route fallback to index.html.
COPY --from=frontend-build /frontend/dist src/main/resources/static
# Tests need a real database to boot the Spring context, which doesn't
# exist during an isolated image build. Real test execution belongs in CI
# (Day 5), not here.
RUN ./mvnw -q package -DskipTests

# Runtime stage: JRE only, no build tools shipped in the final image.
FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /workspace/target/*.jar app.jar

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
