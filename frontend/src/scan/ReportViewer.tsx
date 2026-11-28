import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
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
  const [expanded, setExpanded] = useState(false);

  // The inline embed is cramped at a fixed h-96, there's not enough room
  // to actually read a page. Esc closes the expanded view, same as any
  // other full-screen overlay/lightbox.
  useEffect(() => {
    if (!expanded) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setExpanded(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [expanded]);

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
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="self-start rounded-lg border border-steel px-4 py-2 text-sm text-mist hover:border-azure"
        >
          View full size
        </button>
        <a
          href={blobUrl}
          download={`scan-${scanId}-report.pdf`}
          className="self-start rounded-lg bg-cobalt px-4 py-2 text-sm font-medium text-mist hover:bg-azure"
        >
          Download PDF
        </a>
      </div>

      {expanded &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex flex-col gap-3 bg-abyss/95 p-4 backdrop-blur sm:p-8"
            onClick={() => setExpanded(false)}
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-glow">Scan {scanId} report (Esc to close)</p>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="rounded-lg border border-steel px-3 py-1.5 text-sm text-mist hover:border-azure"
              >
                Close
              </button>
            </div>
            {/* The backdrop's own onClick closes the lightbox; stopping
                propagation here keeps clicks inside the embed (e.g. its
                own zoom/page controls) from bubbling up and closing it. */}
            <embed
              src={blobUrl}
              type="application/pdf"
              className="w-full flex-1 rounded-lg border border-steel"
              onClick={(event) => event.stopPropagation()}
            />
          </div>,
          // Rendered into document.body rather than in place: ResultsPanel
          // (an ancestor) has backdrop-blur, which per spec establishes a
          // containing block for position:fixed descendants, the same as
          // transform/filter. Left in place, this "fixed" overlay actually
          // positioned itself relative to ResultsPanel's own scrolled box
          // instead of the viewport, confirmed live: it rendered far above
          // the visible screen once the panel was scrolled down. A portal
          // escapes that entirely.
          document.body,
        )}
    </div>
  );
}
