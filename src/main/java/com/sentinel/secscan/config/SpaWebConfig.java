package com.sentinel.secscan.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

import java.io.IOException;

/**
 * Added alongside the frontend build: React Router handles client-side
 * routes (/, /login, /register) entirely in the browser once the SPA
 * has loaded, but a direct navigation or a page refresh on one of those
 * paths is a real GET request Spring Boot has to answer itself, and
 * there's no literal "login" file to serve.
 *
 * A first attempt at this used addViewControllers with a regex
 * excluding /api, /v3, and /swagger-ui prefixes, which broke real
 * static files under a non-excluded top-level segment: the registry's
 * "/**" suffix form only applies the regex to the first path segment,
 * so /assets/index-XXXX.js (segment "assets" has no dot, so it matched)
 * got forwarded to index.html instead of served as the real file,
 * caught immediately by a real browser load showing a blank page with
 * MIME-type console errors, not assumed correct from a clean compile.
 *
 * This resolver is the standard, more robust fix: serve the real file
 * whenever one actually exists on disk (index.html, every /assets/**
 * file, favicon.svg), and fall back to index.html only when it
 * genuinely doesn't, which is exactly the client-side-route case,
 * with no path enumeration or regex pitfalls.
 */
@Configuration
public class SpaWebConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/**")
                .addResourceLocations("classpath:/static/")
                .resourceChain(true)
                .addResolver(new PathResourceResolver() {
                    @Override
                    protected Resource getResource(String resourcePath, Resource location) throws IOException {
                        Resource requested = location.createRelative(resourcePath);
                        if (requested.exists() && requested.isReadable()) {
                            return requested;
                        }
                        return new ClassPathResource("/static/index.html");
                    }
                });
    }
}
