import React, { createContext, useContext, useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

const ThemeContext = createContext(null);
const STORAGE_KEY = "pebble-theme";
function initialTheme() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(initialTheme);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      "content", theme === "light" ? "#eef5fc" : "#493e55",
    );
    try { localStorage.setItem(STORAGE_KEY, theme); } catch { /* Private browsing may disallow storage. */ }
  }, [theme]);
  useEffect(() => {
    const sync = (event) => {
      if (event.key === STORAGE_KEY) setTheme(event.newValue === "dark" ? "dark" : "light");
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}
export function ThemeToggle() {
  const { theme, setTheme } = useContext(ThemeContext);
  return <div className="theme-toggle" role="group" aria-label="Colour theme">
    <button type="button" aria-label="Light theme" title="Light theme" aria-pressed={theme === "light"} onClick={() => setTheme("light")}><Sun size={19} /></button>
    <button type="button" aria-label="Dark theme" title="Dark theme" aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}><Moon size={19} /></button>
  </div>;
}
