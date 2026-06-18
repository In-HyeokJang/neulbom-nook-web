import type { ReactNode } from 'react'

interface EmptyStateProps {
  icon?: string
  title: string
  description?: string
  action?: ReactNode
}

export default function EmptyState({ icon = '📭', title, description, action }: EmptyStateProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '48px 24px',
      }}
    >
      <div style={{ fontSize: '48px', marginBottom: '16px', lineHeight: 1 }}>{icon}</div>
      <p style={{ fontSize: '16px', fontWeight: 700, color: '#111', marginBottom: '8px' }}>
        {title}
      </p>
      {description && (
        <p
          style={{
            fontSize: '13px',
            color: '#999',
            lineHeight: 1.6,
            maxWidth: '240px',
            marginBottom: '24px',
          }}
        >
          {description}
        </p>
      )}
      {action && <div>{action}</div>}
    </div>
  )
}
