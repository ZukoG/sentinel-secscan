import type { FindingResponse, Severity } from "../api/types";

const SEVERITY_STYLES: Record<Severity, string> = {
  CRITICAL: "border-eye-red/60 bg-eye-red/10 text-eye-red",
  HIGH: "border-eye-red/50 bg-eye-red/5 text-eye-ember",
  MEDIUM: "border-amber-600/50 bg-amber-900/10 text-amber-400",
  LOW: "border-yellow-600/40 bg-yellow-900/10 text-yellow-300",
  INFO: "border-steel bg-steel/20 text-glow",
};

export default function FindingsList({ findings }: { findings: FindingResponse[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {findings.map((finding) => (
        <li
          key={finding.checkName}
          className={`rounded-lg border p-4 ${SEVERITY_STYLES[finding.severity]}`}
        >
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="font-mono text-sm font-medium">{finding.checkName}</span>
            <span className="rounded-full border border-current px-2 py-0.5 text-xs font-semibold uppercase tracking-wide">
              {finding.severity}
            </span>
          </div>
          <p className="text-sm text-mist">{finding.description}</p>
          <p className="mt-1 text-xs text-glow">{finding.recommendation}</p>
        </li>
      ))}
    </ul>
  );
}
