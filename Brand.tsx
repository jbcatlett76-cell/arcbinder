import { Link } from './AppLink'

export function ArcLogo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="brand" aria-label="ArcBinder home">
      <span className="brand-mark" aria-hidden="true">
        <span className="brand-page brand-page-a" />
        <span className="brand-page brand-page-b" />
        <span className="brand-arc" />
      </span>
      {!compact && <span className="brand-copy"><strong>ArcBinder</strong><small>Writing Studio</small></span>}
    </Link>
  )
}
