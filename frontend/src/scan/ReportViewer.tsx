import { useEffect, useState } from "react";
import * as api from "../api/client";
import { useAuth } from "../auth/AuthContext";

interface ReportViewerProps {
  scanId: number;
}

/**
 * The report endpoint requires a bearer token, so it can't be a plain
 * <a href="/api/scans/.../report"> link, the browser's own navigation
 * has no way to attach an Authorization header. Fetches the PDF as a
 * blob instead, once, and turns it into an object URL both the inline
 * <embed> and the download link reuse, revoked on unmount so the blob
 * doesn't leak for the life of the tab.
 */
export default function ReportViewer({ scanId }: ReportViewerProps) {
  const { token } = useAuth();
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let url: string | null = null;
    let cancelled = false;

    api
      .getScanReport(token, scanId)
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setBlobUrl(url);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load the report.");
      });

    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [token, scanId]);

  if (error) {
    return <p className="text-sm text-eye-red">{error}</p>;
  }

  if (!blobUrl) {
    return <p className="text-sm text-glow">Generating report...</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <embed
        src={blobUrl}
        type="application/pdf"
        className="h-96 w-full rounded-lg border border-steel"
      />
      <a
        href={blobUrl}
        download={`scan-${scanId}-report.pdf`}
        className="self-start rounded-lg bg-cobalt px-4 py-2 text-sm font-medium text-mist hover:bg-azure"
      >
        Download PDF
      </a>
    </div>
  );
}
