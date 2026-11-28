import { useAuth } from "../auth/AuthContext";

// Placeholder for this issue (frontend scaffold + auth, #73): confirms
// the authenticated shell works end-to-end against the real backend.
// The 3D robot scene and scan flow replace this entirely in the next
// issue (#74).
export default function HomePage() {
  const { logout } = useAuth();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-abyss text-mist">
      <h1 className="text-3xl font-semibold tracking-tight">
        Signed in to Sentinel
      </h1>
      <p className="text-glow">
        The scanning experience lands here next.
      </p>
      <button
        type="button"
        onClick={logout}
        className="rounded-lg bg-cobalt px-4 py-2 font-medium hover:bg-azure"
      >
        Sign out
      </button>
    </div>
  );
}
