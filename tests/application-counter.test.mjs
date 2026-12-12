import test from "node:test";
import assert from "node:assert/strict";
import { emptyWorkspace, mutate, migrateWorkspace, applicationCounts, applicationSummary, analytics, activity, responseSection, STATUSES, milestones, day } from "../lib/domain.js";
const beforeMidnight = "2026-12-12T18:29:59.000Z";
const afterMidnight = "2026-12-12T18:30:00.000Z";
let seq = 0;
const run = (s, type, data, now = beforeMidnight, requestId = `counter-test-${++seq}`) => mutate(s, { type, data, requestId }, now);
const response = (s, status, extra = {}) => run(s, "opportunity.save", { title: "Engineer", company: "Company", status, ...extra });

test("legacy backfill uses explicit dates once and preserves every original record", () => {
  const original = emptyWorkspace();
  delete original.applicationCounterVersion; delete original.dailyApplications; delete original.counterRequests;
  original.opportunities = [
    { id: "a", application_date: "2026-12-11", status: "Applied", history: [{ note: "Keep me" }], resume_version: "v1" },
    { id: "b", application_date: "2026-12-11", status: "Rejected", response_date: "2026-12-12" },
    { id: "c", application_date: "2026-12-12", status: "Interviewing" },
    { id: "d", status: "Saved" }, { id: "e", status: "Offer received", offer_date: "2026-12-12" },
  ];
  const before = structuredClone(original);
  const migrated = migrateWorkspace(original);
  assert.deepEqual(original, before);
  assert.deepEqual(migrated.opportunities, before.opportunities);
  assert.deepEqual(migrated.resumes, before.resumes);
  assert.deepEqual(applicationCounts(migrated), { "2026-12-11": 2, "2026-12-12": 1 });
  assert.deepEqual(migrateWorkspace(migrated), migrated);
  const edited = run(migrated, "counter.set", { date: "2026-12-11", count: 27, expectedCount: 2 });
  assert.equal(migrateWorkspace(edited).dailyApplications["2026-12-11"], 27);
});

test("quick counts, decrement, manual history edits and zero are independent of records", () => {
  let s = emptyWorkspace();
  for (const delta of [1, 5, 10, -1]) s = run(s, "counter.adjust", { date: "2026-12-12", delta });
  assert.equal(s.dailyApplications["2026-12-12"], 15);
  s = run(s, "counter.set", { date: "2026-12-11", count: 22, expectedCount: 0 });
  assert.equal(applicationSummary(s, "2026-12-12").lifetime, 37);
  s = run(s, "counter.set", { date: "2026-12-11", count: 0, expectedCount: 22 });
  s = run(s, "counter.adjust", { date: "2026-12-11", delta: -1 });
  assert.equal(s.dailyApplications["2026-12-11"], 0);
  assert.equal(s.opportunities.length, 0);
  assert.throws(() => run(s, "counter.set", { date: "2026-12-12", count: 2, expectedCount: 0 }), /changed on another device/);
});

test("IST midnight starts at zero without erasing history even with another profile timezone", () => {
  let s = emptyWorkspace(); s.profile.timezone = "America/New_York";
  s = run(s, "counter.adjust", { date: "2026-12-12", delta: 5 });
  assert.equal(day(beforeMidnight, "Asia/Kolkata"), "2026-12-12");
  assert.equal(day(afterMidnight, "Asia/Kolkata"), "2026-12-13");
  assert.equal(applicationSummary(s, "2026-12-13").today, 0);
  s = run(s, "counter.adjust", { date: "2026-12-13", delta: 1 }, afterMidnight);
  assert.deepEqual(s.dailyApplications, { "2026-12-12": 5, "2026-12-13": 1 });
});

test("Monday-based weekly, calendar monthly and lifetime totals handle boundaries", () => {
  const s = { ...emptyWorkspace(), dailyApplications: {
    "2026-11-30": 8, "2026-12-06": 10, "2026-12-07": 5, "2026-12-12": 1,
  } };
  assert.deepEqual(applicationSummary(s, "2026-12-12"), { today: 1, week: 6, month: 16, lifetime: 24 });
  assert.equal(activity(s).filter(a => a.kind === "application").reduce((n, a) => n + a.count, 0), 24);
  assert.equal(milestones(s)[0].date, "2026-11-30");
});

test("every response stage, rejection and withdrawal leaves counted effort unchanged", () => {
  let s = run(emptyWorkspace(), "counter.adjust", { date: "2026-12-12", delta: 10 });
  for (const status of STATUSES) {
    s = response(s, status, { application_date: "2026-12-11" });
    assert.equal(applicationSummary(s, "2026-12-12").lifetime, 10);
  }
  assert.equal(s.opportunities.length, 8);
  const stats = analytics(s, "all", "", "2026-12-12");
  assert.equal(stats.total, 10); assert.equal(stats.responses, 7);
  assert.equal(stats.active, 6); assert.equal(stats.interviews, 2); assert.equal(stats.offers, 1);
  assert.equal(stats.responseRate, 70);
  assert.equal(responseSection(s.opportunities.find(o => o.status === "Rejected")), "Rejected");
  assert.equal(responseSection({ status: "Applied" }), "Earlier applications");
  assert.equal(responseSection({ status: "Saved" }), "Saved");
});

test("retries remain idempotent beyond the ordinary 40-command history", () => {
  const c = { type: "counter.adjust", requestId: "lost-reply", data: { date: "2026-12-12", delta: 10 } };
  let s = mutate(emptyWorkspace(), c, beforeMidnight);
  for (let i = 0; i < 50; i++) s = run(s, "profile.save", { name: "Harshita" });
  assert.equal(s.recentRequests.includes(c.requestId), false);
  assert.deepEqual(mutate(s, c, afterMidnight), s);
});

test("invalid counts, impossible dates, future days and arbitrary increments are rejected", () => {
  for (const count of [-1, 1.5, Infinity, "5", 1000001])
    assert.throws(() => run(emptyWorkspace(), "counter.set", { date: "2026-12-12", count, expectedCount: 0 }), /whole number/);
  for (const date of ["2026-02-31", "2026-12-13", "", null])
    assert.throws(() => run(emptyWorkspace(), "counter.adjust", { date, delta: 1 }));
  assert.throws(() => run(emptyWorkspace(), "counter.adjust", { date: "2026-12-12", delta: 999 }), /quick count/);
});
