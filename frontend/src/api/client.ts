import type {
  AuthResponse,
  ScanResponse,
  ScanSummaryResponse,
  TrendResponse,
  WebsiteResponse,
} from "./types";

// Always same-origin: Vite's dev proxy (vite.config.ts) forwards /api/**
// to the real backend locally, and in production the built app is
// served by Spring Boot itself from the same origin. No base URL to
// configure, no CORS to think about.
const API_BASE = "/api";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit & { token?: string } = {},
): Promise<T> {
  const { token, headers, ...rest } = options;
  const response = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new ApiError(response.status, body || response.statusText);
  }

  // Several endpoints return a body-less 201/204 (register returns
  // ResponseEntity<Void>, for instance), reading as text first and only
  // parsing non-empty bodies as JSON avoids throwing on those, rather
  // than special-casing only 204 and missing 201.
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export function register(email: string, password: string): Promise<void> {
  return request<void>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function login(email: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function listWebsites(token: string): Promise<WebsiteResponse[]> {
  return request<WebsiteResponse[]>("/websites", { token });
}

export function registerWebsite(
  token: string,
  url: string,
): Promise<WebsiteResponse> {
  return request<WebsiteResponse>("/websites", {
    method: "POST",
    token,
    body: JSON.stringify({ url }),
  });
}

export function startScan(
  token: string,
  websiteId: number,
): Promise<ScanResponse> {
  return request<ScanResponse>(`/websites/${websiteId}/scans`, {
    method: "POST",
    token,
  });
}

export function getScan(token: string, scanId: number): Promise<ScanResponse> {
  return request<ScanResponse>(`/scans/${scanId}`, { token });
}

export function getScanHistory(
  token: string,
  websiteId: number,
): Promise<ScanSummaryResponse[]> {
  return request<ScanSummaryResponse[]>(`/websites/${websiteId}/scans`, {
    token,
  });
}

export function getScanTrend(
  token: string,
  websiteId: number,
): Promise<TrendResponse> {
  return request<TrendResponse>(`/websites/${websiteId}/scans/trend`, {
    token,
  });
}

// Not JSON, so this bypasses request<T>() and returns the raw blob for
// the caller to turn into an object URL (ReportViewer.tsx).
export async function getScanReport(
  token: string,
  scanId: number,
): Promise<Blob> {
  const response = await fetch(`${API_BASE}/scans/${scanId}/report`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw new ApiError(response.status, await response.text().catch(() => ""));
  }

  return response.blob();
}
