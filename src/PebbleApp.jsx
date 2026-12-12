import ApplicationCounter, { useISTDay } from "./ApplicationCounter.jsx";
import { ThemeToggle } from "./Theme.jsx";
import { apiFetch, uploadFile } from "./supabase.js";
import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Home,
  Folder,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  Settings,
  Plus,
  X,
  Leaf,
  BatteryMedium,
  Zap,
  Sun,
  Check,
  CheckCheck,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ArrowUp,
  ArrowDown,
  Search,
  ExternalLink,
  Upload,
  FileText,
  Download,
  Link as LinkIcon,
  CalendarDays,
  MoreHorizontal,
  Code2,
  Palette,
  Mail,
  Globe,
  Heart,
  Sparkles,
  Trophy,
  Clock,
  Trash2,
  Pencil,
  RefreshCw,
  WifiOff,
  CheckCircle2,
  BookOpen,
  Layers,
  Flower2,
  Archive,
  Undo2,
  LogOut,
} from "lucide-react";
import {
  STATUSES,
  LEGACY_STATUSES,
  applicationCounts,
  applicationSummary,
  responseSection,
  PROJECT_STATUSES,
  EFFORTS,
  day,
  activity,
  analytics,
  milestones,
  suggestions,
  periodStart,
} from "../lib/domain";
const NAV = [
  ["Today", Home],
  ["My Work", Folder],
  ["Job Hunt", BriefcaseBusiness],
  ["Progress", ChartNoAxesCombined],
];
const COLORS = ["lavender", "mint", "blue", "peach", "pink", "yellow"];
const uid = () => crypto.randomUUID();
const formatDate = (v, tz) =>
  v
    ? new Date(v.length === 10 ? v + "T12:00:00Z" : v).toLocaleDateString(
        "en-IN",
        {
          day: "numeric",
          month: "short",
          year: "numeric",
          timeZone: v.length === 10 ? "UTC" : tz,
        },
      )
    : "Not recorded";
const Icon = ({ of: C, ...p }) => (
  <C size={22} strokeWidth={2.1} aria-hidden="true" {...p} />
);
const Button = ({ children, color = "yellow", className = "", ...p }) => (
  <button className={`button ${color} ${className}`} {...p}>
    {children}
  </button>
);
const IconButton = ({ icon, label, ...p }) => (
  <button className="icon-button" aria-label={label} title={label} {...p}>
    <Icon of={icon} />
  </button>
);
const Badge = ({ children, color = "lavender" }) => (
  <span className={`badge ${color}`}>{children}</span>
);
function Mascot({ size = 120, rest = false, className = "" }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return (
    <svg
      ref={ref}
      data-active={visible}
      className={`mascot ${rest ? "rest" : ""} ${className}`}
      width={size}
      height={(size * 185) / 200}
      viewBox="0 0 200 185"
      aria-hidden="true"
    >
      <ellipse cx="100" cy="172" rx="64" ry="8" fill="#171717" opacity=".25" />
      <g
        className="left-arm"
        fill="none"
        stroke="#171717"
        strokeWidth="4"
        strokeLinecap="round"
      >
        <path d="M40 93 Q22 105 15 88" />
      </g>
      <g
        className="right-arm"
        fill="none"
        stroke="#171717"
        strokeWidth="4"
        strokeLinecap="round"
      >
        <path d="M160 93 Q181 99 184 76" />
      </g>
      <g stroke="#171717" strokeWidth="4" strokeLinecap="round" fill="none">
        <path d="M66 139 L61 165 H48 M134 139 L139 165 H152" />
      </g>
      <g className="body">
        <path
          d="M38 101 C34 63 64 27 100 29 C136 24 166 57 164 102 C168 133 141 150 100 148 C59 150 34 133 38 101Z"
          fill="#C4B5FD"
          stroke="#171717"
          strokeWidth="4"
        />
        {rest ? (
          <g
            fill="none"
            stroke="#171717"
            strokeWidth="3.5"
            strokeLinecap="round"
          >
            <path d="M74 93 Q79 98 84 93 M116 93 Q121 98 126 93" />
          </g>
        ) : (
          <g className="eyes" fill="#171717">
            <ellipse cx="79" cy="92" rx="4.5" ry="6" />
            <ellipse cx="121" cy="92" rx="4.5" ry="6" />
          </g>
        )}
        <ellipse cx="66" cy="108" rx="8" ry="4.5" fill="#FFB8D9" />
        <ellipse cx="134" cy="108" rx="8" ry="4.5" fill="#FFB8D9" />
        <path
          d="M90 106 Q100 116 110 106"
          fill="none"
          stroke="#171717"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
function Empty({
  icon = Folder,
  title,
  description,
  action,
  label,
  color = "lavender",
}) {
  return (
    <div className="empty-state">
      <div className={`empty-art ${color}`}>
        <Icon of={icon} size={36} />
        <span className="little-spark">✦</span>
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action && (
        <Button onClick={action}>
          <Icon of={Plus} size={19} />
          {label}
        </Button>
      )}
    </div>
  );
}
function Tabs({ items, value, onChange, label }) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {items.map((t) => (
        <button
          key={t}
          role="tab"
          aria-selected={value === t}
          tabIndex={value === t ? 0 : -1}
          className={value === t ? "active" : ""}
          onClick={() => onChange(t)}
          onKeyDown={(e) => {
            const i = items.indexOf(t);
            if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
              e.preventDefault();
              const next =
                items[
                  (i + (e.key === "ArrowRight" ? 1 : items.length - 1)) %
                    items.length
                ];
              onChange(next);
              e.currentTarget.parentElement.children[
                items.indexOf(next)
              ].focus();
            }
          }}
        >
          {t}
        </button>
      ))}
    </div>
  );
}
function Field({ field, value, onChange, workspace }) {
  const {
    name,
    label,
    type = "text",
    options,
    required,
    placeholder,
    hint,
  } = field;
  const id = "field-" + name;
  if (type === "roles" || type === "projects") {
    const list = type === "roles" ? workspace.roles : workspace.projects;
    return (
      <fieldset className="field">
        <legend>{label}</legend>
        {!list.length ? (
          <p className="field-hint">
            {type === "roles"
              ? "Add a career role in Job Hunt whenever you like."
              : "Add projects in My Work whenever you like."}
          </p>
        ) : (
          <div className="check-options">
            {list.map((x) => (
              <label key={x.id}>
                <input
                  type="checkbox"
                  checked={(value || []).includes(x.id)}
                  onChange={(e) =>
                    onChange(
                      e.target.checked
                        ? [...(value || []), x.id]
                        : (value || []).filter((y) => y !== x.id),
                    )
                  }
                />
                {x.name}
              </label>
            ))}
          </div>
        )}
      </fieldset>
    );
  }
  if (type === "checkbox")
    return (
      <label className="check-field">
        <input
          type="checkbox"
          checked={!!value}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span>
          {label}
          {hint && <small>{hint}</small>}
        </span>
      </label>
    );
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      {type === "textarea" ? (
        <textarea
          id={id}
          value={value || ""}
          rows={3}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
        />
      ) : type === "select" ? (
        <div className="select-wrap">
          <select
            id={id}
            value={value ?? ""}
            onChange={(e) => onChange(e.target.value)}
            required={required}
          >
            {(options || []).map((o) => (
              <option
                key={typeof o === "string" ? o : o.value}
                value={typeof o === "string" ? o : o.value}
              >
                {typeof o === "string" ? o : o.label}
              </option>
            ))}
          </select>
          <ChevronDown size={16} />
        </div>
      ) : (
        <input
          id={id}
          type={type}
          required={required}
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          maxLength={type === "date" ? undefined : 2000}
        />
      )}
      {hint && <small>{hint}</small>}
    </div>
  );
}
function Modal({
  config,
  workspace,
  onClose,
  onSubmit,
  busy,
  conflict,
  onRefresh,
}) {
  const [values, setValues] = useState(config.values || {});
  const [file, setFile] = useState(null);
  const [optional, setOptional] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef(null);
  const dirty = useRef(false);
  const initialFocus = useRef(null);
  const close = () => {
    if (dirty.current && !window.confirm("Discard the changes in this form?"))
      return;
    onClose();
  };
  useEffect(() => {
    const previous = document.activeElement;
    dialog.current.showModal();
    initialFocus.current =
      dialog.current.querySelector("input,select,textarea") ||
      dialog.current.querySelector("button");
    initialFocus.current?.focus();
    return () => previous?.focus?.();
  }, []);
  const update = (name, value) => {
    dirty.current = true;
    setValues((v) => ({ ...v, [name]: value }));
  };
  return (
    <dialog
      ref={dialog}
      className="modal"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      aria-labelledby="dialog-title"
    >
      <div className="modal-header">
        <div>
          <span className="eyebrow">YOUR LITTLE WORKSPACE</span>
          <h2 id="dialog-title">{config.title}</h2>
        </div>
        <IconButton
          icon={X}
          label="Close form"
          onClick={close}
          disabled={busy}
        />
      </div>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          try {
            if (config.upload && !file) throw Error("Choose a file to upload.");
            await onSubmit(values, file);
            dirty.current = false;
            onClose();
          } catch (e) {
            setError(e.message);
          }
        }}
      >
        <div className="modal-body">
          {config.description && <p className="muted">{config.description}</p>}
          {config.fields
            .filter((f) => !f.optional || optional)
            .map((f) => (
              <Field
                key={f.name}
                field={f}
                value={values[f.name]}
                onChange={(v) => update(f.name, v)}
                workspace={workspace}
              />
            ))}
          {config.fields.some((f) => f.optional) && (
            <button
              type="button"
              className="text-button optional-toggle"
              onClick={() => setOptional(!optional)}
            >
              <Icon of={optional ? ChevronDown : Plus} size={17} />
              {optional ? "Hide optional details" : "Add optional details"}
            </button>
          )}
          {config.upload && (
            <div className="field">
              <label htmlFor="upload-file">
                {config.upload === "resume" ? "Résumé file" : "Attachment"} *
              </label>
              <label className="file-drop" htmlFor="upload-file">
                <Upload size={30} />
                <strong>{file ? file.name : "Choose a file"}</strong>
                <span>
                  {config.upload === "resume"
                    ? "PDF or DOCX · up to 10 MB"
                    : config.upload === "screenshot"
                      ? "PNG, JPG or WebP · up to 10 MB"
                      : "PDF, DOCX or image · up to 10 MB"}
                </span>
                <input
                  id="upload-file"
                  type="file"
                  accept={
                    config.upload === "resume"
                      ? ".pdf,.docx"
                      : config.upload === "screenshot"
                        ? ".png,.jpg,.jpeg,.webp"
                        : ".pdf,.docx,.png,.jpg,.jpeg,.webp"
                  }
                  onChange={(e) => {
                    setFile(e.target.files?.[0]);
                    dirty.current = true;
                  }}
                />
              </label>
            </div>
          )}
          {error && (
            <div className="inline-error" role="alert">
              {error}
            </div>
          )}
          {conflict && (
            <div className="conflict">
              <p>
                Your draft is still here. Load the latest workspace before
                saving again.
              </p>
              <Button type="button" color="blue" onClick={onRefresh}>
                <RefreshCw size={18} />
                Load latest changes
              </Button>
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button
            type="button"
            className="button outline"
            onClick={close}
            disabled={busy}
          >
            Cancel
          </button>
          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : config.submitLabel || "Save changes"}
            {!busy && <Check size={18} />}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
const f = (
  name,
  label,
  type = "text",
  options,
  optional = false,
  required = false,
  hint,
) => ({ name, label, type, options, optional, required, hint });
const roleFields = [
  f("name", "Role name", "text", null, false, true),
  f(
    "intent",
    "What this role means to you",
    "select",
    ["Actively exploring", "Long-term ambition", "Immediate income"],
    true,
  ),
  f("status", "Status", "select", ["Active", "Paused", "Archived"], true),
  f("color", "Colour", "select", COLORS, true),
  f("salary", "Salary expectations", "text", null, true),
  f("skills", "Relevant skills", "text", null, true),
  f("notes", "Notes", "textarea", null, true),
];
const projectFields = [
  f("name", "Project name", "text", null, false, true),
  f("roles", "Career roles", "roles", null, true),
  f("kind", "Starting point", "select", ["Existing project", "New idea"], true),
  f("description", "A little about it", "textarea", null, true),
  f("technologies", "Technologies", "text", null, true),
  f("github", "GitHub link", "url", null, true),
  f("live", "Live project link", "url", null, true),
  f("notes", "Notes", "textarea", null, true),
];
function opportunityFields(s, full = false, currentStatus = "Recruiter response") {
  const basic = [
    f("title", "Job title", "text", null, false, true),
    f("company", "Company", "text", null, false, true),
    f("url", "Job listing link", "url", null, !full),
    f("status", "Status", "select", STATUSES.includes(currentStatus) ? STATUSES : [currentStatus, ...STATUSES], false),
    f(
      "application_date",
      "Application date",
      "date",
      null,
      !full,
      false,
      "Optional reference only. This never changes your daily application count.",
    ),
    f(
      "role",
      "Career role",
      "select",
      [
        { value: "", label: "Uncategorised" },
        ...s.roles.map((r) => ({ value: r.id, label: r.name })),
      ],
      !full,
    ),
    f(
      "arrangement",
      "Work arrangement",
      "select",
      ["Remote", "Hybrid", "On-site", "Unspecified"],
      !full,
    ),
    f(
      "resume_version",
      "Exact résumé version",
      "select",
      [
        { value: "", label: "No résumé linked" },
        ...s.resumes.flatMap((r) =>
          r.versions.map((v, i) => ({
            value: v.id,
            label: `${r.name} · v${i + 1} · ${v.name}`,
          })),
        ),
      ],
      !full,
    ),
  ];
  return [
    ...basic,
    f("location", "Location", "text", null, true),
    f(
      "eligibility",
      "Geographic eligibility / restrictions",
      "text",
      null,
      true,
    ),
    f("salary", "Salary range", "text", null, true),
    f("currency", "Currency", "text", null, true),
    f(
      "employment",
      "Employment type",
      "select",
      [
        "Unspecified",
        "Full-time",
        "Part-time",
        "Contract",
        "Freelance",
        "Other",
      ],
      true,
    ),
    f("source", "Source / platform", "text", null, true),
    f("deadline", "Listing deadline", "date", null, true),
    f("followup_date", "Follow-up reminder", "date", null, true),
    f("response_date", "First employer response", "date", null, true),
    f("invitation_date", "First interview invitation", "date", null, true),
    f("offer_date", "First offer received", "date", null, true),
    f("accepted_date", "Offer accepted", "date", null, true),
    f("projects", "Relevant projects", "projects", null, true),
    f("recruiter", "Recruiter name", "text", null, true),
    f("contact", "Recruiter contact", "text", null, true),
    f("description", "Job description", "textarea", null, true),
    f("requirements", "Requirements", "textarea", null, true),
    f("concerns", "Things to consider", "textarea", null, true),
    f("cover_letter", "Cover letter text", "textarea", null, true),
    f("notes", "Private notes", "textarea", null, true),
    f("history_note", "Note for this status change", "textarea", null, true),
  ];
}
export default function PebbleApp({ onSignOut }) {
  const istToday = useISTDay();
  const [s, setS] = useState(null),
    [fileURLs, setFileURLs] = useState({}),
    [revision, setRevision] = useState(0),
    [loading, setLoading] = useState(true),
    [loadError, setLoadError] = useState(""),
    [busy, setBusy] = useState(false),
    [sync, setSync] = useState(""),
    [offline, setOffline] = useState(false),
    [route, setRoute] = useState({ tab: "Today", sub: "", id: "" }),
    [modal, setModal] = useState(null),
    [toast, setToast] = useState(""),
    [conflict, setConflict] = useState(false),
    [dismissed, setDismissed] = useState([]),
    [query, setQuery] = useState(""),
    [roleFilter, setRoleFilter] = useState(""),
    [statusFilter, setStatusFilter] = useState(""),
    [arrangementFilter, setArrangementFilter] = useState(""),
    [period, setPeriod] = useState("month"),
    [selectedDay, setSelectedDay] = useState(""),
    [installPrompt, setInstallPrompt] = useState(null),
    [celebrating, setCelebrating] = useState(false);
  const dateLabel = (v) => formatDate(v, s?.profile.timezone || "Asia/Kolkata");
  const revisionRef = useRef(0),
    pending = useRef(null),
    saving = useRef(false),
    modalRef = useRef(null),
    toastTimer = useRef(null);
  modalRef.current = modal;
  const notify = useCallback((message) => {
    clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(""), 5000);
  }, []);
  const applyResponse = useCallback((data) => {
    // A refresh started before a save can finish afterwards on a slow connection.
    if (data.revision < revisionRef.current) return;
    setS(data.workspace);
    if (data.signedFiles) setFileURLs(data.signedFiles);
    revisionRef.current = data.revision;
    setRevision(data.revision);
    setConflict(false);
  }, []);
  const refresh = useCallback(
    async (manual = false) => {
      try {
        const r = await apiFetch("/api/workspace", { cache: "no-store" });
        const data = await r.json();
        if (!r.ok) throw Error(data.error || "Could not load your workspace.");
        if (!saving.current) {
          applyResponse(data);
          setSync("All changes saved");
          setLoadError("");
        }
        return data;
      } catch (e) {
        if (manual) notify(e.message);
        else setLoadError(e.message);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [applyResponse, notify],
  );
  useEffect(() => {
    refresh().catch(() => {});
    const focus = () => {
      if (!saving.current) refresh().catch(() => {});
    };
    const online = () => {
      setOffline(false);
      focus();
    };
    const off = () => setOffline(true);
    setOffline(!navigator.onLine);
    window.addEventListener("focus", focus);
    const visibility = () => {
      document.documentElement.dataset.hidden = String(
        document.visibilityState !== "visible",
      );
      if (document.visibilityState === "visible") focus();
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("online", online);
    window.addEventListener("offline", off);
    const timer = setInterval(() => {
      if (document.visibilityState === "visible" && !saving.current)
        refresh().catch(() => {});
    }, 60000);
    const install = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", install);
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => {
      window.removeEventListener("focus", focus);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("online", online);
      window.removeEventListener("offline", off);
      window.removeEventListener("beforeinstallprompt", install);
      clearInterval(timer);
    };
  }, [refresh]);
  useEffect(() => {
    const read = () => {
      const params = new URLSearchParams(location.hash.slice(1));
      const tab = params.get("tab");
      if (NAV.some((x) => x[0] === tab))
        setRoute({
          tab,
          sub: params.get("sub") || "",
          id: params.get("id") || "",
        });
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.motion =
      s?.profile.motion === false ? "off" : "on";
  }, [s?.profile.motion]);
  const go = (tab, sub = "", id = "") => {
    setRoute({ tab, sub, id });
    location.hash = new URLSearchParams({
      tab,
      ...(sub ? { sub } : {}),
      ...(id ? { id } : {}),
    }).toString();
  };
  const openRecord = (type, id) =>
    go(
      type === "opportunity" ? "Job Hunt" : "My Work",
      type === "opportunity"
        ? responseSection(s.opportunities.find(o => o.id === id) || {})
        : type === "resume"
          ? "Résumés"
          : "Projects",
      id,
    );
  const command = async (c, file, expectedRevision = revisionRef.current) => {
    if (saving.current)
      throw Error("One moment, your previous change is saving.");
    if (!navigator.onLine)
      throw Error(
        "You are offline. Your input is still here; reconnect and try again.",
      );
    saving.current = true;
    setBusy(true);
    setSync(file ? "Uploading…" : "Saving…");
    let saved = false;
    try {
      const signature = JSON.stringify(c) + (file ? file.name + file.size : "");
      if (pending.current?.signature !== signature)
        pending.current = { signature, command: { ...c, requestId: c.requestId || uid() } };
      const uploaded = file ? await uploadFile(file, pending.current) : null;
      const response = await apiFetch(file ? "/api/files" : "/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          revision: expectedRevision,
          command: pending.current.command,
          ...(uploaded ? { file: uploaded } : {}),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 409) setConflict(true);
        throw Object.assign(Error(result.error || "Could not save. Try again."), { status: response.status });
      }
      applyResponse(result);
      saved = true;
      pending.current = null;
      setSync("All changes saved");
      if (
        (c.type === "task.toggle" && c.data.done) ||
        (c.type === "project.status" && c.data.status === "Completed") ||
        (c.type === "project.ready" && c.data.ready)
      ) {
        setCelebrating(true);
        setTimeout(() => setCelebrating(false), 700);
      }
      return result;
    } catch (e) {
      setSync("Change not saved");
      throw e;
    } finally {
      saving.current = false;
      setBusy(false);
      // File links load separately; a slow signing service cannot hold Save open.
      if (file && saved) refresh().catch(() => {});
    }
  };
  const act = async (c, message = "Saved") => {
    try {
      await command(c);
      notify(message);
    } catch (e) {
      notify(e.message);
    }
  };
  const confirmAction = (message, c, success) => {
    if (window.confirm(message)) act(c, success);
  };
  const openForm = (config) =>
    setModal({ ...config, key: uid(), baseline: revisionRef.current });
  const addRole = (r) =>
    openForm({
      title: r ? "Edit career role" : "A new possibility",
      values: r || {
        status: "Active",
        intent: "Actively exploring",
        color: "lavender",
      },
      fields: roleFields,
      command: (values) => ({ type: "role.save", id: r?.id, data: values }),
      submitLabel: r ? "Save role" : "Add role",
    });
  const addProject = (p) =>
    openForm({
      title: p ? "Edit project" : "Make room for an idea",
      values: p || { kind: "Existing project", roles: [] },
      fields: projectFields,
      command: (values) => ({ type: "project.save", id: p?.id, data: values }),
      submitLabel: p ? "Save project" : "Add project",
    });
  const addOpportunity = (o, initialStatus = "Recruiter response") =>
    openForm({
      title: o ? "Edit opportunity" : initialStatus === "Saved" ? "Save a possibility" : "Add an employer response",
      description: "Keep the details you need. Your application counter stays separate.",
      values: o || {
        status: initialStatus,
        arrangement: s.profile.remote ? "Remote" : "Unspecified",
        role: roleFilter,
      },
      fields: opportunityFields(s, false, o?.status || initialStatus),
      command: (values) => ({
        type: "opportunity.save",
        id: o?.id,
        data: values,
      }),
      submitLabel: o ? "Save changes" : initialStatus === "Saved" ? "Save job" : "Add response",
    });
  const uploadResume = (r) =>
    openForm({
      title: r ? "A fresh résumé version" : "Add your résumé",
      description: r
        ? "Your older files and application links stay exactly as they are."
        : "Give it a name that makes sense to you. You can add versions later.",
      values: { name: r?.name || "", roles: r?.roles || [] },
      fields: r
        ? [f("notes", "Version notes", "textarea")]
        : [
            f("name", "Résumé name", "text", null, false, true),
            f("roles", "Career roles", "roles", null, true),
            f("notes", "Version notes", "textarea", null, true),
          ],
      upload: "resume",
      command: (values) => ({
        type: "version.add",
        familyId: r?.id,
        data: values,
      }),
      submitLabel: "Upload résumé",
    });
  const taskForm = (parent, type, t) =>
    openForm({
      title: t ? "Edit task" : "One little next step",
      values: t || { effort: "Unspecified" },
      fields: [
        f("title", "Task", "text", null, false, true),
        f("effort", "Effort", "select", EFFORTS),
      ],
      command: (values) => ({
        type: "task.save",
        id: t?.id,
        parentType: type,
        parentId: parent.id,
        data: values,
      }),
      submitLabel: t ? "Save task" : "Add task",
    });
  const changeStatus = (o, status) => {
    const today = istToday;
    const data = { ...o, status };
    if (status === "Applied") data.application_date ||= today;
    if (
      [...STATUSES.filter(x => x !== "Withdrawn"), "Interviewing", "Offer accepted"].includes(
        status,
      )
    ) {
      data.response_date ||= today;
      if (["Interviewing", "Interview scheduled", "Interview completed"].includes(status)) data.invitation_date ||= today;
      if (["Offer received", "Offer accepted"].includes(status))
        data.offer_date ||= today;
      if (status === "Offer accepted") data.accepted_date ||= today;
    }
    openForm({
      title: "Update response",
      description:
        "Record the dates you know. You can change these later, including correcting an outcome.",
      values: data,
      fields: [
        f("status", "Status", "select", STATUSES.includes(o.status) ? STATUSES : [o.status, ...STATUSES]),
        f(
          "application_date",
          "Submission date",
          "date",
          null,
          false,
          false,
          "Later stages may stay blank until you confirm the submission date.",
        ),
        f("response_date", "First employer response", "date"),
        f("invitation_date", "First interview invitation", "date"),
        f("offer_date", "First offer received", "date"),
        f("accepted_date", "Offer accepted", "date"),
        f("history_note", "A note for the timeline", "textarea"),
      ],
      command: (values) => ({
        type: "opportunity.save",
        id: o.id,
        data: { ...o, ...values },
      }),
      submitLabel: "Save update",
    });
  };
  const interactionForm = (o, kind, item) =>
    openForm({
      title:
        (item ? "Edit " : "Add ") +
        (kind === "interview" ? "interview" : "follow-up"),
      values: item || {},
      fields: [
        f("title", "Title", "text", null, false, true),
        f("scheduled", "Scheduled date", "date"),
        f(
          "occurred",
          kind === "interview"
            ? "Actually attended on"
            : "Actually followed up on",
          "date",
          null,
          false,
          false,
          "Leave blank until it happened. A scheduled date does not count as completed activity.",
        ),
        f("notes", "Notes", "textarea"),
      ],
      command: (values) => ({
        type: "interaction.save",
        parentId: o.id,
        id: item?.id,
        kind,
        data: values,
      }),
      submitLabel: "Save " + kind,
    });
  const settings = () =>
    openForm({
      title: "Make yourself at home",
      values: s.profile,
      fields: [
        f("name", "Your name", "text", null, false, true),
        f("timezone", "Timezone", "select", [
          "Asia/Kolkata",
          "Asia/Dubai",
          "Europe/London",
          "America/New_York",
          "America/Los_Angeles",
          "UTC",
        ]),
        f("remote", "Prefer remote opportunities", "checkbox"),
        f("motion", "Gentle character animations", "checkbox"),
      ],
      command: (values) => ({ type: "profile.save", data: values }),
      submitLabel: "Save preferences",
    });
  const attachmentForm = (r, type) =>
    openForm({
      title:
        type === "project" ? "Add a project screenshot" : "Add an attachment",
      values: {},
      fields: [],
      upload: type === "project" ? "screenshot" : "attachment",
      command: () => ({
        type: "attachment.add",
        parentType: type,
        parentId: r.id,
      }),
      submitLabel: "Upload file",
    });
  const rolesBadges = (ids) => (
    <div className="badges">
      {(ids || []).map((id) => {
        const r = s.roles.find((x) => x.id === id);
        return r ? (
          <Badge key={id} color={r.color}>
            {r.name}
          </Badge>
        ) : null;
      })}
    </div>
  );
  const taskList = (parent, type) => (
    <div className="task-list">
      {parent.tasks.length ? (
        parent.tasks.map((t, i) => (
          <div
            key={t.id}
            className={`task-row ${t.completed_at ? "done" : ""}`}
          >
            <label className="task-check">
              <input
                type="checkbox"
                checked={!!t.completed_at}
                disabled={busy}
                onChange={(e) =>
                  act(
                    {
                      type: "task.toggle",
                      parentType: type,
                      parentId: parent.id,
                      id: t.id,
                      data: { done: e.target.checked },
                    },
                    e.target.checked
                      ? "A little step, recorded."
                      : "Task reopened",
                  )
                }
              />
              <span className="checkbox-visual">
                {t.completed_at && <Check size={17} />}
              </span>
              <span className="task-title">
                {t.title}
                <small>
                  {t.effort === "Unspecified"
                    ? "Effort unspecified"
                    : t.effort + " effort"}
                </small>
              </span>
            </label>
            <div className="task-actions">
              <IconButton
                icon={ArrowUp}
                label={"Move up: " + t.title}
                disabled={i === 0 || busy}
                onClick={() =>
                  act({
                    type: "task.move",
                    parentType: type,
                    parentId: parent.id,
                    id: t.id,
                    data: { direction: "up" },
                  })
                }
              />
              <IconButton
                icon={ArrowDown}
                label={"Move down: " + t.title}
                disabled={i === parent.tasks.length - 1 || busy}
                onClick={() =>
                  act({
                    type: "task.move",
                    parentType: type,
                    parentId: parent.id,
                    id: t.id,
                    data: { direction: "down" },
                  })
                }
              />
              <IconButton
                icon={Pencil}
                label={"Edit task: " + t.title}
                onClick={() => taskForm(parent, type, t)}
              />
              <IconButton
                icon={Trash2}
                label={"Delete task: " + t.title}
                onClick={() =>
                  confirmAction(
                    "Delete this task? Its completion will also leave your activity calendar.",
                    {
                      type: "task.delete",
                      parentType: type,
                      parentId: parent.id,
                      id: t.id,
                    },
                    "Task deleted",
                  )
                }
              />
            </div>
          </div>
        ))
      ) : (
        <p className="muted">No checklist yet. Add only the steps you need.</p>
      )}
      <button className="add-inline" onClick={() => taskForm(parent, type)}>
        <Plus size={20} />
        Add a task
      </button>
    </div>
  );
  const fileLinks = (v, index) => (
    <div key={v.id} className="file-row">
      <div className="record-icon blue">
        <FileText size={24} />
      </div>
      <div className="grow">
        <strong>
          {index !== undefined ? "v" + (index + 1) + " · " : ""}
          {v.name}
        </strong>
        <small>
          {dateLabel(v.uploaded_at)} · {(v.size / 1024).toFixed(0)} KB
        </small>
        {v.notes && <p className="small-text">{v.notes}</p>}
      </div>
      {v.mime === "application/pdf" && fileURLs[v.id]?.view && (
        <a
          className="icon-button"
          href={fileURLs[v.id]?.view}
          target="_blank"
          rel="noreferrer"
          aria-label={"Preview " + v.name}
        >
          <ExternalLink size={20} />
        </a>
      )}
      {fileURLs[v.id]?.download ? (
        <a
          className="icon-button"
          href={fileURLs[v.id].download}
          aria-label={"Download " + v.name}
        >
          <Download size={20} />
        </a>
      ) : (
        <button
          className="text-button small-text"
          onClick={() => refresh(true).catch(() => {})}
        >
          Refresh file link
        </button>
      )}
    </div>
  );
  const attachments = (r, type) => {
    const files =
      type === "project" ? r.screenshots || [] : r.attachments || [];
    return (
      <section className="detail-section">
        <div className="section-heading">
          <h3>{type === "project" ? "Screenshots" : "Attachments"}</h3>
          <button
            className="text-button"
            onClick={() => attachmentForm(r, type)}
          >
            <Plus size={17} />
            Add
          </button>
        </div>
        {files.length ? (
          files.map((v) => (
            <div key={v.id} className="attachment-wrap">
              {v.mime.startsWith("image/") && fileURLs[v.id]?.view && (
                <a href={fileURLs[v.id]?.view} target="_blank" rel="noreferrer">
                  <img
                    className="screenshot"
                    src={fileURLs[v.id]?.view}
                    alt={v.name}
                    loading="lazy"
                  />
                </a>
              )}
              {fileLinks(v)}
              <button
                className="text-button danger"
                onClick={() =>
                  confirmAction(
                    "Remove this attachment?",
                    {
                      type: "attachment.delete",
                      parentType: type,
                      parentId: r.id,
                      id: v.id,
                    },
                    "Attachment removed",
                  )
                }
              >
                Remove
              </button>
            </div>
          ))
        ) : (
          <p className="muted">
            {type === "project"
              ? "A picture of your work can go here."
              : "Files stay private in your workspace."}
          </p>
        )}
      </section>
    );
  };
  const detailProject = (p) => (
    <>
      <div className="detail-top">
        <div className="record-icon lavender">
          <Code2 size={28} />
        </div>
        <IconButton
          icon={Pencil}
          label="Edit project"
          onClick={() => addProject(p)}
        />
      </div>
      <h2>{p.name}</h2>
      {rolesBadges(p.roles)}
      <div className="detail-status">
        <Badge color={p.status === "Completed" ? "mint" : "lavender"}>
          {p.portfolio_ready ? "Portfolio ready" : p.status}
        </Badge>
        <div className="select-wrap compact">
          <select
            aria-label="Project status"
            value={p.status}
            disabled={busy}
            onChange={(e) => {
              const st = e.target.value;
              if (
                st === "Completed" &&
                p.tasks.some((t) => !t.completed_at) &&
                !window.confirm(
                  "Some checklist tasks are still open. Mark this project complete anyway?",
                )
              )
                return;
              act(
                { type: "project.status", id: p.id, data: { status: st } },
                st === "Completed"
                  ? "Project complete. Look at you go!"
                  : "Project updated",
              );
            }}
          >
            {PROJECT_STATUSES.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <ChevronDown size={16} />
        </div>
      </div>
      {p.description && <p className="description">{p.description}</p>}
      <div className="project-links">
        {p.github && (
          <a
            className="text-button"
            href={p.github}
            target="_blank"
            rel="noreferrer"
          >
            <Code2 size={17} />
            GitHub
            <ExternalLink size={14} />
          </a>
        )}
        {p.live && (
          <a
            className="text-button"
            href={p.live}
            target="_blank"
            rel="noreferrer"
          >
            <Globe size={17} />
            Live project
            <ExternalLink size={14} />
          </a>
        )}
      </div>
      <section className="detail-section">
        <div className="section-heading">
          <h3>Your little steps</h3>
          <span className="muted">
            {p.tasks.filter((t) => t.completed_at).length}/{p.tasks.length}
          </span>
        </div>
        {p.tasks.length > 0 && (
          <div className="progress-track">
            <span
              style={{
                width: `${(p.tasks.filter((t) => t.completed_at).length / p.tasks.length) * 100}%`,
              }}
            />
          </div>
        )}
        {taskList(p, "project")}
      </section>
      <div className="detail-main-actions">
        {p.status !== "Completed" && (
          <Button
            color="mint"
            onClick={() => {
              if (
                p.tasks.some((t) => !t.completed_at) &&
                !window.confirm(
                  "Some tasks are still open. Mark the project complete?",
                )
              )
                return;
              act(
                {
                  type: "project.status",
                  id: p.id,
                  data: { status: "Completed" },
                },
                "Project complete. A lovely milestone.",
              );
            }}
          >
            <CheckCircle2 size={19} />
            Mark complete
          </Button>
        )}
        {p.status === "Completed" && (
          <Button
            color={p.portfolio_ready ? "lavender" : "yellow"}
            onClick={() =>
              act(
                {
                  type: "project.ready",
                  id: p.id,
                  data: { ready: !p.portfolio_ready },
                },
                p.portfolio_ready
                  ? "Removed from current portfolio"
                  : "Portfolio ready. Yours to be proud of.",
              )
            }
          >
            <Sparkles size={19} />
            {p.portfolio_ready
              ? "Remove from portfolio"
              : "Make portfolio ready"}
          </Button>
        )}
        {p.status === "Completed" && (
          <button
            className="text-button"
            onClick={() =>
              act(
                {
                  type: "project.status",
                  id: p.id,
                  data: { status: "In progress" },
                },
                "Project reopened; achievements kept",
              )
            }
          >
            <Undo2 size={17} />
            Reopen project
          </button>
        )}
      </div>
      {p.technologies && (
        <section className="detail-section">
          <h3>Made with</h3>
          <p>{p.technologies}</p>
        </section>
      )}
      {p.notes && (
        <section className="detail-section">
          <h3>Notes to yourself</h3>
          <p className="prewrap">{p.notes}</p>
        </section>
      )}
      {attachments(p, "project")}
      <details className="maintenance">
        <summary>Corrections & project settings</summary>
        <p className="muted">
          Reopening keeps valid achievements. Use a correction only when the
          original achievement was a mistake.
        </p>
        {p.first_completed_at && (
          <p className="small-text">
            First completion: {dateLabel(p.first_completed_at)}
          </p>
        )}
        {p.first_portfolio_ready_at && (
          <p className="small-text">
            First portfolio piece: {dateLabel(p.first_portfolio_ready_at)}
          </p>
        )}
        {p.first_completed_at && (
          <button
            className="text-button"
            onClick={() =>
              confirmAction(
                "Clear the mistaken completion and its portfolio achievement? The project returns to In progress.",
                {
                  type: "project.correct",
                  id: p.id,
                  data: { kind: "completion" },
                },
                "Achievement corrected",
              )
            }
          >
            Correct mistaken completion
          </button>
        )}
        {p.first_portfolio_ready_at && (
          <button
            className="text-button"
            onClick={() =>
              confirmAction(
                "Clear the mistaken portfolio achievement?",
                {
                  type: "project.correct",
                  id: p.id,
                  data: { kind: "portfolio" },
                },
                "Portfolio achievement corrected",
              )
            }
          >
            Correct mistaken portfolio achievement
          </button>
        )}
        <button
          className="text-button danger"
          onClick={() =>
            confirmAction(
              "Permanently delete this project, tasks, screenshots and its activity?",
              { type: "project.delete", id: p.id },
              "Project deleted",
            )
          }
        >
          Delete project
        </button>
      </details>
    </>
  );
  const detailResume = (r) => (
    <>
      <div className="detail-top">
        <div className="record-icon blue">
          <FileText size={28} />
        </div>
        <IconButton
          icon={Pencil}
          label="Edit résumé"
          onClick={() =>
            openForm({
              title: "Edit résumé",
              values: r,
              fields: [
                f("name", "Résumé name", "text", null, false, true),
                f("status", "Status", "select", [
                  "Draft",
                  "Ready to use",
                  "Archived",
                ]),
                f("roles", "Career roles", "roles"),
                f("notes", "Notes", "textarea"),
              ],
              command: (values) => ({
                type: "resume.save",
                id: r.id,
                data: values,
              }),
            })
          }
        />
      </div>
      <h2>{r.name}</h2>
      {rolesBadges(r.roles)}
      <Badge color={r.status === "Ready to use" ? "mint" : "blue"}>
        {r.status}
      </Badge>
      <p className="muted">
        Used in{" "}
        {
          s.opportunities.filter(
            (o) =>
              o.application_date &&
              r.versions.some((v) => v.id === o.resume_version),
          ).length
        }{" "}
        submitted applications.
      </p>
      <div className="section-heading">
        <h3>Every version, kept safe</h3>
      </div>
      <div className="file-list">
        {[...r.versions]
          .reverse()
          .map((v, i) => fileLinks(v, r.versions.length - 1 - i))}
      </div>
      <Button color="blue" onClick={() => uploadResume(r)}>
        <Upload size={19} />
        Upload new version
      </Button>
      <section className="detail-section">
        <h3>Little improvements</h3>
        {taskList(r, "resume")}
      </section>
      {r.notes && (
        <section className="detail-section">
          <h3>Notes</h3>
          <p className="prewrap">{r.notes}</p>
        </section>
      )}
      <details className="maintenance">
        <summary>Résumé settings</summary>
        <p className="muted">
          Referenced documents cannot be deleted. Archive a résumé to keep its
          files and application history.
        </p>
        <button
          className="text-button danger"
          onClick={() =>
            confirmAction(
              "Delete this résumé and all its versions? Linked applications prevent deletion.",
              { type: "resume.delete", id: r.id },
              "Résumé deleted",
            )
          }
        >
          Delete résumé
        </button>
      </details>
    </>
  );
  const detailOpportunity = (o) => {
    const linked = s.resumes
      .flatMap((r) =>
        r.versions.map((v, i) => ({ ...v, family: r.name, number: i + 1 })),
      )
      .find((v) => v.id === o.resume_version);
    return (
      <>
        <div className="detail-top">
          <div className="record-icon mint">
            <BriefcaseBusiness size={28} />
          </div>
          <IconButton
            icon={Pencil}
            label="Edit opportunity"
            onClick={() => addOpportunity(o)}
          />
        </div>
        <span className="eyebrow muted">{o.company}</span>
        <h2>{o.title}</h2>
        <div className="badges">
          <Badge
            color={
              ["Offer received", "Offer accepted"].includes(o.status)
                ? "mint"
                : ["Rejected", "Withdrawn", "No response"].includes(o.status)
                  ? "peach"
                  : "lavender"
            }
          >
            {o.status}
          </Badge>
          <Badge color="blue">{o.arrangement}</Badge>
        </div>
        {o.role && rolesBadges([o.role])}
        <p className="muted">
          {[o.location, o.salary, o.currency].filter(Boolean).join(" · ")}
        </p>
        {o.url && (
          <a
            className="text-button"
            href={o.url}
            target="_blank"
            rel="noreferrer"
          >
            Open job listing
            <ExternalLink size={16} />
          </a>
        )}
        <div className="detail-main-actions">
          <Button onClick={() => changeStatus(o, o.status)}>
            <Pencil size={18} />
            Update status
          </Button>
          {o.status === "Saved" && (
            <Button color="mint" onClick={() => changeStatus(o, "Recruiter response")}>
              <Check size={18} />
              Track employer response
            </Button>
          )}
        </div>
        <dl className="facts">
          <div>
            <dt>Applied</dt>
            <dd>{dateLabel(o.application_date)}</dd>
          </div>
          <div>
            <dt>Career role</dt>
            <dd>
              {s.roles.find((r) => r.id === o.role)?.name || "Uncategorised"}
            </dd>
          </div>
          {o.eligibility && (
            <div>
              <dt>Eligibility</dt>
              <dd>{o.eligibility}</dd>
            </div>
          )}
          {o.deadline && (
            <div>
              <dt>Listing deadline</dt>
              <dd>{dateLabel(o.deadline)}</dd>
            </div>
          )}
          {o.followup_date && (
            <div>
              <dt>Follow-up reminder</dt>
              <dd>{dateLabel(o.followup_date)}</dd>
            </div>
          )}
          {["response_date", "invitation_date", "offer_date", "accepted_date"]
            .filter((k) => o[k])
            .map((k) => (
              <div key={k}>
                <dt>
                  {
                    {
                      response_date: "Employer response",
                      invitation_date: "Interview invitation",
                      offer_date: "Offer received",
                      accepted_date: "Offer accepted",
                    }[k]
                  }
                </dt>
                <dd>{dateLabel(o[k])}</dd>
              </div>
            ))}
        </dl>
        <section className="detail-section">
          <div className="section-heading">
            <h3>Résumé sent</h3>
            <button className="text-button" onClick={() => uploadResume()}>
              Upload
            </button>
          </div>
          {linked ? (
            <div className="linked-resume">
              <FileText size={22} />
              <div>
                <strong>
                  {linked.family} · v{linked.number}
                </strong>
                <small>{linked.name}</small>
              </div>
              {fileURLs[linked.id]?.download ? (
                <a
                  className="icon-button"
                  href={fileURLs[linked.id].download}
                  aria-label="Download exact résumé version"
                >
                  <Download size={20} />
                </a>
              ) : (
                <button
                  className="text-button small-text"
                  onClick={() => refresh(true).catch(() => {})}
                >
                  Refresh file link
                </button>
              )}
            </div>
          ) : (
            <p className="muted">
              No version linked yet. Edit this opportunity to choose the exact
              file.
            </p>
          )}
        </section>
        <section className="detail-section">
          <h3>Application timeline</h3>
          <ol className="timeline">
            {[...o.history].reverse().map((h) => (
              <li key={h.id}>
                <span className="timeline-dot" />
                <div>
                  <strong>{h.to}</strong>
                  <small>
                    {dateLabel(h.at)}
                    {h.from ? " · from " + h.from : ""}
                  </small>
                  {h.note && <p>{h.note}</p>}
                </div>
                {h.id === o.history.at(-1)?.id && (
                  <button
                    className="text-button small-text"
                    onClick={() =>
                      confirmAction(
                        "Remove this mistaken timeline entry? The previous status and outcome facts will be restored together.",
                        { type: "history.correct", parentId: o.id, id: h.id },
                        "Status and outcome dates corrected",
                      )
                    }
                  >
                    Correct
                  </button>
                )}
              </li>
            ))}
          </ol>
        </section>
        {["interview", "followup"].map((kind) => (
          <section key={kind} className="detail-section">
            <div className="section-heading">
              <h3>{kind === "interview" ? "Interviews" : "Follow-ups"}</h3>
              <button
                className="text-button"
                onClick={() => interactionForm(o, kind)}
              >
                <Plus size={17} />
                Add
              </button>
            </div>
            {o[kind === "interview" ? "interviews" : "followups"].length ? (
              o[kind === "interview" ? "interviews" : "followups"].map((i) => (
                <div className="interaction" key={i.id}>
                  <div className="grow">
                    <strong>{i.title}</strong>
                    <small>
                      {i.occurred
                        ? (kind === "interview" ? "Attended " : "Performed ") +
                          dateLabel(i.occurred)
                        : i.scheduled
                          ? "Scheduled " + dateLabel(i.scheduled)
                          : "No date set"}
                    </small>
                    {i.notes && <p className="prewrap">{i.notes}</p>}
                  </div>
                  <IconButton
                    icon={Pencil}
                    label={"Edit " + i.title}
                    onClick={() => interactionForm(o, kind, i)}
                  />
                  <IconButton
                    icon={Trash2}
                    label={"Delete " + i.title}
                    onClick={() =>
                      confirmAction(
                        "Delete this " + kind + " record?",
                        {
                          type: "interaction.delete",
                          parentId: o.id,
                          id: i.id,
                          kind,
                        },
                        "Record deleted",
                      )
                    }
                  />
                </div>
              ))
            ) : (
              <p className="muted">
                {kind === "interview"
                  ? "Keep invitations and attended interviews distinct."
                  : "Plan a reminder, then record when it actually happens."}
              </p>
            )}
          </section>
        ))}
        {o.projects?.length > 0 && (
          <section className="detail-section">
            <h3>Related work</h3>
            {o.projects.map((id) => {
              const p = s.projects.find((x) => x.id === id);
              return (
                p && (
                  <button
                    key={id}
                    className="link-row"
                    onClick={() => openRecord("project", id)}
                  >
                    {p.name}
                    <ChevronRight size={18} />
                  </button>
                )
              );
            })}
          </section>
        )}
        {["notes", "description", "requirements", "concerns", "cover_letter"]
          .filter((k) => o[k])
          .map((k) => (
            <section className="detail-section" key={k}>
              <h3>
                {
                  {
                    notes: "Private notes",
                    description: "Job description",
                    requirements: "Requirements",
                    concerns: "Things to consider",
                    cover_letter: "Cover letter",
                  }[k]
                }
              </h3>
              <p className="prewrap">{o[k]}</p>
            </section>
          ))}
        {(o.recruiter || o.contact) && (
          <section className="detail-section">
            <h3>Recruiter</h3>
            <p>{o.recruiter}</p>
            <p>{o.contact}</p>
          </section>
        )}
        {attachments(o, "opportunity")}
        <details className="maintenance">
          <summary>Opportunity settings</summary>
          <button
            className="text-button danger"
            onClick={() =>
              confirmAction(
                "Permanently delete this opportunity and its timeline, files and activity?",
                { type: "opportunity.delete", id: o.id },
                "Opportunity deleted",
              )
            }
          >
            Delete opportunity
          </button>
        </details>
      </>
    );
  };
  if (loading)
    return (
      <div className="loading-screen">
        <Mascot size={130} />
        <h1>
          pebble<span>.</span>
        </h1>
        <p>Opening your little workspace…</p>
        <div className="loading-line" />
      </div>
    );
  if (!s)
    return (
      <div className="loading-screen">
        <Mascot size={130} />
        <h1>Couldn’t open your workspace.</h1>
        <p role="alert">{loadError || "Your workspace could not be loaded."}</p>
        <Button
          onClick={() => {
            setLoading(true);
            refresh(true).catch(() => {});
          }}
        >
          <RefreshCw size={18} />
          Try again
        </Button>
        <button className="text-button" onClick={onSignOut}>
          Sign out and try again
        </button>
      </div>
    );
  const today = istToday,
    energy = s.profile.energyDay === today ? s.profile.energy : null;
  const counts = applicationCounts(s);
  const totals = applicationSummary(s, today);
  const allStats = analytics(s, "all", "", today);
  const acts = activity(s),
    next = suggestions(s, energy, dismissed),
    stats = analytics(s, period, roleFilter, today);
  const important = s.opportunities
    .flatMap((o) => [
      ...o.interviews
        .filter((i) => i.scheduled && !i.occurred && i.scheduled >= today)
        .map((i) => ({
          id: i.id,
          title: i.title,
          date: i.scheduled,
          subtitle: o.company,
          record: o.id,
        })),
      ...o.followups
        .filter((i) => i.scheduled && !i.occurred && i.scheduled >= today)
        .map((i) => ({
          id: i.id,
          title: i.title,
          date: i.scheduled,
          subtitle: o.company,
          record: o.id,
        })),
      ...(o.deadline && o.deadline >= today
        ? [
            {
              id: o.id + "-deadline",
              title: "Listing deadline",
              date: o.deadline,
              subtitle: o.company,
              record: o.id,
            },
          ]
        : []),
      ...(o.followup_date && o.followup_date >= today
        ? [
            {
              id: o.id + "-followup",
              title: "Follow-up reminder",
              date: o.followup_date,
              subtitle: o.company,
              record: o.id,
            },
          ]
        : []),
    ])
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);
  const thisWeekStart = periodStart("week", today),
    weekly = acts.filter((a) => a.date >= thisWeekStart && a.date <= today);
  const snapshot = [
    {
      label: "Active projects",
      value: s.projects.filter((p) =>
        ["Idea", "In progress"].includes(p.status),
      ).length,
      color: "lavender",
      icon: Folder,
      go: () => go("My Work", "Projects"),
    },
    {
      label: "Applications sent",
      value: totals.lifetime,
      color: "mint",
      icon: BriefcaseBusiness,
      go: () => go("Job Hunt", "Responses"),
    },
    {
      label: "Portfolio pieces",
      value: s.projects.filter((p) => p.portfolio_ready).length,
      color: "blue",
      icon: Sparkles,
      go: () => go("My Work", "Portfolio"),
    },
    {
      label: "Career possibilities",
      value: s.roles.filter((r) => r.status === "Active").length,
      color: "pink",
      icon: Layers,
      go: () => go("Job Hunt", "Roles"),
    },
  ].filter((x) => x.value);
  const roleSelect = (
    <div className="select-wrap">
      <select
        aria-label="Filter by career role"
        value={roleFilter}
        onChange={(e) => setRoleFilter(e.target.value)}
      >
        <option value="">All career roles</option>
        {s.roles.map((r) => (
          <option key={r.id} value={r.id}>
            {r.name}
          </option>
        ))}
      </select>
      <ChevronDown size={16} />
    </div>
  );
  const renderToday = () => (
    <>
      <header className="welcome">
        <div>
          <div className="eyebrow">YOUR PACE. YOUR POSSIBILITIES.</div>
          <h1>
            Hello, {s.profile.name.split(" ")[0]}
            <span className="hello-dot">!</span>
          </h1>
          <p>Count the effort. Track the opportunities.</p>
        </div>
        <div className="welcome-mascot">
          <span className="mascot-spark s1">✦</span>
          <Mascot rest={energy === "Rest"} />
          <span className="mascot-spark s2">✧</span>
        </div>
      </header>
      <ApplicationCounter workspace={s} today={today} busy={busy} onSave={command} />
      <section className="stats-grid response-overview" aria-label="Opportunity overview">
        {[["Employer responses", allStats.responses], ["Active opportunities", allStats.active],
          ["Interviews", allStats.interviews], ["Offers", allStats.offers],
          ["Response rate", allStats.responseRate === null ? "—" : allStats.responseRate + "%"]].map(([label, value]) =>
          <button key={label} className="card surface stat-card" onClick={() => go("Job Hunt", "Responses")}><strong>{value}</strong><span>{label}</span></button>)}
      </section>
      <p className="muted small-text">Lifetime responses ÷ counted applications. Adding a response never adds to your count.</p>
      <div className="today-grid">
        <div className="today-main">
          <section className="card yellow energy-card">
            <div className="section-heading">
              <h2>How’s your energy today?</h2>
              <span className="optional-label">Always optional</span>
            </div>
            <div className="energy-options">
              {[
                ["Rest", Leaf, "lavender"],
                ["Low", BatteryMedium, "blue"],
                ["Medium", Zap, "peach"],
                ["High", Sun, "mint"],
              ].map(([label, C, color]) => (
                <button
                  key={label}
                  className={`${color} ${energy === label ? "selected" : ""}`}
                  aria-pressed={energy === label}
                  disabled={busy}
                  onClick={() =>
                    act(
                      {
                        type: "profile.save",
                        data: { energy: energy === label ? null : label },
                      },
                      energy === label
                        ? "Energy selection cleared"
                        : label === "Rest"
                          ? "Rest it is. Everything can wait."
                          : label + " energy selected",
                    )
                  }
                >
                  <C size={24} strokeWidth={2} />
                  <span>{label}</span>
                  {energy === label && (
                    <Check className="energy-tick" size={13} />
                  )}
                </button>
              ))}
            </div>
          </section>
          {energy === "Rest" ? (
            <section className="card lavender rest-card">
              <Leaf size={26} />
              <h2>Nothing to catch up on.</h2>
              <p>Everything will be here when you’re ready.</p>
              <Mascot size={92} rest />
            </section>
          ) : (
            <section className="next-section">
              <div className="section-heading">
                <h2>A little next step</h2>
                <span className="muted small-text">
                  Only if you feel like it
                </span>
              </div>
              {next.length ? (
                next.map((n, i) => (
                  <article
                    key={n.id}
                    className={`card suggestion ${i === 0 ? "pink" : "surface"}`}
                  >
                    <div className="suggestion-head">
                      <span className="eyebrow">
                        {i === 0
                          ? "SOMETHING TO PICK UP"
                          : "ANOTHER POSSIBILITY"}
                      </span>
                      <IconButton
                        icon={X}
                        label={"Dismiss suggestion: " + n.title}
                        onClick={() => setDismissed([...dismissed, n.id])}
                      />
                    </div>
                    <button
                      className="suggestion-link"
                      onClick={() => openRecord(n.type, n.record)}
                    >
                      <h3>{n.title}</h3>
                      <p>{n.subtitle}</p>
                      <div className="suggestion-bottom">
                        <span>
                          <Clock size={16} />
                          {n.effort === "Unspecified"
                            ? "Your own pace"
                            : {
                                Small: "Small effort · about 5–15 min",
                                Medium: "Medium effort · about 15–30 min",
                                Large: "Larger effort · take your time",
                              }[n.effort]}
                        </span>
                        <span className="round-action">
                          <ChevronRight size={22} />
                        </span>
                      </div>
                    </button>
                  </article>
                ))
              ) : (
                <article className="card pink first-step">
                  <span className="eyebrow">
                    <Sparkles size={16} /> A BEGINNING, NOT A DEADLINE
                  </span>
                  <h2>
                    {dismissed.length
                      ? "You can pick your own next step."
                      : s.projects.length
                        ? "Make a little room for your work."
                        : "Every possibility starts somewhere."}
                  </h2>
                  <p>
                    {dismissed.length
                      ? "Your projects and opportunities are waiting in their own little corners."
                      : s.projects.length
                        ? "Pick a project and add a next step when you’re ready. There’s no need to start over."
                        : "Add something you’re working on, or a role you’re curious about. We’ll take it from there."}
                  </p>
                  <div className="first-actions">
                    <Button
                      onClick={() =>
                        s.projects.length
                          ? go("My Work", "Projects")
                          : addProject()
                      }
                    >
                      <Plus size={19} />
                      {s.projects.length ? "Visit My Work" : "Add a project"}
                    </Button>
                    <button
                      className="text-button"
                      onClick={() => go("Job Hunt", "Explore")}
                    >
                      Explore opportunities
                      <ExternalLink size={16} />
                    </button>
                  </div>
                </article>
              )}
            </section>
          )}
          <div className="quiet-line">
            <Heart size={17} />
            <p>Little steps. Bigger possibilities.</p>
            <span className="tiny-star">✧</span>
          </div>
        </div>
        <aside className="today-support">
          <section className="snapshot-section">
            <div className="section-heading">
              <h2>Your little overview</h2>
              <Flower2 size={22} />
            </div>
            {snapshot.length ? (
              <div className="snapshot-grid">
                {snapshot.map((x) => (
                  <button
                    key={x.label}
                    className={`card metric-tile ${x.color}`}
                    onClick={x.go}
                  >
                    <x.icon size={25} />
                    <strong>{x.value}</strong>
                    <span>{x.label}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="overview-empty">
                <div className="overview-doodle">
                  <Folder size={34} />
                  <span>✦</span>
                  <FileText size={25} />
                </div>
                <h3>A fresh little page.</h3>
                <p>
                  Your projects, applications and portfolio will find a home
                  here.
                </p>
                <button
                  className="text-button"
                  onClick={() => go("My Work", "Projects")}
                >
                  Visit My Work
                  <ChevronRight size={17} />
                </button>
              </div>
            )}
          </section>
          <section className="dates-card surface card">
            <div className="section-heading">
              <h3>
                <CalendarDays size={20} />
                On the horizon
              </h3>
            </div>
            {important.length ? (
              important.map((i) => (
                <button
                  key={i.id}
                  className="date-item"
                  onClick={() => openRecord("opportunity", i.record)}
                >
                  <span className="date-stamp">
                    {new Date(i.date + "T12:00:00").getDate()}
                    <small>
                      {new Date(i.date + "T12:00:00").toLocaleDateString(
                        "en-IN",
                        { month: "short" },
                      )}
                    </small>
                  </span>
                  <span>
                    <strong>{i.title}</strong>
                    <small>{i.subtitle}</small>
                  </span>
                  <ChevronRight size={17} />
                </button>
              ))
            ) : (
              <>
                <p>No upcoming dates.</p>
                <small>A little breathing room.</small>
              </>
            )}
          </section>
          <div className="shelf-doodle" aria-hidden="true">
            <img src="/characters/sprout.svg" alt="" />
            <div className="book book-one" />
            <div className="book book-two" />
            <div className="book book-three" />
            <span>✦</span>
          </div>
        </aside>
      </div>
    </>
  );
  const renderWork = () => {
    const sub = ["Projects", "Portfolio", "Résumés"].includes(route.sub)
        ? route.sub
        : "Projects",
      isResume = sub === "Résumés",
      collection = isResume ? s.resumes : s.projects;
    const selected = collection.find((x) => x.id === route.id);
    const list = collection.filter(
      (x) =>
        (sub !== "Portfolio" || x.portfolio_ready) &&
        (!roleFilter || x.roles.includes(roleFilter)) &&
        (!query || x.name.toLowerCase().includes(query.toLowerCase())) &&
        (isResume || !statusFilter || x.status === statusFilter),
    );
    return (
      <>
        <header className="page-heading">
          <div>
            <div className="eyebrow">IDEAS INTO SOMETHING REAL</div>
            <h1>
              My Work<span className="hello-dot">.</span>
            </h1>
            <p>A place for what you’re making, and who you’re becoming.</p>
          </div>
          <Button onClick={() => (isResume ? uploadResume() : addProject())}>
            <Icon of={isResume ? Upload : Plus} size={19} />
            {isResume ? "Upload résumé" : "Add project"}
          </Button>
        </header>
        <Tabs
          label="My Work sections"
          items={["Projects", "Portfolio", "Résumés"]}
          value={sub}
          onChange={(x) => {
            setStatusFilter("");
            setQuery("");
            go("My Work", x);
          }}
        />
        <div className="filters">
          <div className="search-input">
            <Search size={18} />
            <input
              placeholder={isResume ? "Find a résumé…" : "Find a project…"}
              aria-label="Search My Work"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {roleSelect}
          {!isResume && sub !== "Portfolio" && (
            <div className="select-wrap">
              <select
                aria-label="Filter project status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All statuses</option>
                {PROJECT_STATUSES.map((st) => (
                  <option key={st}>{st}</option>
                ))}
              </select>
              <ChevronDown size={16} />
            </div>
          )}
        </div>
        <div className={`records-layout ${selected ? "has-selection" : ""}`}>
          <section className="record-list" aria-label={sub}>
            <div className="list-caption">
              <span>
                {sub === "Portfolio"
                  ? "Your curated pieces"
                  : isResume
                    ? "Documents for your next chapter"
                    : "A little room to make things"}
              </span>
              <span>
                {list.length} {list.length === 1 ? "item" : "items"}
              </span>
            </div>
            {list.length ? (
              list.map((r, i) => (
                <button
                  key={r.id}
                  className={`card work-record ${isResume ? "blue" : COLORS[i % COLORS.length]} ${selected?.id === r.id ? "selected-record" : ""}`}
                  onClick={() => go("My Work", sub, r.id)}
                >
                  <div className="record-icon">
                    {isResume ? <FileText size={25} /> : <Code2 size={25} />}
                  </div>
                  <div className="grow">
                    <h3>{r.name}</h3>
                    {rolesBadges(r.roles)}
                    {isResume ? (
                      <p className="small-text">
                        v{r.versions.length} · {r.status}
                      </p>
                    ) : (
                      <>
                        <div className="small-text record-progress-label">
                          <span>
                            {r.portfolio_ready ? "Portfolio ready" : r.status}
                          </span>
                          <span>
                            {r.tasks.length
                              ? `${r.tasks.filter((t) => t.completed_at).length}/${r.tasks.length} steps`
                              : "No checklist yet"}
                          </span>
                        </div>
                        {r.tasks.length > 0 && (
                          <div className="progress-track">
                            <span
                              style={{
                                width:
                                  (r.tasks.filter((t) => t.completed_at)
                                    .length /
                                    r.tasks.length) *
                                    100 +
                                  "%",
                              }}
                            />
                          </div>
                        )}
                      </>
                    )}
                  </div>
                  <ChevronRight size={20} />
                </button>
              ))
            ) : (
              <Empty
                icon={
                  isResume ? FileText : sub === "Portfolio" ? Sparkles : Folder
                }
                title={
                  query || roleFilter || statusFilter
                    ? "Nothing matches just yet."
                    : isResume
                      ? "A résumé for every possibility."
                      : sub === "Portfolio"
                        ? "Your work deserves a little spotlight."
                        : "Big ideas. Little beginnings."
                }
                description={
                  query || roleFilter || statusFilter
                    ? "Try clearing a filter or searching for something else."
                    : isResume
                      ? "Upload a document. Keep every version, and know exactly what you sent."
                      : sub === "Portfolio"
                        ? "Complete a project, then mark it portfolio ready. It will appear right here."
                        : "No projects yet. Add something you want to build—or something you already started."
                }
                action={
                  query || roleFilter || statusFilter
                    ? () => {
                        setQuery("");
                        setRoleFilter("");
                        setStatusFilter("");
                      }
                    : isResume
                      ? () => uploadResume()
                      : sub === "Portfolio"
                        ? () => go("My Work", "Projects")
                        : () => addProject()
                }
                label={
                  query || roleFilter || statusFilter
                    ? "Clear filters"
                    : isResume
                      ? "Upload résumé"
                      : sub === "Portfolio"
                        ? "Visit projects"
                        : "Add a project"
                }
                color={isResume ? "blue" : "lavender"}
              />
            )}
          </section>
          <section
            className={`detail-panel ${selected ? "" : "unselected"}`}
            aria-label={selected?.name || "Record details"}
          >
            {selected ? (
              <>
                <button
                  className="text-button back-to-list"
                  onClick={() => go("My Work", sub)}
                >
                  <ChevronLeft size={18} />
                  Back to {sub.toLowerCase()}
                </button>
                {isResume ? detailResume(selected) : detailProject(selected)}
              </>
            ) : (
              <div className="selection-hint">
                <Mascot size={100} />
                <p>A little closer look.</p>
                <small>
                  Choose {isResume ? "a résumé" : "a project"} to see its
                  details.
                </small>
              </div>
            )}
          </section>
        </div>
      </>
    );
  };
  const roleDetail = (r) => (
    <>
      <div className="detail-top">
        <div className={`record-icon ${r.color}`}>
          <Layers size={28} />
        </div>
        <IconButton
          icon={Pencil}
          label="Edit role"
          onClick={() => addRole(r)}
        />
      </div>
      <h2>{r.name}</h2>
      <div className="badges">
        <Badge color={r.color}>{r.intent}</Badge>
        <Badge color="blue">{r.status}</Badge>
      </div>
      {r.notes && <p className="prewrap">{r.notes}</p>}
      {r.skills && <p className="muted">Skills: {r.skills}</p>}
      {r.salary && <p className="muted">Salary expectations: {r.salary}</p>}
      {[
        [
          "Projects",
          s.projects.filter((p) => p.roles.includes(r.id)),
          (p) => openRecord("project", p.id),
          (p) => p.name,
        ],
        [
          "Portfolio",
          s.projects.filter((p) => p.roles.includes(r.id) && p.portfolio_ready),
          (p) => go("My Work", "Portfolio", p.id),
          (p) => p.name,
        ],
        [
          "Résumés",
          s.resumes.filter((p) => p.roles.includes(r.id)),
          (p) => openRecord("resume", p.id),
          (p) => p.name,
        ],
        [
          "Opportunities",
          s.opportunities.filter((o) => o.role === r.id),
          (p) => openRecord("opportunity", p.id),
          (p) => p.title,
        ],
      ].map(([title, list, open, name]) => (
        <section className="detail-section" key={title}>
          <div className="section-heading">
            <h3>{title}</h3>
            <span className="muted">{list.length}</span>
          </div>
          {list.length ? (
            list.map((p) => (
              <button className="link-row" key={p.id} onClick={() => open(p)}>
                {name(p)}
                <ChevronRight size={17} />
              </button>
            ))
          ) : (
            <p className="muted">Nothing linked here yet.</p>
          )}
        </section>
      ))}
      <button
        className="text-button danger"
        onClick={() =>
          confirmAction(
            "Delete this role? Linked projects and opportunities will be kept without this role.",
            { type: "role.delete", id: r.id },
            "Role removed; linked work kept",
          )
        }
      >
        Delete role
      </button>
    </>
  );
  const searchForm = (r) =>
    openForm({
      title: r ? "Edit search shortcut" : "Add a search shortcut",
      values: r || {},
      fields: [
        f("name", "Platform / shortcut name", "text", null, false, true),
        f(
          "url",
          "Search URL",
          "url",
          null,
          false,
          true,
          "Use {query} where the role and remote search terms should go, or paste a fixed link.",
        ),
      ],
      command: (values) => ({ type: "search.save", id: r?.id, data: values }),
      submitLabel: "Save shortcut",
    });
  const renderExplore = () => {
    const searchRole = s.roles.find((r) => r.id === roleFilter)?.name || query;
    const q = encodeURIComponent(
      [searchRole, s.profile.remote ? "remote India" : "India"]
        .filter(Boolean)
        .join(" "),
    );
    return (
      <div className="explore">
        <div className="explore-intro card lavender">
          <div>
            <span className="eyebrow">THERE’S MORE THAN ONE WAY FORWARD</span>
            <h2>A world of possibilities.</h2>
            <p>
              Search your favourite platforms, then save anything that catches
              your eye.
            </p>
          </div>
          <Globe size={60} strokeWidth={1.5} />
        </div>
        <div className="explore-search">
          <div className="search-input">
            <Search size={19} />
            <input
              aria-label="Search terms"
              placeholder="A role, skill or possibility…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {roleSelect}
        </div>
        <div className="platform-grid">
          {[
            {
              name: "LinkedIn",
              letter: "in",
              color: "blue",
              description: "Roles, teams & new connections.",
              url: "https://www.linkedin.com/jobs/search/?keywords=" + q,
            },
            {
              name: "Wellfound",
              letter: "W",
              color: "peach",
              description: "Find your place in a startup.",
              url: "https://wellfound.com/jobs?query=" + q,
            },
            {
              name: "Indeed",
              letter: "i",
              color: "mint",
              description: "A little bit of everything.",
              url: "https://in.indeed.com/jobs?q=" + q,
            },
            {
              name: "Naukri",
              letter: "n",
              color: "lavender",
              description: "Opportunities across India.",
              url:
                "https://www.naukri.com/" +
                (searchRole || "remote")
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-") +
                "-jobs",
            },
            {
              name: "Internshala",
              letter: "is",
              color: "yellow",
              description: "Internships & early-career openings.",
              url:
                "https://internshala.com/jobs/keywords-" +
                encodeURIComponent(searchRole || "remote") +
                "/",
            },
            {
              name: "Remote OK",
              letter: "R",
              color: "pink",
              description: "Remote roles around the world.",
              url:
                "https://remoteok.com/remote-" +
                (searchRole || "developer")
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-") +
                "-jobs",
            },
          ].map((p) => (
            <a
              key={p.name}
              className={`card platform ${p.color}`}
              href={p.url}
              target="_blank"
              rel="noreferrer"
            >
              <div className="platform-heading">
                <span className="platform-letter">{p.letter}</span>
                <ExternalLink size={20} />
              </div>
              <h3>{p.name}</h3>
              <p>{p.description}</p>
              <span className="small-text">Open search</span>
            </a>
          ))}
        </div>
        {(s.searches || []).length > 0 && (
          <section className="custom-searches">
            <h3>Your own shortcuts</h3>
            {s.searches.map((r) => (
              <div className="custom-search-row" key={r.id}>
                <a
                  className="text-button"
                  href={r.url.replaceAll("{query}", q)}
                  target="_blank"
                  rel="noreferrer"
                >
                  {r.name}
                  <ExternalLink size={16} />
                </a>
                <IconButton
                  icon={Pencil}
                  label={"Edit shortcut " + r.name}
                  onClick={() => searchForm(r)}
                />
                <IconButton
                  icon={Trash2}
                  label={"Delete shortcut " + r.name}
                  onClick={() =>
                    confirmAction(
                      "Remove this search shortcut?",
                      { type: "search.delete", id: r.id },
                      "Shortcut removed",
                    )
                  }
                />
              </div>
            ))}
          </section>
        )}
        <button className="text-button" onClick={() => searchForm()}>
          <Plus size={18} />
          Add your own search shortcut
        </button>
        <p className="muted small-text explore-note">
          <ExternalLink size={16} />
          Searches open externally. Listings aren’t fetched or verified. Check
          whether remote roles are open to applicants in India.
        </p>
      </div>
    );
  };
  const renderHunt = () => {
    const sub = ["Roles", "Explore", "Saved", "Responses", "Rejected", "Earlier applications"].includes(
      route.sub,
    )
      ? route.sub
      : "Responses";
    const isRoles = sub === "Roles";
    const selected = isRoles
      ? s.roles.find((x) => x.id === route.id)
      : s.opportunities.find((x) => x.id === route.id);
    const list = isRoles
      ? s.roles.filter(
          (r) => !query || r.name.toLowerCase().includes(query.toLowerCase()),
        )
      : s.opportunities.filter(
          (o) =>
            responseSection(o) === sub &&
            (!query ||
              (o.title + " " + o.company)
                .toLowerCase()
                .includes(query.toLowerCase())) &&
            (!roleFilter || o.role === roleFilter) &&
            (!statusFilter || o.status === statusFilter) &&
            (!arrangementFilter || o.arrangement === arrangementFilter),
        );
    return (
      <>
        <header className="page-heading">
          <div>
            <div className="eyebrow">ROOM FOR YOUR NEXT CHAPTER</div>
            <h1>
              Response Tracker<span className="hello-dot">.</span>
            </h1>
            <p>Keep meaningful employer replies here. Older records are still safe.</p>
          </div>
          <Button onClick={() => addOpportunity(undefined, ["Saved", "Explore"].includes(sub) ? "Saved" : "Recruiter response")}>
            <Plus size={19} />
            {["Saved", "Explore"].includes(sub) ? "Save a job" : "Add response"}
          </Button>
        </header>
        <Tabs
          label="Job Hunt sections"
          items={["Responses", "Rejected", "Earlier applications", "Saved", "Roles", "Explore"]}
          value={sub}
          onChange={(x) => {
            setQuery("");
            setStatusFilter("");
            go("Job Hunt", x);
          }}
        />
        {sub === "Explore" ? (
          renderExplore()
        ) : (
          <>
            <div className="filters">
              <div className="search-input">
                <Search size={18} />
                <input
                  aria-label={
                    isRoles ? "Find a career role" : "Find an opportunity"
                  }
                  placeholder={
                    isRoles ? "Find a possibility…" : "Job title or company…"
                  }
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              {!isRoles && (
                <>
                  {roleSelect}
                  <div className="select-wrap">
                    <select
                      aria-label="Filter response status"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                    >
                      <option value="">All statuses</option>
                      {[...new Set([...STATUSES, ...LEGACY_STATUSES])].map((st) => (
                        <option key={st}>{st}</option>
                      ))}
                    </select>
                    <ChevronDown size={16} />
                  </div>
                  <div className="select-wrap">
                    <select
                      aria-label="Filter work arrangement"
                      value={arrangementFilter}
                      onChange={(e) => setArrangementFilter(e.target.value)}
                    >
                      <option value="">All arrangements</option>
                      {["Remote", "Hybrid", "On-site", "Unspecified"].map(
                        (st) => (
                          <option key={st}>{st}</option>
                        ),
                      )}
                    </select>
                    <ChevronDown size={16} />
                  </div>
                </>
              )}
              {isRoles && (
                <Button color="lavender" onClick={() => addRole()}>
                  <Plus size={18} />
                  Add a role
                </Button>
              )}
            </div>
            <div
              className={`records-layout ${selected ? "has-selection" : ""}`}
            >
              <section className="record-list" aria-label={sub}>
                <div className="list-caption">
                  <span>
                    {isRoles
                      ? "Possibilities, not prescribed paths"
                      : sub === "Saved"
                        ? "Worth a closer look"
                        : "One place for all the details"}
                  </span>
                  <span>
                    {list.length} {list.length === 1 ? "item" : "items"}
                  </span>
                </div>
                {list.length ? (
                  list.map((r, i) =>
                    isRoles ? (
                      <button
                        key={r.id}
                        className={`card role-record ${r.color} ${selected?.id === r.id ? "selected-record" : ""}`}
                        onClick={() => go("Job Hunt", "Roles", r.id)}
                      >
                        <div className="role-icon">
                          <Layers size={27} />
                        </div>
                        <div className="grow">
                          <h3>{r.name}</h3>
                          <p>{r.intent}</p>
                          <span className="small-text">
                            {r.status} ·{" "}
                            {
                              s.opportunities.filter((o) => o.role === r.id)
                                .length
                            }{" "}
                            opportunities
                          </span>
                        </div>
                        <ChevronRight size={20} />
                      </button>
                    ) : (
                      <button
                        key={r.id}
                        className={`card job-record ${COLORS[(i + 1) % COLORS.length]} ${selected?.id === r.id ? "selected-record" : ""}`}
                        onClick={() => go("Job Hunt", sub, r.id)}
                      >
                        <div className="company-mark">
                          {r.company.slice(0, 1).toUpperCase()}
                        </div>
                        <div className="grow">
                          <h3>{r.title}</h3>
                          <p>{r.company}</p>
                          <div className="record-footer">
                            <span>
                              <Globe size={14} />
                              {r.arrangement}
                            </span>
                            <span>
                              {r.application_date
                                ? dateLabel(r.application_date)
                                : "Saved " + dateLabel(r.created_at)}
                            </span>
                          </div>
                        </div>
                        <Badge
                          color={r.status === "Rejected" ? "peach" : "lavender"}
                        >
                          {r.status}
                        </Badge>
                      </button>
                    ),
                  )
                ) : (
                  <Empty
                    icon={
                      isRoles
                        ? Layers
                        : sub === "Saved"
                          ? BookOpen
                          : BriefcaseBusiness
                    }
                    title={
                      query || roleFilter || statusFilter || arrangementFilter
                        ? "No matches in this little corner."
                        : isRoles
                          ? "You can be more than one thing."
                          : sub === "Saved"
                            ? "Keep a possibility for later."
                            : "Your next chapter starts here."
                    }
                    description={
                      query || roleFilter || statusFilter || arrangementFilter
                        ? "Clear a filter to see more."
                        : isRoles
                          ? "Add a role you’re curious about. Technical, creative, freelance—there’s room."
                          : sub === "Saved"
                            ? "Nothing saved yet. Explore remote opportunities or save a link."
                            : sub === "Earlier applications" ? "Your earlier application records stay here, with all their details." : sub === "Rejected" ? "Rejected opportunities are kept here, away from your active list." : "When an employer replies, add the opportunity here. Count your applications on Today."
                    }
                    action={
                      query || roleFilter || statusFilter || arrangementFilter
                        ? () => {
                            setQuery("");
                            setRoleFilter("");
                            setStatusFilter("");
                            setArrangementFilter("");
                          }
                        : isRoles
                          ? () => addRole()
                          : () => addOpportunity(undefined, sub === "Saved" ? "Saved" : "Recruiter response")
                    }
                    label={
                      query || roleFilter || statusFilter || arrangementFilter
                        ? "Clear filters"
                        : isRoles
                          ? "Add a career role"
                          : sub === "Saved" ? "Save a job" : "Add response"
                    }
                    color={isRoles ? "lavender" : "mint"}
                  />
                )}
              </section>
              <section
                className={`detail-panel ${selected ? "" : "unselected"}`}
                aria-label={selected?.name || selected?.title || "Details"}
              >
                {selected ? (
                  <>
                    <button
                      className="text-button back-to-list"
                      onClick={() => go("Job Hunt", sub)}
                    >
                      <ChevronLeft size={18} />
                      Back to {sub.toLowerCase()}
                    </button>
                    {isRoles
                      ? roleDetail(selected)
                      : detailOpportunity(selected)}
                  </>
                ) : (
                  <div className="selection-hint">
                    <BriefcaseBusiness size={38} />
                    <p>A place for all the details.</p>
                    <small>
                      Choose {isRoles ? "a role" : "an opportunity"} to take a
                      closer look.
                    </small>
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </>
    );
  };
  const renderProgress = () => {
    const filteredActs = acts.filter(
      (a) =>
        (!roleFilter || a.roles.includes(roleFilter)) &&
        a.date >= periodStart(period, today) &&
        a.date <= today,
    );
    const earned = milestones(s);
    const selected = selectedDay || today;
    const daily = acts.filter(
      (a) =>
        a.date === selected && (!roleFilter || a.roles.includes(roleFilter)),
    );
    const dates = [];
    const startDate = new Date(today + "T12:00:00Z");
    startDate.setUTCDate(startDate.getUTCDate() - 181);
    while (startDate.getUTCDay() !== 1)
      startDate.setUTCDate(startDate.getUTCDate() - 1);
    for (
      let d = new Date(startDate);
      day(d, "UTC") <= today;
      d.setUTCDate(d.getUTCDate() + 1)
    )
      dates.push(day(d, "UTC"));
    while (dates.length % 7) dates.push(null);
    const chartDays = Object.keys(counts).filter(d => d >= periodStart(period, today) && d <= today);
    const chartDates = [...new Set(chartDays.map(d => d.slice(0, 7)))].sort();
    const monthCount = (month) => chartDays.reduce((n, d) => n + (d.startsWith(month) ? counts[d] : 0), 0);
    const max = Math.max(
      1,
      ...chartDates.map(
        (d) =>
          monthCount(d),
      ),
    );
    const weekKinds = {
      task:
        "task" +
        (weekly.filter((a) => a.kind === "task").length === 1 ? "" : "s") +
        " finished",
      upload:
        "résumé version" +
        (weekly.filter((a) => a.kind === "upload").length === 1 ? "" : "s") +
        " uploaded",
      application:
        "application" +
        (weekly.filter((a) => a.kind === "application").reduce((n, a) => n + (a.count || 1), 0) === 1
          ? ""
          : "s") +
        " sent",
      project: "project completed",
      portfolio: "portfolio piece",
      saved:
        "opportunit" +
        (weekly.filter((a) => a.kind === "saved").length === 1 ? "y" : "ies") +
        " saved",
      interview: "interview attended",
      followup: "follow-up performed",
    };
    return (
      <>
        <header className="page-heading">
          <div>
            <div className="eyebrow">A RECORD, NOT A REPORT CARD</div>
            <h1>
              Look how far<span className="hello-dot">.</span>
            </h1>
            <p>Your work adds up. Even when it doesn’t feel like it.</p>
          </div>
          <div className="heading-symbol yellow">
            <ChartNoAxesCombined size={35} />
          </div>
        </header>
        <div className="progress-filters">
          <Tabs
            label="Progress period"
            items={["This week", "This month", "All time"]}
            value={
              { week: "This week", month: "This month", all: "All time" }[
                period
              ]
            }
            onChange={(v) =>
              setPeriod(
                {
                  "This week": "week",
                  "This month": "month",
                  "All time": "all",
                }[v],
              )
            }
          />
          {roleSelect}
        </div>
        <section className="stats-grid">
          {[
            ["Applications sent", stats.total, BriefcaseBusiness, "mint"],
            ["Employer responses", stats.responses, Mail, "blue"],
            [
              "Interview invitations",
              stats.interviews,
              CalendarDays,
              "lavender",
            ],
            ["Offers received", stats.offers, Trophy, "yellow"],
          ].map(([label, n, C, color]) => (
            <div key={label} className={`card stat-card ${color}`}>
              <C size={25} />
              <strong>{n}</strong>
              <span>{label}</span>
            </div>
          ))}
        </section>
        <p className="muted small-text cohort-note">
          Application counts include every role. Response and outcome totals use their actual dates in this period{roleFilter ? " and the selected role" : ""}.
          {" "}Period rates compare these totals; replies can relate to earlier applications.
        </p>
        <div className="progress-main-grid">
          <section className="card surface chart-card">
            <div className="section-heading">
              <h2>Applications over time</h2>
              <Badge color="blue">{stats.total} sent</Badge>
            </div>
            {stats.total ? (
              <>
                <div
                  className="bar-chart"
                  aria-label="Monthly submitted applications"
                >
                  {chartDates.map((d) => {
                    const count = monthCount(d);
                    return (
                      <div key={d} className="bar-column">
                        <span>{count}</span>
                        <div
                          className="bar"
                          style={{ height: (count / max) * 130 + 4 + "px" }}
                        />
                        <small>
                          {new Date(d + "-01T12:00:00").toLocaleDateString(
                            "en-IN",
                            { month: "short", year: "2-digit" },
                          )}
                        </small>
                      </div>
                    );
                  })}
                </div>
                <div className="rates">
                  <span>
                    Response ratio <strong>{stats.responseRate}%</strong>
                    <small>
                      {stats.responses}/{stats.total} applications
                    </small>
                  </span>
                  <span>
                    Interview rate <strong>{stats.interviewRate}%</strong>
                    <small>
                      {stats.interviews}/{stats.total} applications
                    </small>
                  </span>
                </div>
              </>
            ) : (
              <div className="chart-empty">
                <ChartNoAxesCombined size={35} />
                <h3>A story still being written.</h3>
                <p>Your recorded applications will appear here.</p>
                <button
                  className="text-button"
                  onClick={() => go("Today")}
                >
                  <Plus size={17} />
                  Count applications
                </button>
              </div>
            )}
          </section>
          <section className="card lavender recap-card">
            <span className="eyebrow">THIS WEEK, IN LITTLE STEPS</span>
            <Flower2 size={33} />
            <h2>
              {weekly.length
                ? "Small things. Real things."
                : "A quiet little week."}
            </h2>
            {weekly.length ? (
              <ul className="recap-list">
                {Object.keys(weekKinds).map((k) => {
                  const n = weekly.filter((a) => a.kind === k).reduce((sum, a) => sum + (a.count || 1), 0);
                  return (
                    n > 0 && (
                      <li key={k}>
                        <Check size={17} />
                        <span>
                          <strong>{n}</strong> {weekKinds[k]}
                        </span>
                      </li>
                    )
                  );
                })}
              </ul>
            ) : (
              <p>
                Pick up whenever you’re ready. There’s no catching up to do.
              </p>
            )}
            <small>
              From your saved records · {dateLabel(thisWeekStart)}–
              {dateLabel(today)}
            </small>
          </section>
        </div>
        {stats.cohort.length > 0 && (
          <div className="breakdown-grid">
            {[
              [
                "Current statuses",
                STATUSES.map((st) => ({
                  label: st,
                  count: stats.cohort.filter((o) => o.status === st).length,
                })),
              ],
              [
                "Opportunities by role",
                [
                  ...s.roles.map((r) => ({
                    label: r.name,
                    count: stats.cohort.filter((o) => o.role === r.id).length,
                  })),
                  {
                    label: "Uncategorised",
                    count: stats.cohort.filter((o) => !o.role).length,
                  },
                ],
              ],
            ].map(([title, rows]) => (
              <section className="card surface" key={title}>
                <h3>{title}</h3>
                {rows
                  .filter((x) => x.count)
                  .map((x) => (
                    <div key={x.label} className="breakdown-row">
                      <span>{x.label}</span>
                      <strong>{x.count}</strong>
                    </div>
                  ))}
              </section>
            ))}
          </div>
        )}
        <section className="card surface heatmap-section">
          <div className="section-heading">
            <div>
              <h2>Your learning-to-living rhythm</h2>
              <p className="muted small-text">
                Six months of little steps. Quiet days belong here too.
              </p>
            </div>
            <Leaf size={25} />
          </div>
          <div className="heatmap-wrap">
            <div className="weekday-labels" aria-hidden="true">
              {["M", "T", "W", "T", "F", "S", "S"].map((x, i) => (
                <span key={i}>{x}</span>
              ))}
            </div>
            <div
              className="heatmap"
              role="group"
              aria-label="Daily career activity, last six months"
            >
              {dates.map((d, i) => {
                const n = d
                  ? acts.filter(
                      (a) =>
                        a.date === d &&
                        (!roleFilter || a.roles.includes(roleFilter)),
                    ).reduce((sum, a) => sum + (a.count || 1), 0)
                  : 0;
                return d ? (
                  <button
                    key={d}
                    className={`heat-cell level-${Math.min(n, 4)} ${selected === d ? "selected" : ""}`}
                    tabIndex={d === selected ? 0 : -1}
                    aria-label={`${dateLabel(d)}: ${n} recorded actions`}
                    aria-pressed={selected === d}
                    onClick={() => setSelectedDay(d)}
                    onKeyDown={(e) => {
                      const diff = {
                        ArrowLeft: -7,
                        ArrowRight: 7,
                        ArrowUp: -1,
                        ArrowDown: 1,
                      }[e.key];
                      if (diff) {
                        e.preventDefault();
                        const target =
                          dates[
                            Math.max(
                              0,
                              Math.min(
                                dates.filter(Boolean).length - 1,
                                i + diff,
                              ),
                            )
                          ];
                        setSelectedDay(target);
                        e.currentTarget.parentElement.children[
                          dates.indexOf(target)
                        ].focus();
                      }
                    }}
                  />
                ) : (
                  <span key={i} className="heat-cell future" />
                );
              })}
            </div>
          </div>
          <div className="heatmap-footer">
            <span className="muted small-text">
              {dateLabel(dates[0])} – {dateLabel(today)}
            </span>
            <div className="heat-legend">
              <span>Quiet</span>
              {[0, 1, 2, 3, 4].map((n) => (
                <span key={n} className={"heat-cell level-" + n} />
              ))}
              <span>More</span>
            </div>
          </div>
          <div className="day-picker">
            <label htmlFor="activity-day">Take a closer look</label>
            <input
              type="date"
              id="activity-day"
              value={selected}
              onChange={(e) => e.target.value && setSelectedDay(e.target.value)}
              max={today}
            />
          </div>
          <div className="daily-actions">
            <h3>{dateLabel(selected)}</h3>
            {daily.length ? (
              daily.map((a) => (
                <button
                  key={a.id}
                  className="link-row"
                  onClick={() => a.type === "counter" ? go("Today") : openRecord(a.type, a.record)}
                >
                  <CheckCheck size={17} />
                  <span>{a.label}</span>
                  <ChevronRight size={17} />
                </button>
              ))
            ) : (
              <p className="muted">
                No recorded actions. Just a day, allowed to be a day.
              </p>
            )}
          </div>
        </section>
        <section className="milestone-section">
          <div className="section-heading">
            <h2>Little milestones</h2>
            <Sparkles size={22} />
          </div>
          {earned.length ? (
            <div className="milestones">
              {earned.map((m) => (
                <article key={m.label} className="card yellow milestone">
                  <Trophy size={26} />
                  <div>
                    <h3>{m.label}</h3>
                    <small>{dateLabel(m.date)}</small>
                  </div>
                  <CheckCircle2 size={20} />
                </article>
              ))}
            </div>
          ) : (
            <p className="muted">
              When a first happens, we’ll keep a little note of it here.
            </p>
          )}
        </section>
      </>
    );
  };
  return (
    <div className={`app-shell ${celebrating ? "celebrating" : ""}`}>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <aside className="sidebar">
        <button
          className="brand"
          onClick={() => go("Today")}
          aria-label="Pebble home"
        >
          <Mascot size={42} />
          <span>
            pebble<span className="brand-dot">.</span>
          </span>
        </button>
        <p className="brand-tagline">
          Little steps.
          <br />
          Bigger possibilities.
        </p>
        <div className="sidebar-label">YOUR LITTLE SPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          {NAV.map(([name, C]) => (
            <button
              key={name}
              aria-current={route.tab === name ? "page" : undefined}
              className={route.tab === name ? "active" : ""}
              onClick={() => {
                setQuery("");
                setRoleFilter("");
                setStatusFilter("");
                setArrangementFilter("");
                go(name);
              }}
            >
              <C size={22} />
              <span>{name}</span>
              {route.tab === name && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <span>At your own pace.</span>
            <Mascot size={100} rest={energy === "Rest"} />
            <small>There’s room to begin again.</small>
          </div>
          <button className="sidebar-settings" onClick={settings}>
            <Settings size={20} />
            <span>Make it yours</span>
          </button>
          <div className="account-chip">
            <span className="avatar">{s.profile.name.slice(0, 1)}</span>
            <div>
              <strong>{s.profile.name}</strong>
              <small>Your private workspace</small>
            </div>
          </div>
        </div>
      </aside>
      <div className="content-shell">
        <div className="topbar">
          <span className="topbar-path">
            Your workspace <ChevronRight size={14} />
            <strong>{route.tab}</strong>
          </span>
          <div className="topbar-actions">
            <ThemeToggle />
            <span
              className={`sync-state ${offline || sync === "Change not saved" ? "attention" : ""}`}
              role="status"
            >
              {offline ? (
                <WifiOff size={15} />
              ) : sync.includes("…") ? (
                <RefreshCw size={15} className="spin" />
              ) : (
                <Check size={15} />
              )}
              <span>{offline ? "Offline" : sync || "Your private space"}</span>
            </span>
            <IconButton
              icon={RefreshCw}
              label="Refresh workspace"
              onClick={() => refresh(true).catch(() => {})}
              disabled={busy}
            />
            <IconButton
              icon={Settings}
              label="Preferences"
              onClick={settings}
            />
          </div>
        </div>
        {(loadError || conflict) && (
          <div className="app-banner" role="alert">
            <span>
              {conflict
                ? "Changes arrived from another device. Keep your draft and load the latest workspace."
                : loadError}
            </span>
            <button onClick={() => refresh(true).catch(() => {})}>
              Load latest
            </button>
          </div>
        )}
        <main id="main-content" className="main-content" tabIndex={-1}>
          {route.tab === "Today"
            ? renderToday()
            : route.tab === "My Work"
              ? renderWork()
              : route.tab === "Job Hunt"
                ? renderHunt()
                : renderProgress()}
          <footer className="page-footer">
            <span>
              pebble<span>.</span>
            </span>
            <small>Count the effort. Track the opportunities.</small>
            {installPrompt && (
              <button
                className="text-button small-text"
                onClick={async () => {
                  await installPrompt.prompt();
                  setInstallPrompt(null);
                }}
              >
                Install app
              </button>
            )}
            <button
              className="icon-button"
              onClick={async () => {
                try {
                  await onSignOut();
                } catch (e) {
                  notify(e.message);
                }
              }}
              aria-label="Sign out"
            >
              <LogOut size={17} />
            </button>
          </footer>
        </main>
      </div>
      {modal && (
        <Modal
          key={modal.key}
          config={modal}
          workspace={s}
          busy={busy}
          conflict={conflict}
          onRefresh={async () => {
            try {
              const latest = await refresh(true);
              setModal((m) => (m ? { ...m, baseline: latest.revision } : m));
            } catch {}
          }}
          onClose={() => setModal(null)}
          onSubmit={async (values, file) => {
            const c = modal.command(values);
            const result = await command(c, file, modal.baseline);
            if (!c.id && c.type === "project.save")
              go("My Work", "Projects", result.workspace.projects.at(-1).id);
            if (c.type === "opportunity.save") {
              const o =
                result.workspace.opportunities.find((x) => x.id === c.id) ||
                result.workspace.opportunities.at(-1);
              go(
                "Job Hunt",
                responseSection(o),
                o.id,
              );
            }
            if (c.type === "version.add") {
              const r =
                result.workspace.resumes.find((x) => x.id === c.familyId) ||
                result.workspace.resumes.at(-1);
              go("My Work", "Résumés", r.id);
            }
            notify(
              file
                ? "File uploaded and kept safe."
                : "Saved. A little less to carry.",
            );
          }}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={19} />
          <span>{toast}</span>
          <button onClick={() => setToast("")} aria-label="Dismiss message">
            <X size={17} />
          </button>
        </div>
      )}
    </div>
  );
}

export { Mascot };
