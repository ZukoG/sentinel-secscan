// Mirrors the real backend DTOs exactly (see the Java records under
// src/main/java/com/sentinel/secscan/**/dto), not an independent guess
// at the shape. Kept in one file since every type here is small and
// they're all read from the same handful of endpoints.

export type Severity = "INFO" | "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type RiskRating = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type ScanStatus = "IN_PROGRESS" | "COMPLETED" | "FAILED";

export type TrendDirection =
  | "IMPROVED"
  | "WORSENED"
  | "UNCHANGED"
  | "INSUFFICIENT_DATA";

export interface AuthResponse {
  token: string;
}

export interface WebsiteResponse {
  id: number;
  url: string;
  addedAt: string;
}

export interface FindingResponse {
  checkName: string;
  severity: Severity;
  description: string;
  recommendation: string;
}

export interface ScanResponse {
  id: number;
  websiteId: number;
  status: ScanStatus;
  overallScore: number | null;
  riskRating: RiskRating | null;
  startedAt: string;
  completedAt: string | null;
  findings: FindingResponse[];
}

export interface ScanSummaryResponse {
  id: number;
  status: ScanStatus;
  overallScore: number | null;
  riskRating: RiskRating | null;
  startedAt: string;
  completedAt: string | null;
}

export interface TrendResponse {
  completedScans: ScanSummaryResponse[];
  scoreDelta: number | null;
  direction: TrendDirection;
}
