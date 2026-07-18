import { Link } from "../components/Link";
import {
  ArrowRight,
  BookOpenText,
  BrainCircuit,
  Check,
  Feather,
  FileOutput,
  LibraryBig,
  LockKeyhole,
  Network,
  Quote,
  Sparkles,
  WandSparkles
} from "lucide-react";
import { ArcLogo } from "../components/Brand";

const features = [
  {
    icon: Feather,
    title: "Write without friction",
    text: "A focused manuscript editor with chapters, scenes, notes, goals, autosave, and version history."
  },
  {
    icon: Network,
    title: "Build a living story bible",
    text: "Connect characters, locations, objects, lore, timelines, research, aliases, and relationships."
  },
  {
    icon: BrainCircuit,
    title: "Choose your own AI",
    text: "Bring your own API keys and work with the model that best fits each task, budget, and project."
  },
  {
    icon: WandSparkles,
    title: "Review the whole manuscript",
    text: "Analyze continuity, pacing, character voice, repetition, plot threads, and structural weaknesses."
  },
  {
    icon: FileOutput,
    title: "Finish inside PageBinder",
    text: "Move directly from the draft to chapter detection, table of contents, print layout, and export."
  },
  {
    icon: LockKeyhole,
    title: "Your work stays yours",
    text: "Private projects, encrypted provider credentials, secure accounts, and exportable manuscript data."
  }
];

const plans = [
  {
    name: "Free",
    price: "$0",
    description: "Start writing and keep PageBinder free.",
    features: ["2 active projects", "Core manuscript editor", "Basic Codex", "PageBinder formatting"],
    cta: "Create free account",
    href: "/login?mode=signup"
  },
  {
    name: "Writer",
    price: "$9",
    description: "For authors building and finishing books.",
    features: ["Unlimited projects", "Full Codex and planning", "BYOK AI tools", "Cloud sync and exports"],
    cta: "Start Writer",
    href: "/login?mode=signup&plan=writer",
    featured: true
  },
  {
    name: "Studio",
    price: "$19",
    description: "Advanced analysis for serious production.",
    features: ["Everything in Writer", "Full-manuscript review", "Series management", "Version history and snapshots"],
    cta: "Start Studio",
    href: "/login?mode=signup&plan=studio"
  }
];

export default function Home() {
  return (
    <main className="marketing-page">
      <header className="site-header shell">
        <ArcLogo />
        <nav className="site-nav" aria-label="Main navigation">
          <a href="#features">Features</a>
          <a href="#workflow">Workflow</a>
          <Link href="/pricing">Pricing</Link>
        </nav>
        <div className="header-actions">
          <Link className="button button-ghost" href="/login">Sign in</Link>
          <Link className="button button-primary button-small" href="/login?mode=signup">Start writing</Link>
        </div>
      </header>

      <section className="hero shell">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={15} /> A complete studio for authors</div>
          <h1>Plan the world.<br /><em>Write the story.</em><br />Bind the book.</h1>
          <p>
            ArcBinder brings drafting, story planning, worldbuilding, AI collaboration,
            revision, and professional formatting into one calm, connected workspace.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary button-large" href="/login?mode=signup">
              Start writing free <ArrowRight size={18} />
            </Link>
            <Link className="button button-secondary button-large" href="/studio?demo=true">
              Open interactive demo
            </Link>
          </div>
          <div className="trust-line">
            <span><Check size={15} /> No credit card required</span>
            <span><Check size={15} /> PageBinder stays free</span>
            <span><Check size={15} /> Bring your own AI</span>
          </div>
        </div>

        <div className="hero-visual" aria-label="ArcBinder writing studio preview">
          <div className="app-preview">
            <div className="preview-topbar">
              <div className="preview-dots"><i /><i /><i /></div>
              <span>The Lantern at Blackwater</span>
              <button>Share</button>
            </div>
            <div className="preview-body">
              <aside className="preview-sidebar">
                <div className="mini-brand"><span>AB</span></div>
                {["Write", "Plan", "Codex", "Chat", "Review"].map((item, i) => (
                  <div className={`preview-nav ${i === 0 ? "active" : ""}`} key={item}>
                    <b>{item.slice(0, 1)}</b><span>{item}</span>
                  </div>
                ))}
              </aside>
              <div className="preview-tree">
                <small>MANUSCRIPT</small>
                <strong>Part One</strong>
                <span className="selected">Chapter One</span>
                <span>Chapter Two</span>
                <span>Chapter Three</span>
                <button>+ New chapter</button>
                <small>STORY ELEMENTS</small>
                <span>Characters</span>
                <span>Locations</span>
              </div>
              <article className="preview-editor">
                <div className="editor-kicker">CHAPTER ONE</div>
                <h2>The Light</h2>
                <p>The lantern appeared at twelve minutes past midnight.</p>
                <p>
                  It floated above Blackwater Lake where no road, porch, or living soul remained.
                  Deputy Eli Mercer stopped his patrol car beside the drowned church steeple and watched
                  the yellow flame move against the wind.
                </p>
                <p>Then the empty boat struck the shore.</p>
                <div className="editor-wordcount">1,284 words · Autosaved</div>
              </article>
              <aside className="preview-ai">
                <div className="ai-heading"><Sparkles size={14} /> Arc Assistant</div>
                <div className="ai-context">Using Chapter One + 4 Codex entries</div>
                <div className="ai-message">The opening establishes atmosphere quickly. Consider delaying the boat reveal by one sensory beat.</div>
                <div className="ai-suggestion">Suggested prompt<br /><strong>Strengthen the final paragraph without changing Eli&apos;s voice.</strong></div>
              </aside>
            </div>
          </div>
          <div className="floating-card floating-card-one">
            <LibraryBig size={19} /> <div><b>Codex linked</b><small>12 matching entries</small></div>
          </div>
          <div className="floating-card floating-card-two">
            <BookOpenText size={19} /> <div><b>PageBinder ready</b><small>24 chapters detected</small></div>
          </div>
        </div>
      </section>

      <section className="logo-strip">
        <div className="shell logo-strip-inner">
          <span>One writing home for every stage</span>
          <b>IDEA</b><i>→</i><b>OUTLINE</b><i>→</i><b>DRAFT</b><i>→</i><b>REVISE</b><i>→</i><b>FORMAT</b>
        </div>
      </section>

      <section className="section shell" id="features">
        <div className="section-heading">
          <div className="eyebrow">Everything connected</div>
          <h2>Your story should not be scattered across six different tools.</h2>
          <p>ArcBinder keeps every chapter, fact, prompt, note, and revision in the same creative system.</p>
        </div>
        <div className="feature-grid">
          {features.map(({ icon: Icon, title, text }) => (
            <article className="feature-card" key={title}>
              <div className="feature-icon"><Icon size={23} /></div>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="workflow-section" id="workflow">
        <div className="shell split-section">
          <div className="section-heading left">
            <div className="eyebrow">A real writing workflow</div>
            <h2>From a loose idea to a finished interior.</h2>
            <p>Every ArcBinder module hands clean context to the next one, so your project grows without becoming a mess.</p>
            <Link className="text-link" href="/studio?demo=true">Explore the workspace <ArrowRight size={17} /></Link>
          </div>
          <div className="workflow-list">
            {[
              ["01", "Develop", "Capture the premise, genre, voice, themes, and research."],
              ["02", "Plan", "Create beats, scenes, timelines, subplots, and character arcs."],
              ["03", "Draft", "Write in a focused editor with the right context beside you."],
              ["04", "Review", "Find continuity errors, weak pacing, repetition, and open threads."],
              ["05", "Bind", "Send the clean manuscript into PageBinder for final production."]
            ].map(([number, title, text]) => (
              <div className="workflow-row" key={number}>
                <span>{number}</span><div><h3>{title}</h3><p>{text}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="quote-section shell">
        <Quote size={34} />
        <blockquote>ArcBinder is built around the way a book actually becomes a book—not around a blank chatbot.</blockquote>
        <p>Human-led writing. AI when it is useful. Your voice always in control.</p>
      </section>

      <section className="section shell" id="pricing">
        <div className="section-heading">
          <div className="eyebrow">Simple pricing</div>
          <h2>Start free. Upgrade when the work grows.</h2>
          <p>Your AI provider charges remain separate, so ArcBinder never hides model costs behind confusing credit bundles.</p>
        </div>
        <div className="pricing-grid">
          {plans.map((plan) => (
            <article className={`price-card ${plan.featured ? "featured" : ""}`} key={plan.name}>
              {plan.featured && <div className="popular-badge">Most popular</div>}
              <h3>{plan.name}</h3>
              <div className="price"><strong>{plan.price}</strong>{plan.price !== "$0" && <span>/month</span>}</div>
              <p>{plan.description}</p>
              <ul>{plan.features.map((feature) => <li key={feature}><Check size={16} />{feature}</li>)}</ul>
              <Link className={`button ${plan.featured ? "button-primary" : "button-secondary"}`} href={plan.href}>{plan.cta}</Link>
            </article>
          ))}
        </div>
        <div className="pricing-note">Annual billing and a higher-capacity professional tier can be added before launch.</div>
      </section>

      <section className="final-cta">
        <div className="shell final-cta-inner">
          <div>
            <div className="eyebrow light">Your next book belongs here</div>
            <h2>Turn the idea into something readers can hold.</h2>
          </div>
          <Link className="button button-light button-large" href="/login?mode=signup">Create your ArcBinder account <ArrowRight size={18} /></Link>
        </div>
      </section>

      <footer className="site-footer shell">
        <ArcLogo />
        <p>© {new Date().getFullYear()} ArcBinder. PageBinder is part of the ArcBinder writing suite.</p>
        <div><Link href="/pricing">Pricing</Link><Link href="/login">Sign in</Link></div>
      </footer>
    </main>
  );
}
