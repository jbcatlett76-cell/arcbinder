import type { AnchorHTMLAttributes, PropsWithChildren } from 'react'
import { Link as RouterLink } from 'react-router-dom'

type Props = PropsWithChildren<AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }>

export function Link({ href, children, ...props }: Props) {
  if (/^(https?:|mailto:|tel:)/.test(href)) return <a href={href} {...props}>{children}</a>
  return <RouterLink to={href} {...props}>{children}</RouterLink>
}
