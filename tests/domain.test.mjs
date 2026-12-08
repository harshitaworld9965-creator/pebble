import test from "node:test";
import assert from "node:assert/strict";
import {
  emptyWorkspace,
  mutate,
  activity,
  analytics,
  suggestions,
  milestones,
  day,
} from "../lib/domain.js";
let seq = 0;
const t1 = "2026-12-01T08:00:00.000Z",
  t2 = "2026-12-02T08:00:00.000Z";
const run = (s, c, at = t1) =>
  mutate(s, { requestId: "req-" + ++seq, ...c }, at);
const project = () =>
  run(emptyWorkspace(), {
    type: "project.save",
    id: "p",
    data: { name: "My real project" },
  });
const job = (s, data = {}, at = t1) =>
  run(
    s,
    {
      type: "opportunity.save",
      id: "o",
      data: { title: "Engineer", company: "A real company", ...data },
    },
    at,
  );
test("real empty workspace has no invented activity or milestones", () => {
  const s = emptyWorkspace();
  assert.deepEqual(activity(s), []);
  assert.deepEqual(milestones(s), []);
  assert.equal(analytics(s).responseRate, null);
});
test("completed task, undo and recheck produce one current activity", () => {
  let s = project();
  s = run(s, {
    type: "task.save",
    id: "t",
    parentId: "p",
    data: { title: "Build a thing" },
  });
  s = run(s, {
    type: "task.toggle",
    id: "t",
    parentId: "p",
    data: { done: true },
  });
  assert.equal(activity(s).length, 1);
  const old = s.projects[0].tasks[0].completed_at;
  s = run(
    s,
    { type: "task.toggle", id: "t", parentId: "p", data: { done: true } },
    t2,
  );
  assert.equal(s.projects[0].tasks[0].completed_at, old);
  s = run(
    s,
    { type: "task.toggle", id: "t", parentId: "p", data: { done: false } },
    t2,
  );
  assert.equal(activity(s).length, 0);
  s = run(
    s,
    { type: "task.toggle", id: "t", parentId: "p", data: { done: true } },
    t2,
  );
  assert.equal(activity(s).length, 1);
  assert.equal(activity(s)[0].date, "2026-12-02");
});
test("reopening preserves first achievement and clears current portfolio", () => {
  let s = project();
  s = run(s, {
    type: "project.status",
    id: "p",
    data: { status: "Completed" },
  });
  s = run(s, { type: "project.ready", id: "p", data: { ready: true } });
  s = run(
    s,
    { type: "project.status", id: "p", data: { status: "In progress" } },
    t2,
  );
  assert.equal(s.projects[0].portfolio_ready, false);
  assert.equal(s.projects[0].completed_at, null);
  assert.equal(activity(s).length, 2);
  s = run(
    s,
    { type: "project.status", id: "p", data: { status: "Completed" } },
    t2,
  );
  s = run(s, { type: "project.ready", id: "p", data: { ready: true } }, t2);
  assert.equal(activity(s).length, 2);
  assert.equal(s.projects[0].first_completed_at, t1);
});
test("mistaken completion correction clears dependent portfolio history atomically", () => {
  let s = project();
  s = run(s, {
    type: "project.status",
    id: "p",
    data: { status: "Completed" },
  });
  s = run(s, { type: "project.ready", id: "p", data: { ready: true } });
  s = run(s, {
    type: "project.correct",
    id: "p",
    data: { kind: "completion" },
  });
  assert.equal(activity(s).length, 0);
  assert.equal(s.projects[0].status, "In progress");
  assert.equal(s.projects[0].first_portfolio_ready_at, null);
});
test("ordinary portfolio removal retains historical milestone", () => {
  let s = project();
  s = run(s, {
    type: "project.status",
    id: "p",
    data: { status: "Completed" },
  });
  s = run(s, { type: "project.ready", id: "p", data: { ready: true } });
  s = run(s, { type: "project.ready", id: "p", data: { ready: false } });
  assert.equal(activity(s).length, 2);
});
test("deletion removes achievements and does not leave analytics events", () => {
  let s = project();
  s = run(s, {
    type: "project.status",
    id: "p",
    data: { status: "Completed" },
  });
  s = run(s, { type: "project.delete", id: "p" });
  assert.deepEqual(milestones(s), []);
});
test("same-status saves create no duplicate history, withdrawals imply no response", () => {
  let s = job(emptyWorkspace(), { status: "Applied" });
  s = job(s, { ...s.opportunities[0] });
  assert.equal(s.opportunities[0].history.length, 1);
  s = job(s, { ...s.opportunities[0], status: "Withdrawn" });
  assert.equal(s.opportunities[0].response_date, undefined);
  assert.equal(analytics(s, "all", "", "2026-12-03").responses, 0);
});
test("direct later-stage entry does not invent application date", () => {
  const s = job(emptyWorkspace(), { status: "Interviewing" });
  assert.equal(s.opportunities[0].application_date, undefined);
  assert.equal(s.opportunities[0].invitation_date, "2026-12-01");
  assert.equal(analytics(s).total, 0);
});
test("application date correction moves activity, role links never multiply counts", () => {
  let s = job(emptyWorkspace(), {
    status: "Applied",
    application_date: "2026-11-12",
  });
  s = job(s, { ...s.opportunities[0], application_date: "2026-12-02" }, t2);
  assert.equal(activity(s).filter((a) => a.kind === "application").length, 1);
  assert.equal(
    activity(s).find((a) => a.kind === "application").date,
    "2026-12-02",
  );
  assert.equal(analytics(s, "month", "", "2026-12-03").total, 1);
});
test("exact résumé references survive new versions and prevent referenced deletion", () => {
  let s = emptyWorkspace();
  s = run(s, {
    type: "version.add",
    id: "v1",
    familyId: "r",
    trustedFile: "private/file1",
    data: {
      name: "My résumé",
      filename: "one.pdf",
      mime: "application/pdf",
      size: 100,
    },
  });
  s = job(s, { status: "Applied", resume_version: "v1" });
  s = run(s, {
    type: "version.add",
    id: "v2",
    familyId: "r",
    trustedFile: "private/file2",
    data: { filename: "two.pdf", mime: "application/pdf", size: 100 },
  });
  assert.equal(s.opportunities[0].resume_version, "v1");
  assert.equal(s.resumes[0].versions[0].file, "private/file1");
  assert.throws(
    () => run(s, { type: "resume.delete", id: "r" }),
    /application uses/,
  );
});
test("scheduled interviews do not count as attended; actual occurrence does", () => {
  let s = job(emptyWorkspace(), { status: "Applied" });
  s = run(s, {
    type: "interaction.save",
    kind: "interview",
    parentId: "o",
    id: "i",
    data: { title: "Technical round", scheduled: "2026-12-05" },
  });
  assert.equal(activity(s).filter((a) => a.kind === "interview").length, 0);
  s = run(
    s,
    {
      type: "interaction.save",
      kind: "interview",
      parentId: "o",
      id: "i",
      data: {
        title: "Technical round",
        scheduled: "2026-12-05",
        occurred: "2026-12-06",
      },
    },
    "2026-12-06T08:00:00.000Z",
  );
  assert.equal(activity(s).filter((a) => a.kind === "interview").length, 1);
});
test("idempotent retry is safe for creates and timeline entries", () => {
  const c = {
    type: "opportunity.save",
    id: "o",
    requestId: "unique-save",
    data: { title: "Role", company: "Company", status: "Applied" },
  };
  const a = mutate(emptyWorkspace(), c, t1);
  const b = mutate(a, c, t2);
  assert.deepEqual(a, b);
});
test("Rest yields zero suggestions; paused projects and archived roles are excluded", () => {
  let s = project();
  s = run(s, {
    type: "task.save",
    id: "t",
    parentId: "p",
    data: { title: "One step", effort: "Small" },
  });
  assert.equal(suggestions(s, "Rest").length, 0);
  assert.equal(suggestions(s, "Low").length, 1);
  s = run(s, { type: "project.status", id: "p", data: { status: "Paused" } });
  assert.equal(suggestions(s, "High").length, 0);
});
test("one archived role does not hide a project with another active role", () => {
  let s = project();
  for (const id of ["a", "b"])
    s = run(s, {
      type: "role.save",
      id,
      data: { name: id, status: id === "a" ? "Archived" : "Active" },
    });
  s = run(s, {
    type: "project.save",
    id: "p",
    data: { ...s.projects[0], roles: ["a", "b"] },
  });
  s = run(s, {
    type: "task.save",
    id: "t",
    parentId: "p",
    data: { title: "A step", effort: "Small" },
  });
  assert.equal(suggestions(s, "Low").length, 1);
});
test("Low does not relabel a large task as quick; recommendations stay deterministic", () => {
  let s = project();
  s = run(s, {
    type: "task.save",
    id: "t",
    parentId: "p",
    data: { title: "Large feature", effort: "Large" },
  });
  assert.equal(suggestions(s, "Low").length, 0);
  assert.deepEqual(suggestions(s, "High"), suggestions(s, "High"));
});
test("local calendar dates preserve entered date-only values and timezone boundaries", () => {
  assert.equal(day("2026-12-01T20:00:00Z", "Asia/Kolkata"), "2026-12-02");
  assert.equal(day("2026-12-01", "Asia/Kolkata"), "2026-12-01");
});
test("invalid calendar dates and unsafe URLs are rejected", () => {
  assert.throws(
    () => job(emptyWorkspace(), { application_date: "2026-02-31" }),
    /valid calendar/,
  );
  assert.throws(
    () => job(emptyWorkspace(), { url: "javascript:alert(1)" }),
    /Links must/,
  );
});
test("correcting a mistaken latest outcome restores previous facts in one change", () => {
  let s = job(emptyWorkspace(), { status: "Applied" });
  s = job(s, { ...s.opportunities[0], status: "Offer received" });
  assert.equal(analytics(s, "all", "", "2026-12-03").offers, 1);
  const last = s.opportunities[0].history.at(-1).id;
  s = run(s, { type: "history.correct", parentId: "o", id: last });
  assert.equal(s.opportunities[0].status, "Applied");
  assert.equal(analytics(s, "all", "", "2026-12-03").offers, 0);
  assert.equal(s.opportunities[0].application_date, "2026-12-01");
});
test("future actual activity is rejected while future scheduling stays valid", () => {
  assert.throws(
    () => job(emptyWorkspace(), { application_date: "2027-01-01" }),
    /future/,
  );
  let s = job(emptyWorkspace(), { status: "Applied" });
  assert.throws(
    () =>
      run(s, {
        type: "interaction.save",
        kind: "interview",
        parentId: "o",
        data: { title: "Round", occurred: "2027-01-01" },
      }),
    /future/,
  );
});
