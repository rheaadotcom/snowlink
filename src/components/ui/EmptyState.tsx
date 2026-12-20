import { SearchX, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface EmptyStateProps {
  title: string
  icon?: LucideIcon
  description?: string
  action?: ReactNode
}

export function EmptyState({ title, description, action, icon: Icon = SearchX }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <Icon size={26} aria-hidden="true" />
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action}
    </div>
  )
}
