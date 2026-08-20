import { useState } from "react";
import { api } from "../api/client";

interface LoginScreenProps {
  onSuccess: () => void;
}

export default function LoginScreen({ onSuccess }: LoginScreenProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      if (mode === "login") {
        await api.login(email, password);
      } else {
        await api.register(email, password, fullName || undefined);
        await api.login(email, password);
      }
      onSuccess();
    } catch (e: any) {
      setError(e.message || "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="bg-background text-on-background h-screen flex items-center justify-center">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm bg-surface-bright border border-outline-variant rounded-xl p-6 space-y-4"
      >
        <h1 className="font-headline-md text-headline-md font-bold text-primary">
          DocuMind
        </h1>
        <p className="text-sm text-on-surface-variant">
          {mode === "login" ? "Log in to continue" : "Create an account"}
        </p>

        {error && (
          <p className="text-sm text-red-500 bg-red-50 border border-red-200 rounded p-2">
            {error}
          </p>
        )}

        {mode === "register" && (
          <input
            type="text"
            placeholder="Full name (optional)"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full border border-outline-variant rounded p-2 bg-transparent"
          />
        )}

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full border border-outline-variant rounded p-2 bg-transparent"
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
          className="w-full border border-outline-variant rounded p-2 bg-transparent"
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-primary text-on-primary rounded p-2 font-medium disabled:opacity-50"
        >
          {isSubmitting ? "Please wait..." : mode === "login" ? "Log in" : "Register"}
        </button>

        <button
          type="button"
          onClick={() => {
            setError(null);
            setMode(mode === "login" ? "register" : "login");
          }}
          className="w-full text-sm text-on-surface-variant underline"
        >
          {mode === "login" ? "Need an account? Register" : "Have an account? Log in"}
        </button>
      </form>
    </div>
  );
}