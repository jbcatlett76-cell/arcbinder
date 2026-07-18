import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Link } from "../components/Link";
import {
  Archive,
  BookOpenText,
  ChevronDown,
  Clock3,
  FileText,
  Grid2X2,
  HelpCircle,
  LibraryBig,
  LogOut,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  Sparkles,
  Trash2,
  X
} from "lucide-react";
import { ArcLogo } from "../components/Brand";
import { blankProject, demoProject } from "../lib/demo-data";
import { apiFetch } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import type { ArcProject } from "../lib/types";

const STORAGE_KEY = "arcbinder-projects-v1";

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, supabase, demoMode } = useAuth();
  const userName = user?.user_metadata?.display_name as string | undefined;
  const userEmail = user?.email;
  const [params] = useSearchParams();
  const [projects, setProjects] = useState<ArcProject[]>([]);
  const [query, setQuery] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newGenre, setNewGenre] = useState("Fiction");
  const [newDescription, setNewDescription] = useState("");
  const [menuProject, setMenuProject] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const response = await apiFetch("/api/projects", { cache: "no-store" });
        if (response.ok) {
          const data = await response.json();
          if (Array.isArray(data.projects) && data.projects.length) {
            setProjects(data.projects);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data.projects));
            return;
          }
          if (user) {
            const starter = blankProject("My First ArcBinder Project");
            setProjects([starter]);
            localStorage.setItem(STORAGE_KEY, JSON.stringify([starter]));
            apiFetch("/api/projects", { method: "POST", body: JSON.stringify(starter) }).catch(() => null);
            return;
          }
        }
      } catch {}

      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try { setProjects(JSON.parse(stored)); return; } catch {}
      }
      setProjects([demoProject]);
      localStorage.setItem(STORAGE_KEY, JSON.stringify([demoProject]));
    }
    load();
  }, [user]);

  useEffect(() => {
    const plan = params.get("plan");
    if (!plan || plan === "free") return;
    const url = new URL(window.location.href);
    url.searchParams.delete("plan");
    window.history.replaceState({}, "", url.toString());
    apiFetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan })
    }).then(async (response) => {
      if (response.ok) {
        const data = await response.json();
        if (data.url) window.location.href = data.url;
      }
    });
  }, [params]);

  function persist(next: ArcProject[]) {
    setProjects(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  async function createProject() {
    const project = blankProject(newTitle.trim() || "Untitled Novel");
    project.genre = newGenre;
    project.description = newDescription;
    const next = [project, ...projects];
    persist(next);
    setShowNew(false);
    setNewTitle("");
    setNewDescription("");
    apiFetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(project) }).catch(() => null);
    navigate(`/studio?project=${project.id}`);
  }

  function deleteProject(id: string) {
    const next = projects.filter((project) => project.id !== id);
    persist(next);
    setMenuProject(null);
    apiFetch(`/api/projects?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => null);
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    navigate("/");
  }

  const filtered = useMemo(() => projects.filter((project) => {
    const text = `${project.title} ${project.genre} ${project.description}`.toLowerCase();
    return text.includes(query.toLowerCase());
  }), [projects, query]);

  const words = projects.reduce((sum, project) => sum + project.chapters.reduce((s, chapter) => s + chapter.content.trim().split(/\s+/).filter(Boolean).length, 0), 0);
  const chapters = projects.reduce((sum, project) => sum + project.chapters.length, 0);
  const initials = (userName || userEmail || "Jimmy Catlett").split(/\s|@/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  return (
    <main className="app-page">
      <header className="dashboard-header">
        <ArcLogo />
        <div className="dashboard-search"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your projects" /></div>
        <button className="icon-button" title="Help"><HelpCircle size={17} /></button>
        <button className="avatar" title={userEmail || "Demo user"}>{initials}</button>
      </header>
      <div className="dashboard-layout">
        <aside className="dashboard-sidebar">
          <div className="sidebar-group">
            <div className="sidebar-label">Workspace</div>
            <button className="sidebar-link active"><Grid2X2 size={15} /> Projects</button>
            <button className="sidebar-link"><Clock3 size={15} /> Recent</button>
            <button className="sidebar-link"><Archive size={15} /> Archive</button>
          </div>
          <div className="sidebar-group">
            <div className="sidebar-label">Tools</div>
            <Link className="sidebar-link" href="/studio?module=pagebinder"><BookOpenText size={15} /> PageBinder</Link>
            <Link className="sidebar-link" href="/studio?module=chat"><Sparkles size={15} /> AI Workshop</Link>
            <button className="sidebar-link"><LibraryBig size={15} /> Series Library</button>
          </div>
          <div className="sidebar-group">
            <div className="sidebar-label">Account</div>
            <Link className="sidebar-link" href="/studio?module=settings"><Settings size={15} /> Settings</Link>
            <button className="sidebar-link" onClick={signOut}><LogOut size={15} /> Sign out</button>
          </div>
          <div className="sidebar-plan"><b>{demoMode ? "Demo workspace" : "ArcBinder account"}</b><p>{demoMode ? "Everything is stored locally in this browser." : "Manage your plan and production tools."}</p><Link href="/pricing">Compare plans →</Link></div>
        </aside>

        <section className="dashboard-main">
          <div className="dashboard-title-row">
            <div><h1>Your writing studio</h1><p>Welcome back{userName ? `, ${userName.split(" ")[0]}` : ""}. Pick up where the story left off.</p></div>
            <button className="button button-primary" onClick={() => setShowNew(true)}><Plus size={16} /> New project</button>
          </div>

          <div className="stats-row">
            <div className="stat-card"><small>Active projects</small><strong>{projects.length}</strong></div>
            <div className="stat-card"><small>Total words</small><strong>{words.toLocaleString()}</strong></div>
            <div className="stat-card"><small>Chapters</small><strong>{chapters}</strong></div>
            <div className="stat-card"><small>Writing streak</small><strong>1 day</strong></div>
          </div>

          <div className="projects-toolbar"><h2>Projects</h2><button className="toolbar-button">Last updated <ChevronDown size={13} /></button></div>
          <div className="project-grid">
            {filtered.map((project) => {
              const projectWords = project.chapters.reduce((sum, chapter) => sum + chapter.content.trim().split(/\s+/).filter(Boolean).length, 0);
              return (
                <article className="project-card" key={project.id} onClick={() => navigate(`/studio?project=${project.id}`)}>
                  <div className="project-card-top">
                    <span className="project-genre">{project.genre}</span>
                    <div style={{ position: "relative" }}>
                      <button className="icon-button" onClick={(e) => { e.stopPropagation(); setMenuProject(menuProject === project.id ? null : project.id); }}><MoreHorizontal size={15} /></button>
                      {menuProject === project.id && (
                        <div style={{ position: "absolute", right: 0, top: 38, zIndex: 4, width: 130, padding: 6, border: "1px solid #dfe2dd", borderRadius: 9, background: "white", boxShadow: "var(--shadow-small)" }}>
                          <button className="sidebar-link" onClick={(e) => { e.stopPropagation(); deleteProject(project.id); }}><Trash2 size={13} /> Delete</button>
                        </div>
                      )}
                    </div>
                  </div>
                  <h3>{project.title}</h3>
                  <div className="subtitle">{project.subtitle || "A new ArcBinder project"}</div>
                  <p className="description">{project.description || "Open the project to begin developing your manuscript."}</p>
                  <div className="project-progress"><i style={{ width: `${Math.min(100, Math.max(4, projectWords / 500))}%` }} /></div>
                  <div className="project-meta"><span>{projectWords.toLocaleString()} words</span><span>{project.chapters.length} chapters</span></div>
                </article>
              );
            })}
            <article className="project-card new-project-card" onClick={() => setShowNew(true)}><span><Plus size={22} /></span><h3>Start a new project</h3><p className="description">Novel, novella, screenplay, memoir, or nonfiction.</p></article>
          </div>
        </section>
      </div>

      {showNew && (
        <div className="modal-backdrop" onMouseDown={() => setShowNew(false)}>
          <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2>Create a new project</h2><button className="icon-button" onClick={() => setShowNew(false)}><X size={17} /></button></div>
            <div className="form-stack">
              <div className="field"><label>Project title</label><input autoFocus value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Untitled Novel" /></div>
              <div className="field"><label>Type or genre</label><select value={newGenre} onChange={(e) => setNewGenre(e.target.value)}><option>Fiction</option><option>Historical Fiction</option><option>Science Fiction</option><option>Fantasy</option><option>Mystery</option><option>Thriller</option><option>Romance</option><option>Horror</option><option>Memoir</option><option>Nonfiction</option><option>Screenplay</option></select></div>
              <div className="field"><label>Premise or description</label><textarea value={newDescription} onChange={(e) => setNewDescription(e.target.value)} placeholder="What is this project about?" /></div>
            </div>
            <div className="modal-actions"><button className="button button-secondary" onClick={() => setShowNew(false)}>Cancel</button><button className="button button-primary" onClick={createProject}><FileText size={15} /> Create project</button></div>
          </div>
        </div>
      )}
    </main>
  );
}
