import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError } from "../api/client";
import { useAuth } from "./AuthContext";

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Reacts to the auth state itself rather than navigating imperatively
  // right after the async login call resolves: calling navigate() in
  // the same async continuation as the state update that makes
  // isAuthenticated true raced React Router in testing, intermittently
  // leaving the login form on screen even though the token had already
  // been stored (confirmed via localStorage, not a failed login).
  // Driving navigation off the state directly removes that race, and
  // also means visiting /login while already signed in bounces straight
  // to the app instead of showing the form pointlessly.
  useEffect(() => {
    if (isAuthenticated) navigate("/", { replace: true });
  }, [isAuthenticated, navigate]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      // The backend deliberately returns the same generic message for a
      // wrong password and a nonexistent email (FR-1.2, avoids user
      // enumeration), the frontend just surfaces that as-is rather than
      // trying to guess which one it was.
      setError(
        err instanceof ApiError
          ? "Invalid email or password."
          : "Something went wrong. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-abyss px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-steel/60 bg-ink/80 p-8 shadow-[0_0_60px_-15px] shadow-cobalt/40 backdrop-blur"
      >
        <h1 className="mb-1 text-2xl font-semibold tracking-tight text-mist">
          Sentinel
        </h1>
        <p className="mb-6 text-sm text-glow">Sign in to run a scan.</p>

        <label className="mb-1 block text-xs uppercase tracking-wide text-glow">
          Email
        </label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-4 w-full rounded-lg border border-steel bg-void px-3 py-2 text-mist outline-none focus:border-azure"
        />

        <label className="mb-1 block text-xs uppercase tracking-wide text-glow">
          Password
        </label>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mb-4 w-full rounded-lg border border-steel bg-void px-3 py-2 text-mist outline-none focus:border-azure"
        />

        {error && (
          <p className="mb-4 text-sm text-eye-red" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-cobalt px-4 py-2 font-medium text-mist transition hover:bg-azure disabled:opacity-50"
        >
          {submitting ? "Signing in..." : "Sign in"}
        </button>

        <p className="mt-4 text-center text-sm text-glow">
          No account?{" "}
          <Link to="/register" className="text-azure hover:underline">
            Register
          </Link>
        </p>
      </form>
    </div>
  );
}
