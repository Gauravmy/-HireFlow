import { useEffect, useState, FormEvent } from "react";
import {
  BrowserRouter,
  NavLink,
  Route,
  Routes,
  useLocation,
  useParams,
} from "react-router-dom";
import {
  LayoutDashboard,
  BriefcaseBusiness,
  Users,
  Kanban,
  FileSpreadsheet,
  Files,
  MessagesSquare,
  Activity,
  Settings,
  Search,
  Plus,
  ArrowRight,
  MapPin,
  LogOut,
  Upload,
  Send,
  ShieldCheck,
  Sparkles,
  UserRound,
  LoaderCircle,
  Menu,
  X,
  Clock3,
  FileText,
  Check,
} from "lucide-react";
import "./style.css";
type User = { id: string; name: string; email: string; role: string };
type Candidate = {
  id: string;
  fullName: string;
  email: string;
  currentRole?: string;
  phone?: string | null;
  expectedSalary?: number | null;
  availableFrom?: string | null;
  jobId?: string | null;
  source?: string | null;
  notes?: string;
  skills: string;
  experienceYears: number;
  noticePeriodDays?: number | null;
  hiringStage: string;
  updatedAt?: string;
  location?: string;
  job?: { id: string; title: string };
};
type Job = {
  id: string;
  title: string;
  department: string;
  location: string;
  description: string;
  employmentType: string;
  requiredSkills: string;
  status: string;
  _count?: { candidates: number };
  candidates?: Pick<Candidate, "id" | "fullName" | "email" | "hiringStage">[];
};
const api = async (p: string, o: RequestInit = {}) => {
  const r = await fetch(`/api${p}`, { credentials: "include", ...o });
  if (!r.ok) {
    let d: any = {};
    try {
      d = await r.json();
    } catch {}
    throw Error(d.error || "Request failed");
  }
  return r.json();
};
const post = (p: string, d: unknown) =>
  api(p, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(d),
  });
const put = (p: string, d: unknown) =>
  api(p, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(d),
  });
const stages = [
    "APPLIED",
    "SCREENING",
    "SHORTLISTED",
    "INTERVIEW",
    "OFFER",
    "HIRED",
    "REJECTED",
  ],
  pretty = (s: string) => s[0] + s.slice(1).toLowerCase();
function App() {
  const [u, U] = useState<User | null>(null),
    [mobile, M] = useState(false);
  useEffect(() => {
    api("/auth/me")
      .then((d) => U(d.user))
      .catch(() => {});
  }, []);
  if (!u) return <Login done={U} />;
  const nav = [
    ["/", "Overview", LayoutDashboard],
    ["/jobs", "Jobs", BriefcaseBusiness],
    ["/candidates", "Candidates", Users],
    ["/pipeline", "Hiring Pipeline", Kanban],
    ["/imports", "CSV Imports", FileSpreadsheet],
    ["/documents", "Documents & Policies", Files],
    ["/assistant", "AI Assistant", MessagesSquare],
    ["/activity", "Activity & Audit Log", Activity],
    ["/settings", "Settings", Settings],
  ] as const;
  return (
    <div className="shell">
      <aside className={`sidebar ${mobile ? "show" : ""}`}>
        <div className="brand">
          <i>h</i> hireflow<span>.ai</span>
          <button className="mobile-close" onClick={() => M(false)}>
            <X />
          </button>
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav>
          {nav.map(([to, label, Icon]) => (
            <NavLink
              to={to}
              end={to === "/"}
              key={to}
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="plan-card">
            <ShieldCheck size={17} />
            <span>
              <b>People-first hiring</b>
              <small>Actions need your approval.</small>
            </span>
          </div>
          <div className="profile">
            <div className="avatar">{u.name.slice(0, 1)}</div>
            <span>
              <b>{u.name}</b>
              <small>{pretty(u.role)}</small>
            </span>
            <button
              onClick={async () => {
                await api("/auth/logout", { method: "POST" });
                U(null);
              }}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
      <main>
        <header>
          <button className="mobile-menu" onClick={() => M(true)}>
            <Menu />
          </button>
          <div className="crumb">
            Workspace <span>/</span> HireFlow
          </div>
          <div className="operational">
            <i /> All systems operational
          </div>
          <div className="avatar">{u.name.slice(0, 1)}</div>
        </header>
        <div className="page">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/jobs" element={<Jobs role={u.role} />} />
            <Route path="/candidates" element={<Candidates role={u.role} />} />
            <Route
              path="/candidates/:id"
              element={<CandidateProfile role={u.role} />}
            />
            <Route path="/pipeline" element={<Pipeline role={u.role} />} />
            <Route path="/imports" element={<Imports />} />
            <Route path="/documents" element={<Documents role={u.role} />} />
            <Route path="/assistant" element={<Assistant user={u} />} />
            <Route path="/activity" element={<Audit role={u.role} />} />
            <Route path="/settings" element={<SettingsPage user={u} />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
function Login({ done }: { done: (u: User) => void }) {
  const [email, E] = useState("recruiter@hireflow.demo"),
    [pw, P] = useState("recruiter123"),
    [error, Err] = useState("");
  return (
    <div className="login">
      <div className="login-box">
        <div className="brand">
          <i>h</i> hireflow<span>.ai</span>
        </div>
        <p className="eyebrow">RECRUITMENT, IN GOOD HANDS</p>
        <h1>Welcome back.</h1>
        <p className="muted">
          Your hiring workspace is right where you left it.
        </p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              done((await post("/auth/login", { email, password: pw })).user);
            } catch (x) {
              Err((x as Error).message);
            }
          }}
        >
          <label>
            Work email
            <input
              type="email"
              value={email}
              onChange={(e) => E(e.target.value)}
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={pw}
              onChange={(e) => P(e.target.value)}
            />
          </label>
          {error && <p className="error">{error}</p>}
          <button className="primary wide">
            Sign in <ArrowRight size={16} />
          </button>
        </form>
        <div className="demo">
          <ShieldCheck size={16} />
          <span>
            Demo account
            <br />
            recruiter@hireflow.demo · recruiter123
          </span>
        </div>
      </div>
      <div className="login-promo">
        <span className="eyebrow">HIRE WITH CLARITY</span>
        <h2>Great teams start with a better conversation.</h2>
        <p>
          One calm workspace for every candidate, every decision, and every next
          step.
        </p>
      </div>
    </div>
  );
}
function Header({ tag, title, sub, action }: any) {
  return (
    <div className="heading">
      <div>
        <span className="eyebrow">{tag}</span>
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      {action}
    </div>
  );
}
function Dashboard() {
  const [d, D] = useState<any>();
  useEffect(() => {
    api("/dashboard")
      .then(D)
      .catch(() => {});
  }, []);
  return (
    <>
      <Header
        tag="YOUR WORKSPACE · SUNDAY, DECEMBER 6"
        title="Good morning."
        sub="Here’s a little snapshot of your hiring momentum."
        action={
          <a className="secondary" href="/assistant">
            <Sparkles size={16} /> Ask HireFlow
          </a>
        }
      />
      <div className="stats">
        {[
          [
            "Open roles",
            d?.openJobs ?? "—",
            BriefcaseBusiness,
            "Across your teams",
          ],
          ["Candidates", d?.candidates ?? "—", Users, "In your talent pool"],
          [
            "In interviews",
            d?.interviews ?? "—",
            MessagesSquare,
            "Conversations in motion",
          ],
          ["Total positions", d?.jobs ?? "—", Kanban, "In your workspace"],
        ].map(([a, b, I, c]: any) => (
          <div className="stat" key={a}>
            <I />
            <small>{a}</small>
            <strong>{b}</strong>
            <span>{c}</span>
          </div>
        ))}
      </div>
      <div className="panel">
        <div className="panel-title">
          <div>
            <h2>Recently updated</h2>
            <p>Latest movement across your candidates</p>
          </div>
          <a href="/candidates">All candidates →</a>
        </div>
        <div className="table head">
          <span>CANDIDATE</span>
          <span>ROLE</span>
          <span>STAGE</span>
          <span>NOTICE</span>
        </div>
        {(d?.recent || []).map((c: Candidate, i: number) => (
          <div className="table candidate-table" key={c.id}>
            <span className="person">
              <i className={`color-${i % 5}`}>{c.fullName.slice(0, 1)}</i>
              <span>
                <NavLink className="candidate-name" to={`/candidates/${c.id}`}>
                  {c.fullName}
                </NavLink>
                <small>{c.email}</small>
              </span>
            </span>
            <span>{c.job?.title || "Unassigned"}</span>
            <span className={`stage ${c.hiringStage.toLowerCase()}`}>
              {pretty(c.hiringStage)}
            </span>
            <span>
              {c.noticePeriodDays === 0
                ? "Immediate"
                : `${c.noticePeriodDays} days`}
            </span>
          </div>
        ))}
      </div>
      <p className="note">
        <i /> Workspace is up to date · Your AI always waits for your approval.
      </p>
    </>
  );
}
function useRows<T>(p: string) {
  const [d, D] = useState<T[]>([]),
    [busy, B] = useState(true),
    [error, E] = useState("");
  const reload = () => {
    B(true);
    api(p)
      .then(D)
      .catch((x) => E(x.message))
      .finally(() => B(false));
  };
  useEffect(reload, [p]);
  return { data: d, busy, error, reload };
}
function Candidates({ role }: any) {
  const { data, busy, reload } = useRows<Candidate>("/candidates"),
    { data: jobs } = useRows<any>("/jobs"),
    [q, Q] = useState(""),
    [stage, S] = useState(""),
    [jobId, J] = useState(""),
    [availableBy, A] = useState(""),
    [sort, Sort] = useState("updated"),
    [page, Page] = useState(1),
    [show, Show] = useState(false),
    [editing, Edit] = useState<Candidate | null>(null);
  const availabilityDays = (candidate: Candidate) => {
    const notice = candidate.noticePeriodDays;
    const date = candidate.availableFrom
      ? Math.max(
          0,
          Math.ceil(
            (new Date(candidate.availableFrom).getTime() - Date.now()) /
              86400000,
          ),
        )
      : null;
    return date ?? notice ?? Infinity;
  };
  const list = data.filter(
    (c) =>
      (!stage || c.hiringStage === stage) &&
      (!jobId || c.job?.id === jobId) &&
      (!availableBy || availabilityDays(c) <= Number(availableBy)) &&
      `${c.fullName} ${c.email} ${c.skills}`
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  list.sort((a, b) => {
    if (sort === "name") return a.fullName.localeCompare(b.fullName);
    if (sort === "experience") return b.experienceYears - a.experienceYears;
    if (sort === "availability")
      return availabilityDays(a) - availabilityDays(b);
    return (b.updatedAt || "").localeCompare(a.updatedAt || "");
  });
  const pageSize = 10,
    pageCount = Math.max(1, Math.ceil(list.length / pageSize)),
    pageRows = list.slice((page - 1) * pageSize, page * pageSize);
  return (
    <>
      <Header
        tag="YOUR TALENT POOL"
        title="Candidates"
        sub="Every great hire starts with a person. Keep the conversation moving."
        action={
          role !== "VIEWER" && (
            <button className="primary" onClick={() => Show(true)}>
              <Plus size={16} /> Add candidate
            </button>
          )
        }
      />
      <div className="toolbar">
        <div className="search">
          <Search size={16} />
          <input
            placeholder="Search candidates, skills…"
            value={q}
            onChange={(e) => {
              Q(e.target.value);
              Page(1);
            }}
          />
        </div>
        <select
          value={stage}
          onChange={(e) => {
            S(e.target.value);
            Page(1);
          }}
        >
          <option value="">All stages</option>
          {stages.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          value={jobId}
          onChange={(e) => {
            J(e.target.value);
            Page(1);
          }}
        >
          <option value="">All jobs</option>
          {jobs.map((job: any) => (
            <option key={job.id} value={job.id}>
              {job.title}
            </option>
          ))}
        </select>
        <select
          value={availableBy}
          onChange={(e) => {
            A(e.target.value);
            Page(1);
          }}
        >
          <option value="">Any availability</option>
          <option value="0">Immediate</option>
          <option value="15">Within 15 days</option>
          <option value="30">Within 30 days</option>
        </select>
        <select
          value={sort}
          onChange={(e) => {
            Sort(e.target.value);
            Page(1);
          }}
          aria-label="Sort candidates"
        >
          <option value="updated">Recently updated</option>
          <option value="name">Name</option>
          <option value="experience">Most experience</option>
          <option value="availability">Soonest available</option>
        </select>
        <span>{list.length} candidates</span>
      </div>
      <div className="panel">
        <div className="table candidate-table head">
          <span>CANDIDATE</span>
          <span>EXPERIENCE</span>
          <span>SKILLS</span>
          <span>NOTICE</span>
          <span>STAGE</span>
          <span>ACTIONS</span>
        </div>
        {busy ? (
          <Loading />
        ) : pageRows.length === 0 ? (
          <p className="muted pad">No candidates match these filters.</p>
        ) : (
          pageRows.map((c, i) => (
            <div className="table candidate-table" key={c.id}>
              <span className="person">
                <i className={`color-${i % 5}`}>{c.fullName.slice(0, 1)}</i>
                <span>
                  <NavLink
                    className="candidate-name"
                    to={`/candidates/${c.id}`}
                  >
                    {c.fullName}
                  </NavLink>
                  <small>{c.email}</small>
                </span>
              </span>
              <span>{c.experienceYears} yrs</span>
              <span>{c.skills}</span>
              <span>
                {c.noticePeriodDays === 0
                  ? "Immediate"
                  : `${c.noticePeriodDays ?? "—"} days`}
              </span>
              <span className={`stage ${c.hiringStage.toLowerCase()}`}>
                {pretty(c.hiringStage)}
              </span>
              {role !== "VIEWER" ? (
                <button className="edit-button" onClick={() => Edit(c)}>
                  Edit
                </button>
              ) : (
                <span>—</span>
              )}
            </div>
          ))
        )}
      </div>
      <div className="pagination">
        <span>
          Showing {list.length ? (page - 1) * pageSize + 1 : 0}–
          {Math.min(page * pageSize, list.length)} of {list.length}
        </span>
        <button
          className="edit-button"
          disabled={page <= 1}
          onClick={() => Page(page - 1)}
        >
          Previous
        </button>
        <span>
          Page {page} of {pageCount}
        </span>
        <button
          className="edit-button"
          disabled={page >= pageCount}
          onClick={() => Page(page + 1)}
        >
          Next
        </button>
      </div>
      {show && (
        <CandidateForm
          close={() => Show(false)}
          save={async (v: any) => {
            await post("/candidates", v);
            Show(false);
            reload();
          }}
        />
      )}
      {editing && (
        <CandidateForm
          initial={editing}
          close={() => Edit(null)}
          save={async (v: any) => {
            await put(`/candidates/${editing.id}`, v);
            Edit(null);
            reload();
          }}
        />
      )}
    </>
  );
}
function CandidateForm({ close, save, initial }: any) {
  const { data: jobs } = useRows<Job>("/jobs");
  const [v, V] = useState<any>(
    initial
      ? {
          ...initial,
          availableFrom: initial.availableFrom?.slice(0, 10) || "",
          expectedSalary: initial.expectedSalary ?? "",
          jobId: initial.jobId || "",
        }
      : {
          fullName: "",
          email: "",
          skills: "",
          experienceYears: 0,
          noticePeriodDays: 0,
          availableFrom: "",
          expectedSalary: "",
          jobId: "",
          phone: "",
          currentRole: "",
          location: "",
          source: "",
          notes: "",
        },
  );
  return (
    <Modal title={initial ? "Edit candidate" : "Add a candidate"} close={close}>
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await save({
              ...v,
              availableFrom: v.availableFrom
                ? new Date(`${v.availableFrom}T00:00:00`).toISOString()
                : null,
              noticePeriodDays:
                v.noticePeriodDays === "" ? null : Number(v.noticePeriodDays),
              expectedSalary:
                v.expectedSalary === "" ? null : Number(v.expectedSalary),
              jobId: v.jobId || null,
            });
          } catch (x) {
            alert((x as Error).message);
          }
        }}
      >
        {[
          "fullName",
          "email",
          "phone",
          "currentRole",
          "location",
          "skills",
          "source",
        ].map((k) => (
          <label key={k}>
            {k.replace(/[A-Z]/g, " $&")}
            <input
              required={k === "fullName" || k === "email"}
              value={v[k] || ""}
              onChange={(e) => V({ ...v, [k]: e.target.value })}
            />
          </label>
        ))}
        <div className="two">
          {["experienceYears", "noticePeriodDays", "expectedSalary"].map(
            (k) => (
              <label key={k}>
                {k}
                <input
                  type="number"
                  min={0}
                  max={
                    k === "experienceYears"
                      ? 80
                      : k === "noticePeriodDays"
                        ? 365
                        : undefined
                  }
                  step={k === "experienceYears" ? 0.5 : 1}
                  required={k === "experienceYears"}
                  value={v[k]}
                  onChange={(e) =>
                    V({
                      ...v,
                      [k]: e.target.value === "" ? "" : Number(e.target.value),
                    })
                  }
                />
              </label>
            ),
          )}
        </div>
        <label>
          Available from
          <input
            type="date"
            value={v.availableFrom || ""}
            onChange={(e) => V({ ...v, availableFrom: e.target.value })}
          />
        </label>
        <label>
          Job
          <select
            value={v.jobId || ""}
            onChange={(e) => V({ ...v, jobId: e.target.value })}
          >
            <option value="">Unassigned</option>
            {jobs.map((job) => (
              <option key={job.id} value={job.id}>
                {job.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Notes
          <textarea
            value={v.notes || ""}
            maxLength={2000}
            onChange={(e) => V({ ...v, notes: e.target.value })}
          />
        </label>
        <div className="actions">
          <button type="button" className="secondary" onClick={close}>
            Cancel
          </button>
          <button className="primary">
            {initial ? "Save changes" : "Create profile"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
function CandidateProfile({ role }: any) {
  const { id } = useParams();
  const [data, D] = useState<any>(null),
    [busy, B] = useState(true),
    [error, E] = useState(""),
    [editing, Edit] = useState(false);
  const load = () => {
    B(true);
    api(`/candidates/${id}`)
      .then(D)
      .catch((x) => E(x.message))
      .finally(() => B(false));
  };
  useEffect(load, [id]);
  if (busy) return <Loading />;
  if (error || !data)
    return (
      <>
        <Header
          tag="CANDIDATE PROFILE"
          title="Profile unavailable"
          sub={error || "Candidate not found"}
        />
        <a className="secondary" href="/candidates">
          Back to candidates
        </a>
      </>
    );
  return (
    <>
      <Header
        tag="CANDIDATE PROFILE"
        title={data.fullName}
        sub={`${data.currentRole || "Role not listed"} · ${data.location || "Location not listed"}`}
        action={
          <>
            {role !== "VIEWER" && (
              <button className="primary" onClick={() => Edit(true)}>
                Edit profile
              </button>
            )}
            {role !== "VIEWER" && (
              <button
                className="secondary"
                onClick={async () => {
                  if (!confirm(`Archive ${data.fullName}'s profile?`)) return;
                  try {
                    await api(`/candidates/${data.id}/archive`, {
                      method: "POST",
                    });
                    window.location.assign("/candidates");
                  } catch (archiveError) {
                    alert((archiveError as Error).message);
                  }
                }}
              >
                Archive candidate
              </button>
            )}
            <a className="secondary" href="/candidates">
              All candidates
            </a>
          </>
        }
      />
      <div className="profile-grid">
        <section className="panel profile-details">
          <div className="profile-stage">
            <span className={`stage ${data.hiringStage.toLowerCase()}`}>
              {pretty(data.hiringStage)}
            </span>
            <span>{data.experienceYears} years experience</span>
          </div>
          <h2>Candidate overview</h2>
          <div className="profile-fields">
            <div>
              <small>Email</small>
              <b>{data.email}</b>
            </div>
            <div>
              <small>Phone</small>
              <b>{data.phone || "Not provided"}</b>
            </div>
            <div>
              <small>Current role</small>
              <b>{data.currentRole || "Not provided"}</b>
            </div>
            <div>
              <small>Location</small>
              <b>{data.location || "Not provided"}</b>
            </div>
            <div>
              <small>Notice period</small>
              <b>
                {data.noticePeriodDays === 0
                  ? "Available immediately"
                  : data.noticePeriodDays == null
                    ? "Not provided"
                    : `${data.noticePeriodDays} days`}
              </b>
            </div>
            <div>
              <small>Available from</small>
              <b>
                {data.availableFrom
                  ? new Date(data.availableFrom).toLocaleDateString()
                  : "Not provided"}
              </b>
            </div>
            <div>
              <small>Expected salary</small>
              <b>
                {data.expectedSalary == null
                  ? "Not provided"
                  : new Intl.NumberFormat(undefined, {
                      style: "currency",
                      currency: "INR",
                      maximumFractionDigits: 0,
                    }).format(data.expectedSalary)}
              </b>
            </div>
            <div>
              <small>Source</small>
              <b>{data.source || "Not provided"}</b>
            </div>
            <div>
              <small>Job</small>
              <b>{data.job?.title || "Unassigned"}</b>
            </div>
          </div>
          <h3>Skills</h3>
          <div className="skills">
            {data.skills
              .split(",")
              .filter(Boolean)
              .map((skill: string) => (
                <span key={skill}>{skill.trim()}</span>
              ))}
          </div>
          <h3>Notes</h3>
          <p className="profile-notes">{data.notes || "No notes added."}</p>
        </section>
        <section className="panel timeline">
          <div className="panel-title">
            <div>
              <h2>Activity timeline</h2>
              <p>Changes recorded for this candidate</p>
            </div>
          </div>
          {data.activities.length ? (
            data.activities.map((item: any) => (
              <div className="timeline-item" key={item.id}>
                <i />
                <span>
                  <b>{item.type.replaceAll("_", " ").toLowerCase()}</b>
                  <small>{item.detail}</small>
                  <time>{new Date(item.createdAt).toLocaleString()}</time>
                </span>
              </div>
            ))
          ) : (
            <p className="muted">No activity has been recorded yet.</p>
          )}
        </section>
      </div>
      {editing && (
        <CandidateForm
          initial={data}
          close={() => Edit(false)}
          save={async (v: any) => {
            await put(`/candidates/${data.id}`, v);
            Edit(false);
            load();
          }}
        />
      )}
    </>
  );
}
function Jobs({ role }: any) {
  const { data, busy, reload } = useRows<Job>("/jobs"),
    [q, Q] = useState(""),
    [status, Status] = useState(""),
    [show, Show] = useState(false),
    [editing, Edit] = useState<Job | null>(null),
    [page, Page] = useState(1),
    [expandedJob, Expand] = useState("");
  const filtered = data.filter(
    (j) =>
      (!status || j.status === status) &&
      `${j.title} ${j.department} ${j.location}`
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  const pageSize = 6;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const toggle = async (j: Job) => {
    try {
      await put(`/jobs/${j.id}`, {
        status: j.status === "OPEN" ? "CLOSED" : "OPEN",
      });
      reload();
    } catch (e) {
      alert((e as Error).message);
    }
  };
  return (
    <>
      <Header
        tag="BUILD YOUR TEAM"
        title="Jobs"
        sub="The roles you’re bringing thoughtful people into."
        action={
          role === "ADMIN" && (
            <button className="primary" onClick={() => Show(true)}>
              <Plus size={16} /> New job
            </button>
          )
        }
      />
      <div className="toolbar">
        <div className="search">
          <Search size={16} />
          <input
            placeholder="Search roles…"
            value={q}
            onChange={(e) => {
              Q(e.target.value);
              Page(1);
            }}
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            Status(e.target.value);
            Page(1);
          }}
        >
          <option value="">All statuses</option>
          <option value="OPEN">Open</option>
          <option value="DRAFT">Draft</option>
          <option value="CLOSED">Closed</option>
        </select>
        {filtered.length} roles
      </div>
      <div className="job-grid">
        {busy ? (
          <Loading />
        ) : filtered.length === 0 ? (
          <p className="muted">No jobs match these filters.</p>
        ) : (
          filtered.slice((page - 1) * pageSize, page * pageSize).map((j) => (
            <div className="job-card" key={j.id}>
              <div className="job-icon">
                <BriefcaseBusiness />
              </div>
              <span className="status">● {pretty(j.status)}</span>
              <h2>{j.title}</h2>
              <div className="job-meta">
                {j.department} · <MapPin size={14} />
                {j.location}
              </div>
              <p>{j.description}</p>
              <div className="skills">
                {j.requiredSkills.split(",").map((x) => (
                  <span key={x}>{x.trim()}</span>
                ))}
              </div>
              <div className="job-foot">
                <Users size={15} /> {j._count?.candidates || 0} candidates
                {Boolean(j.candidates?.length) && (
                  <button
                    className="edit-button"
                    onClick={() => Expand(expandedJob === j.id ? "" : j.id)}
                  >
                    {expandedJob === j.id
                      ? "Hide candidates"
                      : "View candidates"}
                  </button>
                )}
                {role === "ADMIN" && (
                  <button className="edit-button" onClick={() => Edit(j)}>
                    Edit
                  </button>
                )}
                {role === "ADMIN" && (
                  <button className="edit-button" onClick={() => toggle(j)}>
                    {j.status === "OPEN" ? "Close role" : "Reopen role"}
                  </button>
                )}
                {role === "ADMIN" && (j._count?.candidates || 0) === 0 && (
                  <button
                    className="edit-button"
                    onClick={async () => {
                      if (!confirm("Delete this job?")) return;
                      try {
                        await api(`/jobs/${j.id}`, { method: "DELETE" });
                        reload();
                      } catch (e) {
                        alert((e as Error).message);
                      }
                    }}
                  >
                    Delete
                  </button>
                )}
              </div>
              {expandedJob === j.id && (
                <div className="job-candidates">
                  {j.candidates?.map((candidate) => (
                    <NavLink
                      key={candidate.id}
                      to={`/candidates/${candidate.id}`}
                    >
                      <span>{candidate.fullName}</span>
                      <small>
                        {pretty(candidate.hiringStage)} · {candidate.email}
                      </small>
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
      <div className="pagination">
        <span>
          Showing {filtered.length ? (page - 1) * pageSize + 1 : 0}–
          {Math.min(page * pageSize, filtered.length)} of {filtered.length}
        </span>
        <button
          className="edit-button"
          disabled={page <= 1}
          onClick={() => Page(page - 1)}
        >
          Previous
        </button>
        <span>
          Page {page} of {pageCount}
        </span>
        <button
          className="edit-button"
          disabled={page >= pageCount}
          onClick={() => Page(page + 1)}
        >
          Next
        </button>
      </div>
      {show && (
        <JobForm
          close={() => Show(false)}
          save={async (v: any) => {
            await post("/jobs", v);
            Show(false);
            reload();
          }}
        />
      )}
      {editing && (
        <JobForm
          initial={editing}
          close={() => Edit(null)}
          save={async (v: any) => {
            await put(`/jobs/${editing.id}`, v);
            Edit(null);
            reload();
          }}
        />
      )}
    </>
  );
}
function JobForm({ initial, close, save }: any) {
  const [v, V] = useState<any>(
    initial || {
      title: "",
      department: "",
      location: "",
      employmentType: "Full-time",
      description: "",
      requiredSkills: "",
    },
  );
  return (
    <Modal title={initial ? "Edit job" : "Create a job"} close={close}>
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await save(v);
          } catch (x) {
            alert((x as Error).message);
          }
        }}
      >
        {[
          "title",
          "department",
          "location",
          "description",
          "requiredSkills",
        ].map((k) => (
          <label key={k}>
            {k}
            <input
              value={v[k]}
              onChange={(e) => V({ ...v, [k]: e.target.value })}
              required
            />
          </label>
        ))}
        <label>
          Employment type
          <select
            value={v.employmentType}
            onChange={(e) => V({ ...v, employmentType: e.target.value })}
          >
            {["Full-time", "Part-time", "Contract", "Internship"].map(
              (type) => (
                <option key={type}>{type}</option>
              ),
            )}
          </select>
        </label>
        <div className="actions">
          <button type="button" className="secondary" onClick={close}>
            Cancel
          </button>
          <button className="primary">
            {initial ? "Save changes" : "Create role"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
function Pipeline({ role }: any) {
  const { data, busy, reload } = useRows<Candidate>("/pipeline");
  const moves: Record<string, string[]> = {
    APPLIED: ["SCREENING"],
    SCREENING: ["SHORTLISTED"],
    SHORTLISTED: ["INTERVIEW"],
    INTERVIEW: ["OFFER"],
    OFFER: ["HIRED"],
  };
  return (
    <>
      <Header
        tag="THE JOURNEY, AT A GLANCE"
        title="Hiring pipeline"
        sub="A clear view of every conversation in progress."
      />
      <div className="pipeline">
        {busy ? (
          <Loading />
        ) : (
          stages.map((s) => (
            <section className="column" key={s}>
              <div className="column-title">
                {pretty(s)}{" "}
                <b>{data.filter((c) => c.hiringStage === s).length}</b>
              </div>
              {data
                .filter((c) => c.hiringStage === s)
                .map((c) => (
                  <article className="pipeline-card" key={c.id}>
                    <b>{c.fullName}</b>
                    <small>{c.currentRole}</small>
                    <p>{c.skills.split(",").slice(0, 2).join(" · ")}</p>
                    <span>
                      <Clock3 size={13} />{" "}
                      {c.noticePeriodDays === 0
                        ? "Immediate"
                        : `${c.noticePeriodDays}d notice`}
                    </span>
                    {role !== "VIEWER" && (
                      <select
                        value=""
                        onChange={async (e) => {
                          try {
                            await post(`/candidates/${c.id}/stage`, {
                              stage: e.target.value,
                            });
                            reload();
                          } catch (x) {
                            alert((x as Error).message);
                          }
                        }}
                      >
                        <option value="">Move to…</option>
                        {(role === "ADMIN"
                          ? stages.filter((x) => x !== s)
                          : moves[s] || []
                        ).map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                    )}
                  </article>
                ))}
            </section>
          ))
        )}
      </div>
    </>
  );
}
function Imports() {
  const [file, F] = useState<File | null>(null),
    [preview, P] = useState<any>(null),
    [mapping, Map] = useState<Record<string, string>>({}),
    [step, Step] = useState<"upload" | "mapping" | "preview">("upload"),
    [msg, M] = useState(""),
    [busy, B] = useState(false);
  const fields = [
    { key: "fullName", label: "Full name", required: true },
    { key: "email", label: "Email", required: true },
    { key: "phone", label: "Phone" },
    { key: "currentRole", label: "Current role" },
    { key: "skills", label: "Skills" },
    { key: "experienceYears", label: "Experience (years)", required: true },
    { key: "location", label: "Location" },
    { key: "noticePeriodDays", label: "Notice period (days)" },
    { key: "hiringStage", label: "Hiring stage" },
  ];
  const requestPreview = async (withMapping: boolean) => {
    if (!file) return;
    B(true);
    M("");
    const form = new FormData();
    form.append("file", file);
    if (withMapping) form.append("mapping", JSON.stringify(mapping));
    try {
      const result = await api("/imports/preview", {
        method: "POST",
        body: form,
      });
      P(result);
      if (withMapping) Step("preview");
      else {
        Map(result.mapping);
        Step("mapping");
      }
    } catch (e) {
      M((e as Error).message);
    } finally {
      B(false);
    }
  };
  const commit = async () => {
    B(true);
    try {
      const result = await post("/imports/commit", {
        filename: preview.filename,
        rows: preview.rows
          .filter((row: any) => !row.errors.length)
          .map((row: any) => ({
            fullName: row.fullName,
            email: row.email,
            phone: row.phone,
            currentRole: row.currentRole,
            skills: row.skills,
            experienceYears: row.experienceYears,
            location: row.location,
            noticePeriodDays: row.noticePeriodDays,
            hiringStage: row.hiringStage,
          })),
      });
      M(
        `Import complete · ${result.imported} added, ${result.skipped} skipped.`,
      );
      P(null);
      Step("upload");
    } catch (e) {
      M((e as Error).message);
    } finally {
      B(false);
    }
  };
  const downloadErrors = () => {
    const rows = preview.rows.filter((row: any) => row.errors.length);
    const csv = [
      "row,name,email,errors",
      ...rows.map((row: any) =>
        [row.row, row.fullName, row.email, row.errors.join("; ")]
          .map(
            (value: string | number) =>
              `"${String(value).replaceAll('"', '""')}"`,
          )
          .join(","),
      ),
    ].join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = "hireflow-import-errors.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  };
  return (
    <>
      <Header
        tag="BRING YOUR DATA ALONG"
        title="CSV imports"
        sub="Review each suggested column before importing candidate records."
      />
      <div className="panel import-box">
        <div className="import-step">
          <span>
            {step === "upload" ? "01" : step === "mapping" ? "02" : "03"}
          </span>
          <div>
            <h2>
              {step === "upload"
                ? "Choose your file"
                : step === "mapping"
                  ? "Review column mapping"
                  : "Preview cleaned rows"}
            </h2>
            <p>
              {step === "upload"
                ? "CSV files up to 2 MB. We’ll inspect headings and show our suggested mappings."
                : step === "mapping"
                  ? "Confirm or correct each match. Required fields are marked before validating the rows."
                  : "Review valid, invalid, and duplicate rows. Nothing is imported until you confirm."}
            </p>
          </div>
        </div>
        <label className="drop">
          <Upload />
          <b>{file?.name || "Choose a CSV file"}</b>
          <small>CSV format · Maximum 2 MB</small>
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(event) => {
              F(event.target.files?.[0] || null);
              P(null);
              Step("upload");
              M("");
            }}
          />
        </label>
        {step === "upload" && (
          <button
            className="primary"
            disabled={!file || busy}
            onClick={() => requestPreview(false)}
          >
            {busy ? "Reading columns…" : "Suggest column mapping"}
            <ArrowRight size={15} />
          </button>
        )}
        {msg && <p className="success">{msg}</p>}
        {preview && step === "mapping" && (
          <>
            <div className="mapping-grid">
              {fields.map((field) => (
                <label key={field.key}>
                  {field.label}
                  {field.required && <em> · required</em>}
                  <select
                    value={mapping[field.key] || ""}
                    onChange={(event) =>
                      Map({ ...mapping, [field.key]: event.target.value })
                    }
                  >
                    <option value="">Not mapped</option>
                    {preview.headers.map((header: string) => (
                      <option key={header} value={header}>
                        {header}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <div className="mapping-sample">
              <b>Original headings</b>
              <span>
                {preview.headers.join(" · ") || "No column headings found"}
              </span>
            </div>
            <button
              className="primary"
              disabled={busy}
              onClick={() => requestPreview(true)}
            >
              {busy ? "Validating rows…" : "Apply mapping & validate"}
              <ArrowRight size={15} />
            </button>
          </>
        )}
        {preview && step === "preview" && (
          <>
            <div className="import-stats">
              <span>{preview.total} rows found</span>
              <span>{preview.valid} ready to import</span>
              <span>{preview.invalid} need attention</span>
            </div>
            <div className="preview">
              {preview.rows.slice(0, 8).map((row: any) => (
                <div key={row.row}>
                  <span>Row {row.row}</span>
                  <span>
                    <b>{row.fullName || "Missing name"}</b>
                    <small>{row.email || "Missing email"}</small>
                  </span>
                  <span className="before-after">
                    Before: {row.original[mapping.fullName] || "—"} ·{" "}
                    {row.original[mapping.email] || "—"}
                  </span>
                  <em>{row.errors.join(" · ")}</em>
                </div>
              ))}
            </div>
            <div className="import-actions">
              <button className="secondary" onClick={() => Step("mapping")}>
                Adjust mapping
              </button>
              {preview.invalid > 0 && (
                <button className="secondary" onClick={downloadErrors}>
                  Download error report
                </button>
              )}
              <button
                className="primary"
                onClick={commit}
                disabled={busy || !preview.valid}
              >
                Import {preview.valid} candidates
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
function Documents({ role }: any) {
  const { data, busy, reload } = useRows<any>("/documents"),
    [msg, M] = useState("");
  const up = async (f: File) => {
    let d = new FormData();
    d.append("file", f);
    try {
      await api("/documents", { method: "POST", body: d });
      M("Document indexed and ready to search.");
      reload();
    } catch (x) {
      M((x as Error).message);
    }
  };
  return (
    <>
      <Header
        tag="YOUR TEAM’S KNOW-HOW"
        title="Documents & policies"
        sub="Ground answers in the policies your team actually uses."
        action={
          role !== "VIEWER" && (
            <label className="primary upload">
              {" "}
              <Upload size={16} /> Upload policy
              <input
                type="file"
                accept=".txt,.csv,.pdf,.docx"
                onChange={(e) => e.target.files?.[0] && up(e.target.files[0])}
              />
            </label>
          )
        }
      />
      {msg && <p className="success">{msg}</p>}
      <div className="callout">
        <ShieldCheck />
        <span>
          <b>Private by design</b>
          <small>
            Policy text is stored locally and used only to answer your
            questions.
          </small>
        </span>
      </div>
      <div className="panel">
        <div className="panel-title">
          <div>
            <h2>Policy library</h2>
            <p>{data.length} documents · indexed for search</p>
          </div>
          <span className="status">● Search ready</span>
        </div>
        {busy ? (
          <Loading />
        ) : (
          data.map((d: any) => (
            <div className="doc-row" key={d.id}>
              <FileText />
              <span>
                <b>{d.filename}</b>
                <small>{d._count.chunks} searchable sections</small>
              </span>
              <em>INDEXED</em>
            </div>
          ))
        )}
      </div>
      <p className="muted">
        PDF, DOCX, TXT and CSV are supported. PDF citations use page numbers;
        DOCX citations use heading sections.
      </p>
    </>
  );
}
function Assistant({ user }: any) {
  const [m, M] = useState<any[]>([]),
    [v, V] = useState(""),
    [busy, B] = useState(false),
    [actions, A] = useState<any[]>([]),
    [conversations, C] = useState<any[]>([]),
    [conversationId, CID] = useState("");
  useEffect(() => {
    api("/actions")
      .then(A)
      .catch(() => {});
    api("/conversations")
      .then(C)
      .catch(() => {});
  }, []);
  const send = async (e?: FormEvent, s?: string) => {
    e?.preventDefault();
    let q = s || v.trim();
    if (!q || busy) return;
    M((x) => [...x, { role: "user", content: q }]);
    V("");
    B(true);
    try {
      const d = await post("/assistant", {
        message: q,
        ...(conversationId ? { conversationId } : {}),
      });
      if (d.conversationId && !conversationId) {
        CID(d.conversationId);
        C((items) => [
          {
            id: d.conversationId,
            createdAt: new Date().toISOString(),
            messages: [],
          },
          ...items,
        ]);
      }
      M((x) => [...x, { role: "assistant", ...d }]);
      if (d.proposedAction) A((x) => [d.proposedAction, ...x]);
    } catch (err) {
      M((x) => [
        ...x,
        { role: "assistant", answer: (err as Error).message, sources: [] },
      ]);
    } finally {
      B(false);
    }
  };
  const propose = async (source: any) => {
    const next: Record<string, string> = {
      APPLIED: "SCREENING",
      SCREENING: "SHORTLISTED",
      SHORTLISTED: "INTERVIEW",
      INTERVIEW: "OFFER",
      OFFER: "HIRED",
    };
    const value = next[source.fields.hiringStage];
    if (!value) {
      alert("This candidate has no available next stage.");
      return;
    }
    try {
      const result = await post("/actions", {
        type: "STAGE_CHANGE",
        candidateId: source.id,
        value,
      });
      A((x) => [result.action, ...x]);
    } catch (x) {
      alert((x as Error).message);
    }
  };
  const decide = async (id: string, d: string) => {
    try {
      await post(`/actions/${id}/decision`, { decision: d });
      A((x) => x.filter((a) => a.id !== id));
    } catch (x) {
      alert((x as Error).message);
    }
  };
  return (
    <>
      <Header
        tag="YOUR GROUNDED HIRING COPILOT"
        title="Ask HireFlow"
        sub="A helpful teammate for live candidate data and team policies."
      />
      <div className="assistant-grid">
        <section className="panel chat">
          <div className="chat-header">
            <Sparkles />
            <span>
              <b>HireFlow assistant</b>
              <small>Connected to your workspace</small>
            </span>
            <select
              aria-label="Conversation history"
              value={conversationId}
              onChange={(e) => {
                const selected = conversations.find(
                  (item) => item.id === e.target.value,
                );
                CID(selected?.id || "");
                M(selected?.messages || []);
              }}
            >
              <option value="">New conversation</option>
              {conversations.map((item) => (
                <option key={item.id} value={item.id}>
                  {new Date(item.createdAt).toLocaleString()}
                </option>
              ))}
            </select>
            <button
              className="secondary"
              onClick={() => {
                CID("");
                M([]);
              }}
            >
              New chat
            </button>
          </div>
          <div className="messages">
            <div className="welcome">
              <div className="assistant-icon">
                <Sparkles />
              </div>
              <h2>Let’s find your next step.</h2>
              <p>
                I can search your candidates and policies, then prepare changes
                for your review.
              </p>
              <div>
                {[
                  "Who can join within 15 days?",
                  "Which candidates know React and Node.js?",
                  "What does our policy say about interviews?",
                ].map((x) => (
                  <button
                    className="suggestion"
                    key={x}
                    onClick={() => send(undefined, x)}
                  >
                    {x} →
                  </button>
                ))}
              </div>
            </div>
            {m.map((x, i) => (
              <div className={`bubble ${x.role}`} key={i}>
                <b>{x.role === "user" ? "You" : "HireFlow"}</b>
                <p>{x.content || x.answer}</p>
                {x.sources?.map((s: any, j: number) => (
                  <div className="source" key={j}>
                    <FileText size={15} />
                    <span>
                      <b>{s.type === "candidate" ? s.name : s.filename}</b>
                      <small>
                        {s.type === "candidate"
                          ? `Candidate record · ${Object.entries(s.fields)
                              .map(([k, v]) => `${k} ${v}`)
                              .join(" · ")}`
                          : `${s.section} · ${s.excerpt}`}
                      </small>
                    </span>
                  </div>
                ))}
                {x.role === "assistant" &&
                  !x.proposedAction &&
                  user.role !== "VIEWER" &&
                  x.sources
                    ?.filter((s: any) => s.type === "candidate")
                    .map((s: any) => (
                      <button
                        className="propose-button"
                        key={s.id}
                        onClick={() => propose(s)}
                      >
                        Propose next stage for {s.name} <ArrowRight size={13} />
                      </button>
                    ))}
              </div>
            ))}
            {busy && <Loading />}
          </div>
          <form className="composer" onSubmit={send}>
            <input
              placeholder="Ask about candidates, roles, or policies…"
              value={v}
              onChange={(e) => V(e.target.value)}
            />
            <button className="primary" disabled={busy}>
              <Send size={16} />
            </button>
          </form>
          <small className="chat-note">
            Answers use workspace data. Review important decisions.
          </small>
        </section>
        <aside>
          <div className="panel aside">
            <ShieldCheck />
            <h3>Grounded in your data</h3>
            <p>
              Candidate facts and policy responses include retrieved source
              records.
            </p>
            <span>● Live candidate data</span>
            <span>● Uploaded policy text</span>
          </div>
          <div className="panel aside">
            <h3>Human approval, always.</h3>
            <p>Suggestions wait here until a teammate reviews them.</p>
            {actions.map((a) => (
              <div className="pending" key={a.id}>
                <b>{pretty(a.type.replace("_", " "))}</b>
                <small>
                  {a.candidate?.fullName || "Candidate"} · proposed by{" "}
                  {a.proposer?.name || "teammate"}
                </small>
                <div>
                  <button onClick={() => decide(a.id, "REJECT")}>
                    Decline
                  </button>
                  <button onClick={() => decide(a.id, "APPROVE")}>
                    Approve
                  </button>
                </div>
              </div>
            ))}
            <small>🛡 You stay in control</small>
          </div>
        </aside>
      </div>
    </>
  );
}
function Audit({ role }: any) {
  const { data, busy } = useRows<any>("/audit");
  return (
    <>
      <Header
        tag="A CLEAR RECORD OF EVERY DECISION"
        title="Activity & audit log"
        sub="Important changes, recorded with the people behind them."
      />
      {role !== "ADMIN" ? (
        <div className="panel pad">Audit history is available to Admins.</div>
      ) : (
        <div className="panel">
          {busy ? (
            <Loading />
          ) : (
            data.map((a) => (
              <div className="audit-row" key={a.id}>
                <Activity />
                <span>
                  <b>{a.action.replaceAll("_", " ").toLowerCase()}</b>
                  <small>
                    {a.actor?.name || "System"} · {a.entity}
                  </small>
                </span>
                <time>{new Date(a.createdAt).toLocaleString()}</time>
              </div>
            ))
          )}
        </div>
      )}
    </>
  );
}
function SettingsPage({ user }: any) {
  return (
    <>
      <Header
        tag="YOUR WORKSPACE, YOUR WAY"
        title="Settings"
        sub="A few useful details about this HireFlow workspace."
      />
      <div className="settings-grid">
        <div className="panel settings">
          <UserRound />
          <h2>Your profile</h2>
          <p>Signed in to your recruitment workspace.</p>
          <div>
            Name <b>{user.name}</b>
          </div>
          <div>
            Email <b>{user.email}</b>
          </div>
          <div>
            Role <b>{pretty(user.role)}</b>
          </div>
        </div>
        <div className="panel settings">
          <Sparkles />
          <h2>AI provider</h2>
          <p>
            Live database retrieval works without a provider key. Configure an
            API key for model-generated answers.
          </p>
          <div>
            Provider <b>OpenAI-compatible API</b>
          </div>
          <small>Set AI_API_KEY, AI_BASE_URL and AI_MODEL on the server.</small>
          <div>
            Permissions <b>Enforced by API</b>
          </div>
        </div>
        <div className="panel settings">
          <ShieldCheck />
          <h2>Fictional demo accounts</h2>
          <p>Change credentials before deploying publicly.</p>
          <code>admin@hireflow.demo · admin123</code>
          <code>recruiter@hireflow.demo · recruiter123</code>
          <code>viewer@hireflow.demo · viewer123</code>
        </div>
      </div>
      {user.role === "ADMIN" && <UserManagement user={user} />}
    </>
  );
}
function UserManagement({ user }: any) {
  const { data, busy, reload } = useRows<any>("/users");
  const [show, Show] = useState(false);
  const [error, E] = useState("");
  const changeRole = async (id: string, role: string) => {
    E("");
    try {
      await put(`/users/${id}/role`, { role });
      reload();
    } catch (x) {
      E((x as Error).message);
      reload();
    }
  };
  return (
    <section className="panel user-management">
      <div className="panel-title">
        <div>
          <h2>People & permissions</h2>
          <p>Manage who can access this hiring workspace.</p>
        </div>
        <button className="primary" onClick={() => Show(true)}>
          <Plus size={15} /> Add teammate
        </button>
      </div>
      {error && <p className="error">{error}</p>}
      {busy ? (
        <Loading />
      ) : (
        data.map((person) => (
          <div className="user-row" key={person.id}>
            <div className="avatar">{person.name.slice(0, 1)}</div>
            <span>
              <b>{person.name}</b>
              <small>{person.email}</small>
            </span>
            <label>
              Role
              <select
                disabled={person.id === user.id}
                value={person.role}
                onChange={(event) => changeRole(person.id, event.target.value)}
              >
                {["ADMIN", "RECRUITER", "VIEWER"].map((role) => (
                  <option value={role} key={role}>
                    {pretty(role)}
                  </option>
                ))}
              </select>
            </label>
            {person.id === user.id && <small className="self-role">You</small>}
          </div>
        ))
      )}
      {show && (
        <Modal title="Add a teammate" close={() => Show(false)}>
          <form
            className="form"
            onSubmit={async (event) => {
              event.preventDefault();
              E("");
              const data = new FormData(event.currentTarget);
              try {
                await post("/users", {
                  name: data.get("name"),
                  email: data.get("email"),
                  password: data.get("password"),
                  role: data.get("role"),
                });
                Show(false);
                reload();
              } catch (x) {
                E((x as Error).message);
              }
            }}
          >
            <label>
              Name
              <input name="name" required minLength={2} />
            </label>
            <label>
              Work email
              <input name="email" type="email" required />
            </label>
            <label>
              Temporary password
              <input name="password" type="password" required minLength={10} />
            </label>
            <label>
              Role
              <select name="role" defaultValue="RECRUITER">
                <option value="ADMIN">Admin</option>
                <option value="RECRUITER">Recruiter</option>
                <option value="VIEWER">Viewer</option>
              </select>
            </label>
            <div className="actions">
              <button
                type="button"
                className="secondary"
                onClick={() => Show(false)}
              >
                Cancel
              </button>
              <button className="primary">Create account</button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
function Modal({ title, close, children }: any) {
  return (
    <div
      className="backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <div className="modal">
        <div className="modal-title">
          <h2>{title}</h2>
          <button onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
function Loading() {
  return (
    <div className="loading">
      <LoaderCircle className="spin" /> Loading your workspace…
    </div>
  );
}
export default function Root() {
  return (
    <BrowserRouter>
      <App />
    </BrowserRouter>
  );
}
