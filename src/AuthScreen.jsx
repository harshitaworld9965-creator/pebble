import { ThemeToggle } from "./Theme.jsx";
import { useState } from "react";
import { LogIn, UserPlus, Mail, KeyRound, Sparkles, Heart } from "lucide-react";
import { supabase } from "./supabase.js";
import { Mascot } from "./PebbleApp.jsx";
export default function AuthScreen({ recovery = false, onRecovered }) {
  const [mode, setMode] = useState("signin"),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (recovery) {
        const result = await supabase.auth.updateUser({ password });
        if (result.error) throw result.error;
        onRecovered();
        return;
      }
      if (mode === "reset") {
        const result = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin,
        });
        if (result.error) throw result.error;
        setMessage("Check your email for the password reset link.");
      } else if (mode === "signup") {
        const result = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (result.error) throw result.error;
        if (!result.data.session)
          setMessage(
            "Check your email to confirm your account, then come back and sign in.",
          );
      } else {
        const result = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (result.error) throw result.error;
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="auth-shell">
      <div className="auth-theme"><ThemeToggle /></div>
      <div className="auth-brand">
        <span>
          pebble<span>.</span>
        </span>
        <small>Little steps. Bigger possibilities.</small>
      </div>
      <div className="auth-grid">
        <section className="auth-welcome">
          <span className="eyebrow">YOUR PACE. YOUR POSSIBILITIES.</span>
          <h1>
            A little space <br />
            for your next <br />
            <span>chapter.</span>
          </h1>
          <p>
            Your projects, possibilities and little steps. <br />
            All together, wherever you are.
          </p>
          <div className="auth-friends">
            <span>✦</span>
            <Mascot size={170} />
            <img src="/characters/sprout.svg" alt="" />
            <span>✧</span>
          </div>
          <div className="auth-note">
            <Heart size={16} />A little less to carry.
          </div>
        </section>
        <section className="auth-card card surface">
          <div className="auth-card-icon lavender">
            {recovery ? (
              <KeyRound size={26} />
            ) : mode === "signup" ? (
              <UserPlus size={26} />
            ) : mode === "reset" ? (
              <Mail size={26} />
            ) : (
              <LogIn size={26} />
            )}
          </div>
          <h2>
            {recovery
              ? "A fresh password."
              : mode === "signup"
                ? "Make yourself at home."
                : mode === "reset"
                  ? "Let’s get you back in."
                  : "Welcome back, you."}
          </h2>
          <p className="muted">
            {recovery
              ? "Choose a new password for your account."
              : mode === "signup"
                ? "Your private workspace starts here."
                : mode === "reset"
                  ? "We’ll send a reset link to your email."
                  : "Your little workspace is right here."}
          </p>
          <form onSubmit={submit}>
            {!recovery && (
              <div className="field">
                <label htmlFor="auth-email">Email</label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            )}
            {(recovery || mode !== "reset") && (
              <div className="field">
                <label htmlFor="auth-password">Password</label>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={
                    recovery || mode === "signup"
                      ? "new-password"
                      : "current-password"
                  }
                  minLength={mode === "signin" ? 1 : 8}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                {(recovery || mode === "signup") && (
                  <small>At least 8 characters.</small>
                )}
              </div>
            )}
            {error && (
              <div className="inline-error" role="alert">
                {error}
              </div>
            )}
            {message && (
              <p className="auth-message" role="status">
                {message}
              </p>
            )}
            <button
              type="submit"
              className="button yellow auth-submit"
              disabled={busy}
            >
              {busy
                ? "One moment…"
                : recovery
                  ? "Save new password"
                  : mode === "signup"
                    ? "Create account"
                    : mode === "reset"
                      ? "Send reset link"
                      : "Come on in"}
              <Sparkles size={18} />
            </button>
          </form>
          {!recovery && (
            <div className="auth-options">
              <button
                className="text-button"
                onClick={() => {
                  setMode(mode === "signup" ? "signin" : "signup");
                  setError("");
                  setMessage("");
                }}
              >
                {mode === "signup"
                  ? "Already have an account? Sign in"
                  : "New here? Create an account"}
              </button>
              <button
                className="text-button"
                onClick={() => {
                  setMode(mode === "reset" ? "signin" : "reset");
                  setError("");
                  setMessage("");
                }}
              >
                {mode === "reset" ? "Back to sign in" : "Forgot your password?"}
              </button>
            </div>
          )}
          <div className="auth-private">
            <KeyRound size={14} />
            Private to your account. Synced across devices.
          </div>
        </section>
      </div>
    </main>
  );
}
