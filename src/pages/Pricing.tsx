import { Link } from "../components/Link";
import { ArrowLeft, Check } from "lucide-react";
import { ArcLogo } from "../components/Brand";

const rows = [
  ["Active projects", "2", "Unlimited", "Unlimited", "Unlimited"],
  ["PageBinder formatting", "Included", "Included", "Included", "Included"],
  ["Codex entries", "50", "Unlimited", "Unlimited", "Unlimited"],
  ["BYOK AI providers", "1", "Unlimited", "Unlimited", "Unlimited"],
  ["Cloud sync", "Basic", "Full", "Full", "Full"],
  ["Version history", "—", "30 days", "Unlimited", "Unlimited"],
  ["Manuscript review", "Basic stats", "Chapter", "Full book", "Full book + series"],
  ["Collaboration", "—", "—", "—", "Up to 5 seats"]
];

const plans = [
  ["Free", "$0", "free"],
  ["Writer", "$9", "writer"],
  ["Studio", "$19", "studio"],
  ["Professional", "$39", "pro"]
];

export default function PricingPage() {
  return (
    <main className="pricing-page">
      <header className="site-header shell"><ArcLogo /><Link className="button button-ghost" href="/"><ArrowLeft size={16} /> Home</Link></header>
      <section className="pricing-hero shell">
        <div className="eyebrow">ArcBinder plans</div>
        <h1>Choose the workspace your writing needs.</h1>
        <p>All plans keep your writing exportable. PageBinder remains available on the free tier.</p>
      </section>
      <section className="shell pricing-table-wrap">
        <table className="pricing-table">
          <thead><tr><th>Feature</th>{plans.map(([name, price]) => <th key={name}><b>{name}</b><span>{price}{price !== "$0" && "/mo"}</span></th>)}</tr></thead>
          <tbody>{rows.map((row) => <tr key={row[0]}>{row.map((cell, i) => <td key={i}>{i === 0 ? cell : cell === "Included" ? <span className="included"><Check size={15} /> Included</span> : cell}</td>)}</tr>)}</tbody>
          <tfoot><tr><td /><td><Link className="button button-secondary" href="/login?mode=signup">Start free</Link></td><td><Link className="button button-primary" href="/login?mode=signup&plan=writer">Choose Writer</Link></td><td><Link className="button button-secondary" href="/login?mode=signup&plan=studio">Choose Studio</Link></td><td><Link className="button button-secondary" href="/login?mode=signup&plan=pro">Choose Pro</Link></td></tr></tfoot>
        </table>
      </section>
    </main>
  );
}
