import type { ScanResponse, RiskRating } from "../api/types";
import FindingsList from "./FindingsList";
import ReportViewer from "./ReportViewer";

const RISK_STYLES: Record<RiskRating, string> = {
  CRITICAL: "text-eye-red",
  HIGH: "text-eye-ember",
  MEDIUM: "text-amber-400",
  LOW: "text-green-400",
};

interface ResultsPanelProps {
  scan: ScanResponse;
  onScanAnother: () => void;
}

export default function ResultsPanel({ scan, onScanAnother }: ResultsPanelProps) {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-6 rounded-2xl border border-steel/60 bg-ink/90 p-6 shadow-[0_0_80px_-15px] shadow-cobalt/50 backdrop-blur">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-glow">Score</p>
          <p className="text-4xl font-semibold text-mist">{scan.overallScore}</p>
        </div>
        <div className="text-right">
          <p className="text-xs uppercase tracking-wide text-glow">Risk</p>
          <p
            className={`text-2xl font-semibold ${scan.riskRating ? RISK_STYLES[scan.riskRating] : ""}`}
          >
            {scan.riskRating}
          </p>
        </div>
      </div>

      <FindingsList findings={scan.findings} />

      <div>
        <p className="mb-2 text-xs uppercase tracking-wide text-glow">Report</p>
        <ReportViewer scanId={scan.id} />
      </div>

      <button
        type="button"
        onClick={onScanAnother}
        className="self-start rounded-lg border border-steel px-4 py-2 text-sm text-mist hover:border-azure"
      >
        Scan another site
      </button>
    </div>
  );
}
