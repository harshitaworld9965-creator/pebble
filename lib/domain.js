export const STATUSES = [
  "Recruiter response",
  "Assessment received",
  "Assessment completed",
  "Interview scheduled",
  "Interview completed",
  "Offer received",
  "Rejected",
  "Withdrawn",
];
export const LEGACY_STATUSES = [
  "Saved",
  "Preparing application",
  "Applied",
  "Interviewing",
  "Offer received",
  "Offer accepted",
  "Rejected",
  "Withdrawn",
  "No response",
];
export const PROJECT_STATUSES = [
  "Idea",
  "In progress",
  "Paused",
  "Completed",
  "Archived",
];
export const EFFORTS = ["Unspecified", "Small", "Medium", "Large"];
export function emptyWorkspace() {
  return {
    profile: {
      name: "Harshita",
      timezone: "Asia/Kolkata",
      remote: true,
      motion: true,
      energy: null,
      energyDay: null,
    },
    roles: [],
    projects: [],
    resumes: [],
    opportunities: [],
    applicationCounterVersion: 1,
    dailyApplications: {},
    counterRequests: {},
    searches: [],
    recentRequests: [],
  };
}
// Seed once from explicit submission dates; never infer submissions from outcomes.
// Existing opportunity records and timelines remain byte-for-byte intact.
export function migrateWorkspace(input) {
  if (input.applicationCounterVersion === 1) return input;
  const s = structuredClone(input);
  s.dailyApplications = {};
  for (const o of s.opportunities) {
    if (o.application_date) {
      const date = validDate(o.application_date);
      s.dailyApplications[date] = (s.dailyApplications[date] || 0) + 1;
    }
  }
  s.counterRequests = {};
  s.applicationCounterVersion = 1;
  return s;
}
export function applicationCounts(s) {
  return migrateWorkspace(s).dailyApplications;
}
export function isResponse(o) {
  return Boolean(o.response_date || (STATUSES.includes(o.status) && o.status !== "Withdrawn"));
}
export function responseSection(o) {
  if (o.status === "Rejected") return "Rejected";
  if (isResponse(o) || o.status === "Withdrawn") return "Responses";
  return o.status === "Saved" ? "Saved" : "Earlier applications";
}
export function applicationSummary(s, today = day(new Date(), "Asia/Kolkata")) {
  const counts = applicationCounts(s);
  const total = (start) => Object.entries(counts).reduce((n, [date, count]) =>
    date >= start && date <= today ? n + count : n, 0);
  return { today: counts[today] || 0, week: total(periodStart("week", today)),
    month: total(periodStart("month", today)), lifetime: total("0000-00-00") };
}
export function day(value = new Date(), tz = "Asia/Kolkata") {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value))
    return value;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}
export function validDate(v) {
  if (!v) return null;
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(v) ||
    !Number.isFinite(Date.parse(v)) ||
    new Date(v).toISOString().slice(0, 10) !== v
  )
    throw Error("Enter a valid calendar date.");
  return v;
}
const text = (v, max = 20000) =>
  String(v ?? "")
    .trim()
    .slice(0, max);
const required = (v) => {
  const t = text(v, 300);
  if (!t) throw Error("Please fill in the required fields.");
  return t;
};
const oneOf = (v, options, fallback) => (options.includes(v) ? v : fallback);
const url = (v) => {
  v = text(v, 2000);
  if (v && !/^https?:\/\//i.test(v))
    throw Error("Links must start with https:// or http://.");
  if (v) {
    try {
      new URL(v);
    } catch {
      throw Error("Please enter a valid web link.");
    }
  }
  return v;
};
function record(s, collection, id) {
  const r = s[collection].find((x) => x.id === id);
  if (!r) throw Error("This record no longer exists. Refresh and try again.");
  return r;
}
function roles(s, ids = []) {
  return [...new Set(ids)].filter((id) => s.roles.some((r) => r.id === id));
}
function getParent(s, c) {
  return record(
    s,
    c.parentType === "resume" ? "resumes" : "projects",
    c.parentId,
  );
}
function safeFields(input, keys) {
  return Object.fromEntries(keys.map((k) => [k, text(input[k])]));
}
function eventDates(o, d, today) {
  for (const k of [
    "application_date",
    "response_date",
    "invitation_date",
    "offer_date",
    "accepted_date",
    "deadline",
    "followup_date",
  ])
    if (k in d) o[k] = validDate(d[k]);
  if (o.status === "Applied" && !o.application_date) o.application_date = today;
  const implied = {
    "Recruiter response": ["response_date"],
    "Assessment received": ["response_date"],
    "Assessment completed": ["response_date"],
    "Interview scheduled": ["response_date", "invitation_date"],
    "Interview completed": ["response_date", "invitation_date"],
    Interviewing: ["response_date", "invitation_date"],
    "Offer received": ["response_date", "offer_date"],
    "Offer accepted": ["response_date", "offer_date", "accepted_date"],
    Rejected: ["response_date"],
  };
  for (const k of [
    "application_date",
    "response_date",
    "invitation_date",
    "offer_date",
    "accepted_date",
  ])
    if (o[k] && o[k] > today)
      throw Error(
        "Actual application and outcome dates cannot be in the future.",
      );
  for (const k of implied[o.status] || []) if (!o[k] && !(k in d)) o[k] = today;
}
export function mutate(input, c, now = new Date().toISOString()) {
  const s = structuredClone(migrateWorkspace(input));
  if (
    !c ||
    typeof c.requestId !== "string" ||
    !c.requestId ||
    c.requestId.length > 100 ||
    typeof c.type !== "string"
  )
    throw Error("Invalid save request.");
  if (s.recentRequests.includes(c.requestId)) return s;
  if (c.type.startsWith("counter.") && Object.hasOwn(s.counterRequests || {}, c.requestId)) return s;
  const id = c.id || c.requestId;
  const d = c.data || {};
  const today = day(now, s.profile.timezone);
  let r;
  switch (c.type) {
    case "counter.adjust":
    case "counter.set": {
      if (!/^[-a-zA-Z0-9]+$/.test(c.requestId)) throw Error("Invalid counter request.");
      const date = validDate(d.date);
      if (!date || date > day(now, "Asia/Kolkata"))
        throw Error("Choose today or an earlier date.");
      const before = s.dailyApplications[date] || 0;
      if (c.type === "counter.set" && d.expectedCount !== before)
        throw Object.assign(Error("This day’s count changed on another device. Load the latest count before editing."), { status: 409 });
      if (c.type === "counter.adjust" && ![-1, 1, 5, 10].includes(d.delta))
        throw Error("Choose a quick count button.");
      const count = c.type === "counter.set" ? d.count : Math.max(0, before + d.delta);
      if (!Number.isSafeInteger(count) || count < 0 || count > 1000000)
        throw Error("Enter a whole number between 0 and 1,000,000.");
      s.dailyApplications[date] = count;
      s.counterRequests ||= {};
      s.counterRequests[c.requestId] = true;
      break;
    }
    case "profile.save": {
      const tz = text(d.timezone || s.profile.timezone, 100);
      try {
        day(now, tz);
      } catch {
        throw Error("Choose a valid IANA timezone.");
      }
      s.profile = {
        ...s.profile,
        name: required(d.name ?? s.profile.name),
        timezone: tz,
        remote: d.remote ?? s.profile.remote,
        motion: d.motion ?? s.profile.motion,
      };
      if ("energy" in d) {
        s.profile.energy = oneOf(
          d.energy,
          ["Rest", "Low", "Medium", "High"],
          null,
        );
        s.profile.energyDay = today;
      }
      break;
    }
    case "search.save": {
      s.searches ||= [];
      let search = s.searches.find((x) => x.id === id);
      const value = { name: required(d.name), url: url(d.url) };
      if (!value.url) throw Error("Add a search URL.");
      if (search) Object.assign(search, value);
      else s.searches.push({ id, ...value });
      break;
    }
    case "search.delete":
      s.searches = (s.searches || []).filter((x) => x.id !== id);
      break;
    case "role.save": {
      r = s.roles.find((x) => x.id === id);
      const v = {
        ...safeFields(d, ["notes", "salary", "skills"]),
        name: required(d.name),
        color: oneOf(
          d.color,
          ["lavender", "mint", "blue", "peach", "pink", "yellow"],
          "lavender",
        ),
        intent: oneOf(
          d.intent,
          ["Actively exploring", "Long-term ambition", "Immediate income"],
          "Actively exploring",
        ),
        status: oneOf(d.status, ["Active", "Paused", "Archived"], "Active"),
      };
      if (r) Object.assign(r, v, { updated_at: now });
      else s.roles.push({ id, ...v, created_at: now, updated_at: now });
      break;
    }
    case "role.delete":
      s.roles = s.roles.filter((x) => x.id !== id);
      for (const x of [...s.projects, ...s.resumes])
        x.roles = x.roles.filter((y) => y !== id);
      for (const x of s.opportunities) if (x.role === id) x.role = "";
      break;
    case "project.save": {
      r = s.projects.find((x) => x.id === id);
      const v = {
        ...safeFields(d, ["description", "notes", "technologies"]),
        name: required(d.name),
        kind: oneOf(
          d.kind,
          ["New idea", "Existing project"],
          "Existing project",
        ),
        roles: roles(s, d.roles),
        github: url(d.github),
        live: url(d.live),
      };
      if (r) Object.assign(r, v, { updated_at: now });
      else
        s.projects.push({
          id,
          ...v,
          status: "Idea",
          tasks: [],
          screenshots: [],
          completed_at: null,
          first_completed_at: null,
          portfolio_ready: false,
          first_portfolio_ready_at: null,
          created_at: now,
          updated_at: now,
        });
      break;
    }
    case "project.status":
      r = record(s, "projects", id);
      {
        const status = oneOf(d.status, PROJECT_STATUSES, r.status);
        if (status !== r.status) {
          r.status = status;
          if (status === "Completed") {
            r.completed_at = now;
            r.first_completed_at ||= now;
          } else {
            r.completed_at = null;
            if (
              status === "Archived" ||
              status === "Idea" ||
              status === "In progress" ||
              status === "Paused"
            )
              r.portfolio_ready = false;
          }
          r.updated_at = now;
        }
        break;
      }
    case "project.ready":
      r = record(s, "projects", id);
      if (d.ready && r.status !== "Completed")
        throw Error(
          "Mark the project complete before adding it to your portfolio.",
        );
      r.portfolio_ready = !!d.ready;
      if (d.ready) r.first_portfolio_ready_at ||= now;
      r.updated_at = now;
      break;
    case "project.correct":
      r = record(s, "projects", id);
      if (d.kind === "portfolio") {
        r.first_portfolio_ready_at = null;
        r.portfolio_ready = false;
      } else {
        r.first_completed_at = null;
        r.first_portfolio_ready_at = null;
        r.completed_at = null;
        r.portfolio_ready = false;
        r.status = "In progress";
      }
      r.updated_at = now;
      break;
    case "project.delete":
      s.projects = s.projects.filter((x) => x.id !== id);
      for (const o of s.opportunities)
        o.projects = (o.projects || []).filter((x) => x !== id);
      break;
    case "resume.save":
      r = record(s, "resumes", id);
      Object.assign(r, {
        name: required(d.name),
        status: oneOf(d.status, ["Draft", "Ready to use", "Archived"], "Draft"),
        roles: roles(s, d.roles),
        notes: text(d.notes),
        updated_at: now,
      });
      break;
    case "resume.delete":
      r = record(s, "resumes", id);
      if (
        s.opportunities.some((o) =>
          r.versions.some((v) => v.id === o.resume_version),
        )
      )
        throw Error(
          "An application uses this résumé. Archive it, or remove its application reference first.",
        );
      s.resumes = s.resumes.filter((x) => x.id !== id);
      break;
    case "version.add": {
      if (!c.trustedFile) throw Error("Upload a résumé file first.");
      r = s.resumes.find((x) => x.id === c.familyId);
      if (!r) {
        r = {
          id: c.familyId || id,
          name: required(d.name),
          roles: roles(s, d.roles),
          status: "Draft",
          notes: "",
          tasks: [],
          versions: [],
          created_at: now,
          updated_at: now,
        };
        s.resumes.push(r);
      }
      r.versions.push({
        id,
        file: c.trustedFile,
        name: text(d.filename, 300),
        mime: d.mime,
        size: d.size,
        notes: text(d.notes),
        uploaded_at: now,
      });
      r.updated_at = now;
      break;
    }
    case "attachment.add": {
      if (!c.trustedFile) throw Error("Upload a file first.");
      r = record(
        s,
        c.parentType === "project" ? "projects" : "opportunities",
        c.parentId,
      );
      const key = c.parentType === "project" ? "screenshots" : "attachments";
      r[key] ||= [];
      r[key].push({
        id,
        file: c.trustedFile,
        name: text(d.filename, 300),
        mime: d.mime,
        size: d.size,
        uploaded_at: now,
      });
      break;
    }
    case "attachment.delete":
      r = record(
        s,
        c.parentType === "project" ? "projects" : "opportunities",
        c.parentId,
      );
      {
        const key = c.parentType === "project" ? "screenshots" : "attachments";
        r[key] = (r[key] || []).filter((x) => x.id !== id);
        break;
      }
    case "task.save":
      r = getParent(s, c);
      {
        let t = r.tasks.find((x) => x.id === id);
        const v = {
          title: required(d.title),
          effort: oneOf(d.effort, EFFORTS, "Unspecified"),
        };
        if (t) Object.assign(t, v);
        else r.tasks.push({ id, ...v, completed_at: null, created_at: now });
        r.updated_at = now;
        break;
      }
    case "task.toggle":
      r = getParent(s, c);
      {
        const t = r.tasks.find((x) => x.id === id);
        if (!t) throw Error("Task not found.");
        if (!!d.done !== !!t.completed_at) t.completed_at = d.done ? now : null;
        r.updated_at = now;
        break;
      }
    case "task.move":
      r = getParent(s, c);
      {
        const i = r.tasks.findIndex((x) => x.id === id),
          j = i + (d.direction === "up" ? -1 : 1);
        if (i >= 0 && j >= 0 && j < r.tasks.length)
          [r.tasks[i], r.tasks[j]] = [r.tasks[j], r.tasks[i]];
        break;
      }
    case "task.delete":
      r = getParent(s, c);
      r.tasks = r.tasks.filter((x) => x.id !== id);
      break;
    case "opportunity.save": {
      r = s.opportunities.find((x) => x.id === id);
      const status = oneOf(d.status, [...STATUSES, ...LEGACY_STATUSES], "Recruiter response");
      const prev = r?.status;
      const factsBefore = Object.fromEntries(
        [
          "application_date",
          "response_date",
          "invitation_date",
          "offer_date",
          "accepted_date",
        ].map((k) => [k, r?.[k] || null]),
      );
      const version = d.resume_version || "";
      if (
        version &&
        !s.resumes.some((x) => x.versions.some((v) => v.id === version))
      )
        throw Error("Select an existing résumé version.");
      const v = {
        ...safeFields(d, [
          "description",
          "source",
          "location",
          "eligibility",
          "salary",
          "currency",
          "recruiter",
          "contact",
          "notes",
          "requirements",
          "concerns",
          "cover_letter",
        ]),
        title: required(d.title),
        company: required(d.company),
        url: url(d.url),
        role: s.roles.some((x) => x.id === d.role) ? d.role : "",
        arrangement: oneOf(
          d.arrangement,
          ["Remote", "Hybrid", "On-site", "Unspecified"],
          "Unspecified",
        ),
        employment: oneOf(
          d.employment,
          [
            "Full-time",
            "Part-time",
            "Contract",
            "Freelance",
            "Other",
            "Unspecified",
          ],
          "Unspecified",
        ),
        resume_version: version,
        projects: (d.projects || []).filter((x) =>
          s.projects.some((p) => p.id === x),
        ),
        status,
      };
      if (!r) {
        r = {
          id,
          history: [],
          interviews: [],
          followups: [],
          attachments: [],
          created_at: now,
        };
        s.opportunities.push(r);
      }
      Object.assign(r, v, { updated_at: now });
      eventDates(r, d, today);
      if (prev !== status)
        r.history.push({
          id: c.requestId,
          from: prev || null,
          to: status,
          at: now,
          note: text(d.history_note),
          facts_before: factsBefore,
        });
      break;
    }
    case "opportunity.delete":
      s.opportunities = s.opportunities.filter((x) => x.id !== id);
      break;
    case "history.correct":
      r = record(s, "opportunities", c.parentId);
      {
        const last = r.history.at(-1);
        if (last?.id !== id)
          throw Error(
            "Correct the most recent transition first. Earlier outcome dates can also be edited directly.",
          );
        r.history.pop();
        r.status = last.from || "Saved";
        Object.assign(r, last.facts_before || {});
        r.updated_at = now;
        break;
      }
    case "interaction.save":
      r = record(s, "opportunities", c.parentId);
      {
        const key = c.kind === "interview" ? "interviews" : "followups";
        const v = {
          title: required(d.title),
          scheduled: validDate(d.scheduled),
          occurred: validDate(d.occurred),
          notes: text(d.notes),
        };
        if (v.occurred && v.occurred > today)
          throw Error("An actual occurrence date cannot be in the future.");
        let it = r[key].find((x) => x.id === id);
        if (it) Object.assign(it, v);
        else r[key].push({ id, ...v, created_at: now });
        r.updated_at = now;
        break;
      }
    case "interaction.delete":
      r = record(s, "opportunities", c.parentId);
      {
        const key = c.kind === "interview" ? "interviews" : "followups";
        r[key] = r[key].filter((x) => x.id !== id);
        break;
      }
    default:
      throw Error("Unknown action.");
  }
  s.recentRequests = [...s.recentRequests, c.requestId].slice(-40);
  return s;
}
export function activity(s) {
  const a = [];
  const add = (kind, id, date, label, record, type, roleIds = []) => {
    if (date)
      a.push({
        id: kind + ":" + id,
        kind,
        date: day(date, s.profile.timezone),
        label,
        record,
        type,
        roles: roleIds,
      });
  };
  for (const p of s.projects) {
    for (const t of p.tasks)
      add("task", t.id, t.completed_at, t.title, p.id, "project", p.roles);
    add(
      "project",
      p.id,
      p.first_completed_at,
      "Completed " + p.name,
      p.id,
      "project",
      p.roles,
    );
    add(
      "portfolio",
      p.id,
      p.first_portfolio_ready_at,
      "Portfolio ready: " + p.name,
      p.id,
      "project",
      p.roles,
    );
  }
  for (const r of s.resumes) {
    for (const t of r.tasks)
      add("task", t.id, t.completed_at, t.title, r.id, "resume", r.roles);
    for (const v of r.versions)
      add(
        "upload",
        v.id,
        v.uploaded_at,
        "Uploaded " + r.name,
        r.id,
        "resume",
        r.roles,
      );
  }
  for (const o of s.opportunities) {
    const ids = o.role ? [o.role] : [];
    add(
      "saved",
      o.id,
      o.created_at,
      "Added " + o.title,
      o.id,
      "opportunity",
      ids,
    );
    for (const i of o.interviews)
      add(
        "interview",
        i.id,
        i.occurred,
        "Attended: " + i.title,
        o.id,
        "opportunity",
        ids,
      );
    for (const f of o.followups)
      add(
        "followup",
        f.id,
        f.occurred,
        "Followed up: " + f.title,
        o.id,
        "opportunity",
        ids,
      );
  }
  for (const [date, count] of Object.entries(applicationCounts(s))) {
    if (count) a.push({ id: "application:" + date, kind: "application", date,
      label: `${count} application${count === 1 ? "" : "s"} sent`, count,
      record: date, type: "counter", roles: [] });
  }
  return a.sort(
    (x, y) => y.date.localeCompare(x.date) || x.id.localeCompare(y.id),
  );
}
export function periodStart(period, today) {
  const d = new Date(today + "T12:00:00Z");
  if (period === "week") {
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    return d.toISOString().slice(0, 10);
  }
  if (period === "month") return today.slice(0, 7) + "-01";
  return "0000-00-00";
}
export function analytics(
  s,
  period = "all",
  role = "",
  today = day(new Date(), s.profile.timezone),
) {
  const start = periodStart(period, today);
  const inPeriod = (date) => date && date >= start && date <= today;
  const cohort = s.opportunities.filter(o => !role || o.role === role);
  const total = Object.entries(applicationCounts(s)).reduce((n, [date, count]) =>
    inPeriod(date) ? n + count : n, 0);
  const responses = cohort.filter(o => isResponse(o) && inPeriod(o.response_date)).length;
  const interviews = cohort.filter(o => inPeriod(o.invitation_date)).length;
  const offers = cohort.filter(o => inPeriod(o.offer_date)).length;
  const active = cohort.filter(o => isResponse(o) &&
    !["Rejected", "Withdrawn", "Offer accepted", "No response"].includes(o.status)).length;
  return { cohort, total, responses, interviews, offers, active,
    responseRate: total ? Math.round(responses / total * 100) : null,
    interviewRate: total ? Math.round(interviews / total * 100) : null };
}

export function milestones(s) {
  const first = (items, key) =>
    items
      .map((x) => x[key])
      .filter(Boolean)
      .sort()[0];
  return [
    {
      label: "First application sent",
      date: Object.keys(applicationCounts(s)).filter(d => applicationCounts(s)[d] > 0).sort()[0],
    },
    {
      label: "First project completed",
      date: first(s.projects, "first_completed_at"),
    },
    {
      label: "First portfolio piece",
      date: first(s.projects, "first_portfolio_ready_at"),
    },
    {
      label: "First interview invitation",
      date: first(s.opportunities, "invitation_date"),
    },
    {
      label: "First offer accepted",
      date: first(s.opportunities, "accepted_date"),
    },
  ].filter((x) => x.date);
}
export function suggestions(
  s,
  energy,
  dismissed = [],
  now = new Date().toISOString(),
) {
  if (energy === "Rest") return [];
  const a = [],
    today = day(now, s.profile.timezone);
  const eligible = (ids) =>
    !ids.length ||
    ids.some((id) => s.roles.find((r) => r.id === id)?.status === "Active");
  const effortOK = (e) =>
    !energy ||
    e === "Unspecified" ||
    energy === "High" ||
    (energy === "Medium" && e !== "Large") ||
    (energy === "Low" && e === "Small");
  for (const p of s.projects.filter(
    (x) => ["Idea", "In progress"].includes(x.status) && eligible(x.roles),
  )) {
    const t = p.tasks.find((x) => !x.completed_at);
    if (t && effortOK(t.effort))
      a.push({
        id: "task:" + t.id,
        title: t.title,
        subtitle: p.name,
        effort: t.effort,
        type: "project",
        record: p.id,
        created: p.created_at,
        priority: 2,
      });
  }
  for (const r of s.resumes.filter(
    (x) => x.status !== "Archived" && eligible(x.roles),
  )) {
    const t = r.tasks.find((x) => !x.completed_at);
    if (t && effortOK(t.effort))
      a.push({
        id: "task:" + t.id,
        title: t.title,
        subtitle: r.name,
        effort: t.effort,
        type: "resume",
        record: r.id,
        created: r.created_at,
        priority: 2,
      });
  }
  for (const o of s.opportunities.filter(
    (x) =>
      !["Rejected", "Withdrawn", "No response", "Offer accepted"].includes(
        x.status,
      ) && eligible(x.role ? [x.role] : []),
  )) {
    for (const i of o.interviews.filter(
      (x) => !x.occurred && x.scheduled && x.scheduled >= today,
    ))
      a.push({
        id: "interview:" + i.id,
        title: "Prepare for " + i.title,
        subtitle: o.company,
        effort: "Unspecified",
        type: "opportunity",
        record: o.id,
        date: i.scheduled,
        priority: 0,
        created: o.created_at,
      });
    for (const f of o.followups.filter(
      (x) => !x.occurred && x.scheduled && x.scheduled >= today,
    ))
      a.push({
        id: "followup:" + f.id,
        title: f.title,
        subtitle: o.company,
        effort: "Unspecified",
        type: "opportunity",
        record: o.id,
        date: f.scheduled,
        priority: 0,
        created: o.created_at,
      });
    if (["Saved", "Preparing application"].includes(o.status))
      a.push({
        id: "job:" + o.id,
        title:
          (o.status === "Saved" ? "Review " : "Continue application: ") +
          o.title,
        subtitle: o.company,
        effort: "Unspecified",
        type: "opportunity",
        record: o.id,
        priority: 3,
        created: o.created_at,
      });
  }
  a.sort(
    (x, y) =>
      x.priority - y.priority ||
      (x.date || "").localeCompare(y.date || "") ||
      x.created.localeCompare(y.created) ||
      x.id.localeCompare(y.id),
  );
  const filtered = a.filter((x) => !dismissed.includes(x.id));
  const picked = [];
  for (const x of filtered)
    if (!picked.some((y) => y.type === x.type)) picked.push(x);
  for (const x of filtered) if (!picked.includes(x)) picked.push(x);
  return picked.slice(0, 3);
}
