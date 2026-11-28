import { useState } from "react";
import RobotScene from "../scene/RobotScene";
import { useAuth } from "../auth/AuthContext";
import { useStartScan } from "./useStartScan";
import { useScanPolling } from "./useScanPolling";
import UrlForm from "./UrlForm";
import ResultsPanel from "./ResultsPanel";

/**
 * Orchestrates the whole visible flow: idle (URL form over the robot),
 * submit zooms the camera into the eye immediately (doesn't wait on the
 * network, see CameraRig), the eye color-cycles while the real scan
 * runs and useScanPolling polls it, then the results panel replaces the
 * form once COMPLETED. "Scan another site" resets back to idle.
 */
export default function ScanFlow() {
  const { logout } = useAuth();
  const [scanId, setScanId] = useState<number | undefined>(undefined);
  const startScan = useStartScan();
  const polling = useScanPolling(scanId);

  const zoomed = scanId !== undefined;
  const scanning = polling.data?.status === "IN_PROGRESS" || startScan.isPending;
  const completed = polling.data?.status === "COMPLETED";
  const failed = polling.data?.status === "FAILED" || startScan.isError;

  function handleSubmit(url: string) {
    startScan.mutate(url, {
      onSuccess: (response) => setScanId(response.id),
    });
  }

  function handleReset() {
    setScanId(undefined);
    startScan.reset();
  }

  return (
    // A grey-to-white studio-backdrop gradient rather than the earlier
    // near-black page background: the robot's own materials/lighting are
    // unchanged (see RobotScene), this only swaps what's behind it, and
    // every floating UI element already sits on its own dark translucent
    // card (bg-ink/70|80), so legibility isn't affected.
    <div
      className="relative min-h-screen overflow-hidden"
      style={{ background: "linear-gradient(to bottom, #f4f5f7, #c7cad1)" }}
    >
      <RobotScene eyeState={scanning ? "scanning" : "idle"} zoomed={zoomed} />

      {/*
        pointer-events-none on this full-viewport layout container, with
        pointer-events-auto re-enabled on each real content block below:
        without this, the container's own box (not just its visible
        content) swallows every click across the whole screen, which both
        breaks the robot's click-and-drag tilt (it listens on the canvas
        underneath) and serves no purpose outside the small areas the
        form/results card actually occupies.
      */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-end gap-4 p-6 sm:justify-center">
        {!zoomed && (
          <div className="pointer-events-auto flex flex-col items-center gap-4">
            {/* A small dark backdrop rather than bare text: text-mist
                reads fine on the old near-black page background, but
                sitting directly on the new grey/white gradient with
                nothing behind it, it's nearly invisible. Every other
                piece of floating UI already sits on its own dark
                translucent card, this keeps the heading consistent with
                that instead of inventing a one-off light-mode color. */}
            <h1 className="rounded-xl border border-steel/60 bg-ink/70 px-5 py-2 text-center text-2xl font-semibold tracking-tight text-mist backdrop-blur sm:text-3xl">
              Sentinel
            </h1>
            <UrlForm onSubmit={handleSubmit} disabled={startScan.isPending} />
          </div>
        )}

        {zoomed && !completed && !failed && (
          <p className="pointer-events-auto rounded-full border border-steel/60 bg-ink/70 px-5 py-2 text-sm text-glow backdrop-blur">
            Scanning...
          </p>
        )}

        {failed && (
          <div className="pointer-events-auto flex flex-col items-center gap-3 rounded-2xl border border-eye-red/50 bg-ink/80 p-6 text-center backdrop-blur">
            <p className="text-eye-red">The scan could not complete.</p>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-lg bg-cobalt px-4 py-2 text-sm text-mist hover:bg-azure"
            >
              Try again
            </button>
          </div>
        )}

        {completed && polling.data && (
          <ResultsPanel scan={polling.data} onScanAnother={handleReset} />
        )}
      </div>

      {/*
        A persistent way back to the idle form: once a scan is triggered
        there was previously no path back except "Scan another site" on
        the results panel, so a failed/in-progress scan (or someone who
        just wants to start over) had nowhere to go. A brand mark doubling
        as a home button is the standard pattern for this.
      */}
      <button
        type="button"
        onClick={handleReset}
        className="absolute left-4 top-4 rounded-lg border border-steel/60 bg-ink/70 px-3 py-1.5 text-sm font-semibold tracking-tight text-mist backdrop-blur hover:border-azure"
      >
        Sentinel
      </button>

      <button
        type="button"
        onClick={logout}
        className="absolute right-4 top-4 rounded-lg border border-steel/60 bg-ink/70 px-3 py-1.5 text-xs text-glow backdrop-blur hover:border-azure"
      >
        Sign out
      </button>
    </div>
  );
}
