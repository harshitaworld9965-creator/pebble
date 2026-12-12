import React, { useEffect, useState } from "react";
import { applicationCounts, applicationSummary, day } from "../lib/domain.js";

export function useISTDay() {
  const [today, setToday] = useState(() => day(new Date(), "Asia/Kolkata"));
  useEffect(() => {
    let timer;
    const update = () => {
      clearTimeout(timer);
      setToday(day(new Date(), "Asia/Kolkata"));
      const now = Date.now();
      const nextMidnight = (Math.floor((now + 19800000) / 86400000) + 1) * 86400000 - 19800000;
      timer = setTimeout(update, nextMidnight - now + 25);
    };
    update();
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return today;
}

export default function ApplicationCounter({ workspace, today, busy, onSave }) {
  const [chosenDate, setChosenDate] = useState("");
  const [edit, setEdit] = useState(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(null);
  const date = chosenDate || today;
  const counts = applicationCounts(workspace);
  const count = counts[date] || 0;
  const totals = applicationSummary(workspace, today);
  const save = async (command) => {
    setError("");
    setRetry(command);
    try {
      await onSave(command);
      setRetry(null);
      setEdit(null);
    } catch (e) {
      // A validation/conflict response is definitive; transport errors may have committed.
      if (e.status && e.status < 500) setRetry(null);
      setError(e.message);
    }
  };
  const adjust = (delta) => save({ type: "counter.adjust", requestId: crypto.randomUUID(), data: { date, delta } });
  const dates = Array.from({ length: 35 }, (_, i) => {
    const d = new Date(today + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() - 34 + i);
    return d.toISOString().slice(0, 10);
  });
  return <section className="card mint application-counter" aria-labelledby="application-counter-heading">
    <div className="section-heading">
      <div><span className="eyebrow">COUNT THE EFFORT. TRACK THE OPPORTUNITIES.</span>
        <h2 id="application-counter-heading">{date === today ? "Applications today" : "Applications on " + date}</h2></div>
      <span className="optional-label">IST</span>
    </div>
    <div className="counter-number" role="status" aria-live="polite" aria-atomic="true">{count.toLocaleString("en-IN")}</div>
    <div className="counter-buttons" aria-label="Quick application counts">
      {[1, 5, 10].map(delta => <button key={delta} className="button yellow" disabled={busy || !!retry}
        aria-label={`Add ${delta} application${delta === 1 ? "" : "s"}`} onClick={() => adjust(delta)}>+{delta}</button>)}
    </div>
    <div className="counter-secondary">
      <button className="button surface" aria-label="Subtract one application" disabled={busy || !!retry || count === 0} onClick={() => adjust(-1)}>−1</button>
      <button className="text-button" disabled={busy || !!retry} onClick={() => { setError(""); setEdit({ date, count: String(count), expectedCount: count }); }}>Edit count</button>
      <label className="counter-date">Choose a day<input type="date" aria-label="Application counter date" max={today} value={date}
        disabled={busy || !!retry} onChange={e => { if (e.target.value) { setChosenDate(e.target.value); setEdit(null); setError(""); } }} /></label>
      {date !== today && <button className="text-button" disabled={busy || !!retry} onClick={() => { setChosenDate(""); setEdit(null); }}>Back to today</button>}
    </div>
    {edit && <form className="counter-edit" onSubmit={e => {
      e.preventDefault();
      save({ type: "counter.set", requestId: crypto.randomUUID(), data: { ...edit, count: Number(edit.count) } });
    }}>
      <label htmlFor="manual-application-count">Applications on {edit.date}</label>
      <input autoFocus id="manual-application-count" type="number" inputMode="numeric" min="0" max="1000000" step="1" required value={edit.count}
        disabled={busy || !!retry} onChange={e => setEdit({ ...edit, count: e.target.value })} />
      <button className="button yellow" disabled={busy || !!retry}>Save count</button>
      <button className="text-button" type="button" disabled={busy || !!retry} onClick={() => setEdit(null)}>Cancel</button>
    </form>}
    {error && <div className="counter-error" role="alert"><p>{error}</p>
      {retry && <button className="button yellow" disabled={busy} onClick={() => save(retry)}>Retry save</button>}
    </div>}
    <dl className="counter-totals">{[["This week", totals.week], ["This month", totals.month], ["Lifetime", totals.lifetime]].map(([label, value]) =>
      <div key={label}><dt>{label}</dt><dd>{value.toLocaleString("en-IN")}</dd></div>)}</dl>
    <div className="counter-activity">
      <div className="section-heading"><h3>Daily application activity</h3><span className="small-text">Last 35 days · tap to edit</span></div>
      <div className="application-days" role="group" aria-label="Daily application counts for the last 35 days">
        {dates.map(d => <button key={d} className={`heat-cell level-${Math.min(counts[d] || 0, 4)} ${date === d ? "selected" : ""}`}
          title={`${d}: ${counts[d] || 0} applications`} aria-label={`${d}: ${counts[d] || 0} applications. Edit count`} aria-pressed={date === d}
          disabled={busy || !!retry} onClick={() => { setChosenDate(d === today ? "" : d); setEdit({ date: d, count: String(counts[d] || 0), expectedCount: counts[d] || 0 }); setError(""); }} />)}
      </div>
      <p className="small-text">A fresh count starts at midnight IST. Every previous day stays here.</p>
    </div>
  </section>;
}
