import { useState, type FormEvent } from "react";

interface UrlFormProps {
  onSubmit: (url: string) => void;
  disabled: boolean;
}

export default function UrlForm({ onSubmit, disabled }: UrlFormProps) {
  const [url, setUrl] = useState("");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = url.trim();
    if (trimmed) onSubmit(trimmed);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full max-w-xl flex-col gap-3 rounded-2xl border border-steel/60 bg-ink/80 p-6 shadow-[0_0_60px_-15px] shadow-cobalt/40 backdrop-blur sm:flex-row sm:items-center"
    >
      <input
        type="text"
        required
        placeholder="https://example.com"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        disabled={disabled}
        className="flex-1 rounded-lg border border-steel bg-void px-4 py-3 text-mist outline-none focus:border-azure disabled:opacity-50"
      />
      <button
        type="submit"
        disabled={disabled}
        className="rounded-lg bg-cobalt px-6 py-3 font-medium text-mist transition hover:bg-azure disabled:opacity-50"
      >
        Scan
      </button>
    </form>
  );
}
