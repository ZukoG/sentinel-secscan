import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError } from "../api/client";
import { useAuth } from "./AuthContext";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await register(email, password);
      navigate("/login", { state: { justRegistered: true } });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError("That email is already registered.");
      } else if (err instanceof ApiError && err.status === 400) {
        setError("Password must be at least 8 characters.");
      } else {
        setError("Something went wrong. Please try again.");
      }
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
        <p className="mb-6 text-sm text-glow">Create an account.</p>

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
          minLength={8}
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
          {submitting ? "Creating account..." : "Register"}
        </button>

        <p className="mt-4 text-center text-sm text-glow">
          Already have an account?{" "}
          <Link to="/login" className="text-azure hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
