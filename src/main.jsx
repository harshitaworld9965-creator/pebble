import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { configured, supabase } from "./supabase.js";
import PebbleApp, { Mascot } from "./PebbleApp.jsx";
import AuthScreen from "./AuthScreen.jsx";
import "./styles.css";
import { ThemeProvider } from "./Theme.jsx";
function App() {
  const [ready, setReady] = useState(false),
    [session, setSession] = useState(null),
    [recovering, setRecovering] = useState(false),
    [authError, setAuthError] = useState("");
  useEffect(() => {
    if (!supabase) {
      setReady(true);
      return;
    }
    let active = true;
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (active) {
          setSession(data.session);
          setAuthError(error?.message || "");
          setReady(true);
        }
      })
      .catch((e) => {
        if (active) {
          setAuthError(e.message);
          setReady(true);
        }
      });
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (active) {
        setSession(next);
        if (event === "PASSWORD_RECOVERY") setRecovering(true);
        if (event === "SIGNED_OUT") setRecovering(false);
        setReady(true);
      }
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);
  const signOut = async () => {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) throw error;
    setSession(null);
  };
  if (!configured)
    return (
      <main className="loading-screen">
        <Mascot size={130} />
        <h1>A little setup first.</h1>
        <p>
          Add your Supabase project URL and publishable key to{" "}
          <code>.env.local</code>, following <strong>START_HERE.md</strong>,
          then restart Pebble.
        </p>
      </main>
    );
  if (!ready)
    return (
      <main className="loading-screen">
        <Mascot size={120} />
        <h1>
          pebble<span>.</span>
        </h1>
        <p>Opening your little workspace…</p>
      </main>
    );
  if (recovering)
    return <AuthScreen recovery onRecovered={() => setRecovering(false)} />;
  if (!session)
    return (
      <>
        {authError && (
          <div className="app-banner" role="alert">
            {authError}
          </div>
        )}
        <AuthScreen />
      </>
    );
  return <PebbleApp key={session.user.id} onSignOut={signOut} />;
}
createRoot(document.getElementById("root")).render(<ThemeProvider><App /></ThemeProvider>);
