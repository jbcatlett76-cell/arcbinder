import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Link } from "../components/Link";
import {
  AlignCenter,
  ArrowLeft,
  Bold,
  BookOpenText,
  Check,
  CircleHelp,
  Cloud,
  Download,
  FileDown,
  FolderKanban,
  Globe2,
  Highlighter,
  Italic,
  KeyRound,
  LibraryBig,
  MapPin,
  Network,
  PenLine,
  Plus,
  Printer,
  Redo2,
  RefreshCw,
  ScanSearch,
  Send,
  Settings,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
  UserRound,
  WandSparkles,
  X
} from "lucide-react";
import { ArcLogo } from "../components/Brand";
import { blankProject, demoProject } from "../lib/demo-data";
import type { ArcProject, Chapter, CodexEntry, Scene } from "../lib/types";
import { apiFetch } from "../lib/supabase";
import { useAuth } from "../lib/auth";

const STORAGE_KEY = "arcbinder-projects-v1";
type ModuleName = "write" | "plan" | "codex" | "chat" | "review" | "pagebinder" | "settings";
type ChatMessage = { role: "user" | "assistant"; content: string; notice?: string };

type ProviderConnection = { provider: string; model: string; base_url?: string | null };

const providerDefaults: Record<string, { name: string; model: string; baseUrl?: string }> = {
  openai: { name: "OpenAI", model: "gpt-5-mini" },
  anthropic: { name: "Anthropic", model: "claude-sonnet-4-5" },
  google: { name: "Google Gemini", model: "gemini-2.5-pro" },
  openrouter: { name: "OpenRouter", model: "anthropic/claude-sonnet-4", baseUrl: "https://openrouter.ai/api/v1/chat/completions" },
  custom: { name: "Custom API", model: "your-model", baseUrl: "https://example.com/v1/chat/completions" }
};

function countWords(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function projectText(project: ArcProject) {
  return project.chapters.map((chapter) => `${chapter.title}\n\n${chapter.content}`).join("\n\n");
}

function chapterSegments(source: string) {
  const lines = source.replace(/\r/g, "").split("\n");
  const heading = /^(chapter\s+(?:\d+|[ivxlcdm]+|one|two|three|four|five|six|seven|eight|nine|ten)\b.*|prologue\b.*|epilogue\b.*|part\s+(?:\d+|[ivxlcdm]+|one|two|three|four|five)\b.*)$/i;
  const segments: Array<{ title: string; body: string }> = [];
  let title = "Manuscript";
  let body: string[] = [];
  for (const line of lines) {
    if (heading.test(line.trim())) {
      if (body.join("\n").trim() || segments.length) segments.push({ title, body: body.join("\n").trim() });
      title = line.trim();
      body = [];
    } else body.push(line);
  }
  if (body.join("\n").trim() || !segments.length) segments.push({ title, body: body.join("\n").trim() });
  return segments;
}

export default function Studio() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const initialModule = params.get("module") as ModuleName | null;
  const [module, setModule] = useState<ModuleName>(initialModule && ["write", "plan", "codex", "chat", "review", "pagebinder", "settings"].includes(initialModule) ? initialModule : "write");
  const [project, setProject] = useState<ArcProject | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [selectedChapterId, setSelectedChapterId] = useState("");
  const [selectedCodexId, setSelectedCodexId] = useState("");
  const [codexQuery, setCodexQuery] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [prompt, setPrompt] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [provider, setProvider] = useState("openai");
  const [connections, setConnections] = useState<ProviderConnection[]>([]);
  const [providerModal, setProviderModal] = useState<string | null>(null);
  const [providerKey, setProviderKey] = useState("");
  const [providerModel, setProviderModel] = useState("");
  const [providerBaseUrl, setProviderBaseUrl] = useState("");
  const [providerMessage, setProviderMessage] = useState("");
  const [source, setSource] = useState("");
  const [sourceHistory, setSourceHistory] = useState<string[]>([]);
  const [redoHistory, setRedoHistory] = useState<string[]>([]);
  const [pageSize, setPageSize] = useState("6 × 9 in");
  const [bodyFont, setBodyFont] = useState("Georgia");
  const [contextTab, setContextTab] = useState<"notes" | "codex">("notes");
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let projects: ArcProject[] = [];
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try { projects = JSON.parse(stored); } catch {}
    }
    if (!projects.length) projects = [demoProject];
    const requested = params.get("project");
    const selected = projects.find((item) => item.id === requested) || projects[0] || blankProject();
    setProject(selected);
    setSelectedChapterId(selected.chapters[0]?.id || "");
    setSelectedCodexId(selected.codex[0]?.id || "");
    setSource(projectText(selected));
    setLoaded(true);
  }, [params]);

  useEffect(() => {
    if (!loaded || !project) return;
    const stored = localStorage.getItem(STORAGE_KEY);
    let projects: ArcProject[] = [];
    if (stored) {
      try { projects = JSON.parse(stored); } catch {}
    }
    const index = projects.findIndex((item) => item.id === project.id);
    if (index >= 0) projects[index] = project;
    else projects.unshift(project);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    const timer = window.setTimeout(() => {
      apiFetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(project) }).catch(() => null);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [project, loaded]);

  useEffect(() => {
    apiFetch("/api/keys").then((response) => response.json()).then((data) => setConnections(data.providers || [])).catch(() => null);
  }, []);

  const selectedChapter = project?.chapters.find((chapter) => chapter.id === selectedChapterId) || project?.chapters[0];
  const selectedCodex = project?.codex.find((entry) => entry.id === selectedCodexId) || project?.codex[0];

  const updateProject = useCallback((updater: (project: ArcProject) => ArcProject) => {
    setProject((current) => current ? { ...updater(current), updatedAt: new Date().toISOString() } : current);
  }, []);

  function updateChapter(patch: Partial<Chapter>) {
    if (!selectedChapter) return;
    updateProject((current) => ({ ...current, chapters: current.chapters.map((chapter) => chapter.id === selectedChapter.id ? { ...chapter, ...patch } : chapter) }));
  }

  function addChapter() {
    const chapter: Chapter = { id: crypto.randomUUID(), title: `Chapter ${(project?.chapters.length || 0) + 1}`, content: "", summary: "", status: "idea" };
    updateProject((current) => ({ ...current, chapters: [...current.chapters, chapter] }));
    setSelectedChapterId(chapter.id);
    setModule("write");
  }

  function deleteChapter() {
    if (!project || !selectedChapter || project.chapters.length < 2) return;
    const remaining = project.chapters.filter((chapter) => chapter.id !== selectedChapter.id);
    updateProject((current) => ({ ...current, chapters: remaining }));
    setSelectedChapterId(remaining[0].id);
  }

  function addScene(status: Scene["status"] = "idea") {
    if (!project) return;
    const scene: Scene = { id: crypto.randomUUID(), title: "New scene", chapterId: selectedChapterId || project.chapters[0]?.id || "", pov: "Unassigned", status, synopsis: "Add the purpose, conflict, and outcome of this scene." };
    updateProject((current) => ({ ...current, scenes: [...current.scenes, scene] }));
  }

  function addCodex() {
    const entry: CodexEntry = { id: crypto.randomUUID(), name: "New entry", type: "character", aliases: [], description: "", notes: "" };
    updateProject((current) => ({ ...current, codex: [...current.codex, entry] }));
    setSelectedCodexId(entry.id);
  }

  function updateCodex(patch: Partial<CodexEntry>) {
    if (!selectedCodex) return;
    updateProject((current) => ({ ...current, codex: current.codex.map((entry) => entry.id === selectedCodex.id ? { ...entry, ...patch } : entry) }));
  }

  function selectModule(next: ModuleName) {
    setModule(next);
    const url = new URL(window.location.href);
    url.searchParams.set("module", next);
    window.history.replaceState({}, "", url.toString());
    if (next === "pagebinder" && project && !source.trim()) setSource(projectText(project));
  }

  async function sendPrompt(text = prompt) {
    const clean = text.trim();
    if (!clean || !project || chatLoading) return;
    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: clean }];
    setMessages(nextMessages);
    setPrompt("");
    setChatLoading(true);
    try {
      const context = JSON.stringify({ title: project.title, description: project.description, chapters: project.chapters, codex: project.codex, scenes: project.scenes });
      if (!user && params.get("demo") === "true") {
        const demoText = `For ${project.title}, keep the revision grounded in the viewpoint character's immediate goal. Strengthen one concrete sensory detail, raise the consequence of the scene choice, and then check the change against the Codex for continuity.\n\nThis is ArcBinder's interactive demo response. Sign in and connect your preferred AI provider for live generation.`;
        setMessages((current) => [...current, { role: "assistant", content: demoText, notice: "Interactive demo" }]);
        return;
      }
      const response = await apiFetch("/api/ai/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider, messages: nextMessages.map(({ role, content }) => ({ role, content })), context }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "AI request failed.");
      setMessages((current) => [...current, { role: "assistant", content: data.text || "No response was returned.", notice: data.notice }]);
    } catch (error) {
      setMessages((current) => [...current, { role: "assistant", content: error instanceof Error ? error.message : "The AI request failed." }]);
    } finally { setChatLoading(false); }
  }

  function openProvider(key: string) {
    const defaults = providerDefaults[key];
    setProviderModal(key);
    setProviderKey("");
    setProviderModel(connections.find((item) => item.provider === key)?.model || defaults.model);
    setProviderBaseUrl(connections.find((item) => item.provider === key)?.base_url || defaults.baseUrl || "");
    setProviderMessage("");
  }

  async function saveProvider() {
    if (!providerModal) return;
    setProviderMessage("Saving…");
    const response = await apiFetch("/api/keys", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider: providerModal, apiKey: providerKey, model: providerModel, baseUrl: providerBaseUrl || undefined }) });
    const data = await response.json();
    if (!response.ok) { setProviderMessage(data.error || "Could not save provider."); return; }
    setConnections((current) => [...current.filter((item) => item.provider !== providerModal), { provider: providerModal, model: providerModel, base_url: providerBaseUrl }]);
    setProviderMessage("Connected successfully.");
    window.setTimeout(() => setProviderModal(null), 700);
  }

  async function openBilling() {
    const response = await apiFetch("/api/stripe/portal", { method: "POST" });
    const data = await response.json();
    if (data.url) window.location.href = data.url;
    else navigate("/pricing");
  }

  function changeSource(value: string) {
    setSourceHistory((history) => [...history.slice(-30), source]);
    setRedoHistory([]);
    setSource(value);
  }

  function undoSource() {
    const previous = sourceHistory.at(-1);
    if (previous === undefined) return;
    setRedoHistory((history) => [source, ...history]);
    setSourceHistory((history) => history.slice(0, -1));
    setSource(previous);
  }

  function redoSource() {
    const next = redoHistory[0];
    if (next === undefined) return;
    setSourceHistory((history) => [...history, source]);
    setRedoHistory((history) => history.slice(1));
    setSource(next);
  }

  function exportHtml() {
    const segments = chapterSegments(source);
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${project?.title || "Book"}</title><style>body{max-width:6.5in;margin:0 auto;padding:.75in;font-family:${bodyFont},serif;line-height:1.65}h1,h2{text-align:center;page-break-before:always}h1{page-break-before:auto}p{text-indent:1.5em;margin:0 0 .25em}.toc p{text-indent:0}</style></head><body><h1>${project?.title || "Untitled Book"}</h1><section class="toc"><h2>Contents</h2>${segments.map((segment) => `<p>${segment.title}</p>`).join("")}</section>${segments.map((segment) => `<section><h2>${segment.title}</h2>${segment.body.split(/\n\s*\n/).filter(Boolean).map((paragraph) => `<p>${paragraph.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}</p>`).join("")}</section>`).join("")}</body></html>`;
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${(project?.title || "arcbinder-book").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.html`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function importFile(file?: File) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => changeSource(String(reader.result || ""));
    reader.readAsText(file);
  }

  const manuscript = project ? project.chapters.map((chapter) => chapter.content).join("\n") : "";
  const review = useMemo(() => {
    const words = manuscript.toLowerCase().match(/[a-z’']+/g) || [];
    const sentences = manuscript.split(/[.!?]+/).filter((sentence) => sentence.trim()).length;
    const adverbs = words.filter((word) => word.endsWith("ly")).length;
    const stop = new Set(["the","and","that","with","this","from","have","were","was","his","her","she","him","for","but","not","you","your","they","their","had","into","out","all","are","one","then","when","what"]);
    const frequencies = new Map<string, number>();
    words.forEach((word) => { if (word.length > 3 && !stop.has(word)) frequencies.set(word, (frequencies.get(word) || 0) + 1); });
    const repeated = [...frequencies.entries()].sort((a,b) => b[1] - a[1]).slice(0, 6);
    return { words: words.length, sentences, adverbs, reading: Math.max(1, Math.ceil(words.length / 230)), repeated };
  }, [manuscript]);

  const segments = useMemo(() => chapterSegments(source), [source]);
  const filteredCodex = project?.codex.filter((entry) => `${entry.name} ${entry.type} ${entry.description}`.toLowerCase().includes(codexQuery.toLowerCase())) || [];

  if (!project) return <main className="studio-page"><div className="empty-state">Loading ArcBinder…</div></main>;

  return (
    <main className="studio-page">
      <header className="studio-topbar">
        <ArcLogo compact />
        <div className="project-breadcrumb"><Link href="/dashboard"><ArrowLeft size={13} /> Projects</Link><span>/</span><b>{project.title}</b></div>
        <div className="topbar-spacer" />
        <div className="sync-status"><Cloud size={13} /> Autosaved</div>
        <button className="toolbar-button"><CircleHelp size={15} /></button>
        <button className="button button-primary button-small" onClick={() => selectModule("pagebinder")}><BookOpenText size={14} /> Bind book</button>
      </header>

      <div className="studio-body">
        <nav className="studio-rail" aria-label="Studio modules">
          {[
            ["write", PenLine, "Write"], ["plan", FolderKanban, "Plan"], ["codex", LibraryBig, "Codex"], ["chat", Sparkles, "AI Chat"], ["review", ScanSearch, "Review"], ["pagebinder", BookOpenText, "PageBinder"]
          ].map(([key, Icon, label]) => {
            const ModuleIcon = Icon as typeof PenLine;
            return <button key={String(key)} className={`rail-button ${module === key ? "active" : ""}`} onClick={() => selectModule(key as ModuleName)}><ModuleIcon /><span>{String(label)}</span></button>;
          })}
          <div className="rail-bottom"><button className={`rail-button ${module === "settings" ? "active" : ""}`} onClick={() => selectModule("settings")}><Settings /><span>Settings</span></button></div>
        </nav>

        <aside className="studio-tree">
          <div className="tree-header"><small>PROJECT</small><h2>{project.title}</h2></div>
          <div className="tree-section">
            <div className="tree-section-title"><span>Manuscript</span><button onClick={addChapter}><Plus size={13} /></button></div>
            {project.chapters.map((chapter) => (
              <button className={`chapter-item ${chapter.id === selectedChapter?.id ? "active" : ""}`} key={chapter.id} onClick={() => { setSelectedChapterId(chapter.id); selectModule("write"); }}>
                <b>{chapter.title}</b><i className={`chapter-status ${chapter.status}`} /><small>{countWords(chapter.content)} words</small>
              </button>
            ))}
          </div>
          <div className="tree-section">
            <div className="tree-section-title"><span>Story elements</span><button onClick={addCodex}><Plus size={13} /></button></div>
            {(["character", "location", "lore", "research"] as const).map((type) => {
              const count = project.codex.filter((entry) => entry.type === type).length;
              return <button className="chapter-item" key={type} onClick={() => selectModule("codex")}><b style={{ textTransform: "capitalize" }}>{type}s</b><small>{count} entries</small></button>;
            })}
          </div>
        </aside>

        <section className="studio-content">
          {module === "write" && selectedChapter && (
            <div className="module-layout">
              <div className="module-toolbar">
                <span className="toolbar-title">Manuscript editor</span>
                <button className="toolbar-button"><Undo2 size={14} /></button><button className="toolbar-button"><Redo2 size={14} /></button><span className="toolbar-separator" />
                <button className="toolbar-button"><Bold size={14} /></button><button className="toolbar-button"><Italic size={14} /></button><button className="toolbar-button"><Highlighter size={14} /></button><button className="toolbar-button"><AlignCenter size={14} /></button>
                <span className="toolbar-separator" /><button className="toolbar-button" onClick={() => selectModule("chat")}><Sparkles size={14} /> Ask Arc</button><button className="toolbar-button" onClick={deleteChapter} title="Delete chapter"><Trash2 size={14} /></button>
              </div>
              <div className="editor-layout">
                <div className="editor-scroll">
                  <input className="chapter-heading-input" value={selectedChapter.title} onChange={(e) => updateChapter({ title: e.target.value })} />
                  <div className="editor-meta"><span>{countWords(selectedChapter.content).toLocaleString()} words</span><span>·</span><select value={selectedChapter.status} onChange={(e) => updateChapter({ status: e.target.value as Chapter["status"] })} style={{ border: 0, background: "transparent", color: "inherit" }}><option value="idea">Idea</option><option value="draft">Draft</option><option value="revision">Revision</option><option value="final">Final</option></select></div>
                  <textarea className="manuscript-editor" value={selectedChapter.content} onChange={(e) => updateChapter({ content: e.target.value })} placeholder="Begin writing…" spellCheck />
                </div>
                <aside className="context-panel">
                  <div className="context-tabs"><button className={contextTab === "notes" ? "active" : ""} onClick={() => setContextTab("notes")}>Scene notes</button><button className={contextTab === "codex" ? "active" : ""} onClick={() => setContextTab("codex")}>Linked Codex</button></div>
                  <div className="context-body">
                    {contextTab === "notes" ? <>
                      <div className="context-section"><h4>Chapter summary</h4><div className="context-card"><textarea value={selectedChapter.summary} onChange={(e) => updateChapter({ summary: e.target.value })} placeholder="What changes in this chapter?" /></div></div>
                      <div className="context-section"><h4>Scene cards</h4>{project.scenes.filter((scene) => scene.chapterId === selectedChapter.id).map((scene) => <div className="context-card" style={{ marginBottom: 7 }} key={scene.id}><b style={{ fontSize: 10 }}>{scene.title}</b><p style={{ marginTop: 5 }}>{scene.synopsis}</p></div>)}<button className="toolbar-button" onClick={() => addScene()}><Plus size={13} /> Add scene</button></div>
                    </> : <>
                      <div className="context-section"><h4>Available context</h4><div className="tag-list">{project.codex.map((entry) => <span className="tag" key={entry.id}>{entry.name}</span>)}</div></div>
                      <div className="context-section"><h4>Smart matches</h4>{project.codex.filter((entry) => selectedChapter.content.toLowerCase().includes(entry.name.toLowerCase()) || entry.aliases.some((alias) => selectedChapter.content.toLowerCase().includes(alias.toLowerCase()))).map((entry) => <div className="context-card" style={{ marginBottom: 7 }} key={entry.id}><b style={{ fontSize: 10 }}>{entry.name}</b><p style={{ marginTop: 5 }}>{entry.description}</p></div>)}</div>
                    </>}
                  </div>
                </aside>
              </div>
            </div>
          )}

          {module === "plan" && (
            <div className="board-scroll">
              <div className="module-heading"><div><h1>Story board</h1><p>Move the book from idea to finished scenes while keeping chapters and point of view visible.</p></div><button className="button button-primary" onClick={() => addScene()}><Plus size={15} /> Add scene</button></div>
              <div className="board-columns">
                {(["idea", "draft", "revision", "final"] as Scene["status"][]).map((status) => (
                  <div className="board-column" key={status}>
                    <div className="board-column-header"><span>{status}</span><span>{project.scenes.filter((scene) => scene.status === status).length}</span></div>
                    {project.scenes.filter((scene) => scene.status === status).map((scene) => <article className="scene-card" key={scene.id}><h3>{scene.title}</h3><p>{scene.synopsis}</p><footer><span>{scene.pov}</span><span>{project.chapters.find((chapter) => chapter.id === scene.chapterId)?.title || "Unassigned"}</span></footer></article>)}
                    <button className="toolbar-button" style={{ width: "100%" }} onClick={() => addScene(status)}><Plus size={13} /> Add to {status}</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {module === "codex" && (
            <div className="codex-scroll">
              <div className="module-heading"><div><h1>Codex</h1><p>Your characters, locations, lore, objects, research, aliases, and story rules.</p></div><button className="button button-primary" onClick={addCodex}><Plus size={15} /> New entry</button></div>
              <div className="codex-layout">
                <div className="codex-list">
                  <div className="codex-search"><input value={codexQuery} onChange={(e) => setCodexQuery(e.target.value)} placeholder="Search Codex" /></div>
                  {filteredCodex.map((entry) => {
                    const Icon = entry.type === "character" ? UserRound : entry.type === "location" ? MapPin : entry.type === "research" ? Globe2 : Network;
                    return <button className={`codex-item ${entry.id === selectedCodex?.id ? "active" : ""}`} key={entry.id} onClick={() => setSelectedCodexId(entry.id)}><span className="codex-icon"><Icon size={16} /></span><span><b>{entry.name}</b><small>{entry.type}</small></span></button>;
                  })}
                </div>
                {selectedCodex ? <div className="codex-detail">
                  <input className="chapter-heading-input" style={{ fontSize: 27 }} value={selectedCodex.name} onChange={(e) => updateCodex({ name: e.target.value })} />
                  <select className="codex-type" value={selectedCodex.type} onChange={(e) => updateCodex({ type: e.target.value as CodexEntry["type"] })}><option value="character">Character</option><option value="location">Location</option><option value="object">Object</option><option value="lore">Lore</option><option value="research">Research</option></select>
                  <div className="field"><label>Aliases and alternate names</label><input value={selectedCodex.aliases.join(", ")} onChange={(e) => updateCodex({ aliases: e.target.value.split(",").map((value) => value.trim()).filter(Boolean) })} placeholder="Comma separated" /></div>
                  <div className="field"><label>Description supplied to AI context</label><textarea value={selectedCodex.description} onChange={(e) => updateCodex({ description: e.target.value })} placeholder="The stable facts ArcBinder should know…" /></div>
                  <div className="field"><label>Private planning notes</label><textarea value={selectedCodex.notes} onChange={(e) => updateCodex({ notes: e.target.value })} placeholder="Development notes, secrets, future changes…" /></div>
                </div> : <div className="empty-state">Create a Codex entry to begin.</div>}
              </div>
            </div>
          )}

          {module === "chat" && (
            <div className="chat-layout">
              <aside className="chat-history"><button className="button button-secondary" onClick={() => setMessages([])}><Plus size={14} /> New conversation</button><div className="chat-thread-item active"><b>Project conversation</b><small>{messages.length ? `${messages.length} messages` : "New"}</small></div></aside>
              <div className="chat-main">
                <div className="chat-messages">
                  {!messages.length ? <div className="chat-empty"><div className="chat-empty-inner"><div className="chat-empty-icon"><Sparkles size={26} /></div><h2>Work with your story, not around it.</h2><p>Arc Assistant can receive the current manuscript, Codex, scenes, and project premise as structured context.</p><div className="prompt-chips">{["Review the opening for tension", "Find possible continuity problems", "Interview the main character", "Suggest three stronger scene turns"].map((text) => <button className="prompt-chip" key={text} onClick={() => sendPrompt(text)}>{text}</button>)}</div></div></div> : messages.map((message, index) => <div className={`message ${message.role}`} key={index}><div className="message-bubble">{message.content}</div><div className="message-meta">{message.role === "assistant" ? `${providerDefaults[provider]?.name || provider}${message.notice ? ` · ${message.notice}` : ""}` : "You"}</div></div>)}
                  {chatLoading && <div className="message assistant"><div className="message-bubble">Thinking through the selected story context…</div></div>}
                </div>
                <div className="chat-composer"><div className="composer-box"><textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendPrompt(); } }} placeholder="Ask about the plot, rewrite a passage, test continuity, or explore a character…" /><div className="composer-footer"><select value={provider} onChange={(e) => setProvider(e.target.value)}>{Object.entries(providerDefaults).map(([key, value]) => <option value={key} key={key}>{value.name}</option>)}</select><select><option>Whole project context</option><option>Current chapter only</option><option>Codex only</option></select><button className="button button-primary" onClick={() => sendPrompt()} disabled={chatLoading}><Send size={13} /> Send</button></div></div></div>
              </div>
              <aside className="chat-context"><h3>Included context</h3><label className="context-toggle"><input type="checkbox" defaultChecked /> Project premise</label><label className="context-toggle"><input type="checkbox" defaultChecked /> Current chapter</label><label className="context-toggle"><input type="checkbox" defaultChecked /> {project.codex.length} Codex entries</label><label className="context-toggle"><input type="checkbox" defaultChecked /> {project.scenes.length} scene cards</label><label className="context-toggle"><input type="checkbox" /> Entire manuscript</label></aside>
            </div>
          )}

          {module === "review" && (
            <div className="review-scroll">
              <div className="module-heading"><div><h1>Manuscript review</h1><p>Immediate local statistics plus deeper AI-assisted analysis when a provider is connected.</p></div><button className="button button-primary" onClick={() => { selectModule("chat"); setPrompt("Perform a developmental review of this manuscript. Focus on continuity, pacing, character motivation, open plot threads, repetition, and concrete revision priorities."); }}><WandSparkles size={15} /> Run deep review</button></div>
              <div className="review-grid"><div className="review-score"><small>Total words</small><strong>{review.words.toLocaleString()}</strong></div><div className="review-score"><small>Sentences</small><strong>{review.sentences.toLocaleString()}</strong></div><div className="review-score"><small>Adverbs</small><strong>{review.adverbs.toLocaleString()}</strong></div><div className="review-score"><small>Reading time</small><strong>{review.reading}m</strong></div></div>
              <div className="review-content-grid">
                <div className="review-card"><h3>Revision checks</h3>{[
                  ["Chapter coverage", project.chapters.some((chapter) => !chapter.content.trim()) ? "One or more chapters are still empty or in outline form." : "Every chapter contains manuscript text."],
                  ["Codex coverage", project.codex.length < 3 ? "Add core characters and locations so AI reviews have stable facts." : `${project.codex.length} entries are available for continuity context.`],
                  ["Scene structure", project.scenes.length < project.chapters.length ? "Several chapters do not yet have scene cards." : "Scene planning covers the current chapter count."],
                  ["Adverb density", review.words ? `${((review.adverbs / review.words) * 100).toFixed(1)}% of words end in “-ly.” Review only where the verb can carry more weight.` : "Add manuscript text to calculate style signals."]
                ].map(([title, text]) => <div className="finding" key={title}><span className="finding-icon"><Check size={14} /></span><div><b>{title}</b><p>{text}</p></div></div>)}</div>
                <div className="review-card"><h3>Most repeated words</h3><div className="word-frequency">{review.repeated.length ? review.repeated.map(([word, count], index) => <div className="word-row" key={word}><span>{word}</span><div className="word-bar"><i style={{ width: `${Math.max(10, 100 - index * 13)}%` }} /></div><b>{count}</b></div>) : <p style={{ color: "var(--muted)", fontSize: 10 }}>Add more manuscript text to calculate repetition.</p>}</div></div>
              </div>
            </div>
          )}

          {module === "pagebinder" && (
            <div className="pagebinder-scroll">
              <div className="module-heading"><div><h1>PageBinder</h1><p>Detect chapters, generate a table of contents, preview the interior, print to PDF, or export clean HTML.</p></div><div style={{ display: "flex", gap: 7 }}><button className="button button-secondary" onClick={() => fileInput.current?.click()}><Upload size={14} /> Import text</button><button className="button button-primary" onClick={exportHtml}><FileDown size={14} /> Export</button><input ref={fileInput} hidden type="file" accept=".txt,.md,.html" onChange={(e) => importFile(e.target.files?.[0])} /></div></div>
              <div className="pagebinder-layout">
                <div className="pagebinder-card">
                  <div className="pagebinder-card-header"><h3>Manuscript setup</h3><p>PageBinder automatically detects common chapter headings and builds the contents list.</p></div>
                  <div className="pagebinder-controls">
                    <div className="module-toolbar" style={{ margin: "-5px -5px 12px", border: 0, padding: 0 }}><button className="toolbar-button" onClick={undoSource} disabled={!sourceHistory.length}><Undo2 size={14} /></button><button className="toolbar-button" onClick={redoSource} disabled={!redoHistory.length}><Redo2 size={14} /></button><button className="toolbar-button" onClick={() => setSource(projectText(project))}><RefreshCw size={14} /> Reload project</button></div>
                    <div className="field"><label>Book title</label><input value={project.title} onChange={(e) => updateProject((current) => ({ ...current, title: e.target.value }))} /></div>
                    <div className="field"><label>Trim size</label><select value={pageSize} onChange={(e) => setPageSize(e.target.value)}><option>5 × 8 in</option><option>5.5 × 8.5 in</option><option>6 × 9 in</option><option>8.5 × 11 in</option></select></div>
                    <div className="field"><label>Body typeface</label><select value={bodyFont} onChange={(e) => setBodyFont(e.target.value)}><option>Georgia</option><option>Garamond</option><option>Times New Roman</option><option>Palatino</option></select></div>
                    <div className="field"><label>Manuscript source</label><textarea style={{ minHeight: 230, fontFamily: "Georgia, serif", lineHeight: 1.55 }} value={source} onChange={(e) => changeSource(e.target.value)} /></div>
                    <div className="pagebinder-actions"><button className="button button-secondary" onClick={() => window.print()}><Printer size={14} /> Print / PDF</button><button className="button button-secondary" onClick={exportHtml}><Download size={14} /> Download HTML</button></div>
                    <div className="chapter-detection">{segments.map((segment, index) => <div className="detected-chapter" key={`${segment.title}-${index}`}><b>{segment.title}</b><span style={{ float: "right", color: "#8b948d" }}>{countWords(segment.body)} words</span></div>)}</div>
                  </div>
                </div>
                <div className="pagebinder-card"><div className="book-preview-wrap"><article className="book-page" style={{ fontFamily: `${bodyFont}, serif` }}><h1>{project.title}</h1><div className="toc-list"><h2 style={{ breakBefore: "auto" }}>Contents</h2>{segments.map((segment, index) => <div className="toc-line" key={`${segment.title}-toc`}><span>{segment.title}</span><i /><b>{index + 1}</b></div>)}</div>{segments.map((segment, index) => <section key={`${segment.title}-body-${index}`}><h2>{segment.title}</h2>{segment.body.split(/\n\s*\n/).filter(Boolean).map((paragraph, pIndex) => <p key={pIndex}>{paragraph}</p>)}</section>)}</article></div></div>
              </div>
            </div>
          )}

          {module === "settings" && (
            <div className="settings-scroll">
              <div className="module-heading"><div><h1>Settings</h1><p>Connect private AI providers, manage billing, and control the ArcBinder workspace.</p></div></div>
              <div className="settings-grid">
                <div className="settings-card plan-card"><h3>ArcBinder Free</h3><p>Two active projects, core Codex tools, local analysis, and PageBinder formatting. Upgrade to unlock unlimited projects and commercial cloud features.</p><button className="button" onClick={openBilling}>Manage plan</button></div>
                <div className="settings-card"><h3>AI provider connections</h3>{Object.entries(providerDefaults).map(([key, value]) => { const connection = connections.find((item) => item.provider === key); return <div className="provider-row" key={key}><span className="provider-logo">{value.name.slice(0, 2).toUpperCase()}</span><div><b>{value.name}</b><small>{connection ? connection.model : "Bring your own API key"}</small></div><button className={`status-pill ${connection ? "connected" : ""}`} onClick={() => openProvider(key)}>{connection ? "Connected" : "Connect"}</button></div>; })}</div>
                <div className="settings-card"><h3>Project defaults</h3><div className="field"><label>Default writing language</label><select><option>English (United States)</option><option>English (United Kingdom)</option></select></div><div className="field" style={{ marginTop: 14 }}><label>Daily writing goal</label><input type="number" defaultValue={1000} /></div></div>
                <div className="settings-card"><h3>Data and privacy</h3><p style={{ color: "var(--muted)", fontSize: 10, lineHeight: 1.6 }}>API keys are encrypted before database storage and are only decrypted on the server when making a provider request. Manuscripts remain exportable.</p><div style={{ display: "flex", gap: 8, marginTop: 15 }}><button className="button button-secondary"><Download size={14} /> Export project data</button><button className="button button-danger"><Trash2 size={14} /> Delete account</button></div></div>
              </div>
            </div>
          )}
        </section>
      </div>

      {providerModal && (
        <div className="modal-backdrop" onMouseDown={() => setProviderModal(null)}>
          <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2>Connect {providerDefaults[providerModal].name}</h2><button className="icon-button" onClick={() => setProviderModal(null)}><X size={16} /></button></div>
            <div className="form-stack">
              <div className="field"><label>API key</label><input type="password" value={providerKey} onChange={(e) => setProviderKey(e.target.value)} placeholder="Stored with server-side encryption" /></div>
              <div className="field"><label>Default model</label><input value={providerModel} onChange={(e) => setProviderModel(e.target.value)} /></div>
              {(providerModal === "custom" || providerModal === "openrouter") && <div className="field"><label>Chat completions endpoint</label><input value={providerBaseUrl} onChange={(e) => setProviderBaseUrl(e.target.value)} /></div>}
              {providerMessage && <div className={`auth-message ${providerMessage.includes("success") ? "success" : providerMessage.includes("Saving") ? "success" : "error"}`}>{providerMessage}</div>}
            </div>
            <div className="modal-actions"><button className="button button-secondary" onClick={() => setProviderModal(null)}>Cancel</button><button className="button button-primary" onClick={saveProvider}><KeyRound size={14} /> Save connection</button></div>
          </div>
        </div>
      )}
    </main>
  );
}
