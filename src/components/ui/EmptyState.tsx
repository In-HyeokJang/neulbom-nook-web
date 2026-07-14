import type { ReactNode } from 'react'
import Icon, { type IconName } from '@/components/ui/Icon'

interface EmptyStateProps {
  /** 아이콘 이름 (Icon 컴포넌트 기준). 기본 inbox */
  icon?: IconName
  title: string
  description?: string
  action?: ReactNode
}

export default function EmptyState({ icon = 'inbox', title, description, action }: EmptyStateProps) {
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
      <div
        style={{
          width: '64px',
          height: '64px',
          borderRadius: '20px',
          background: '#F0FDF4',
          color: '#22C55E',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '16px',
        }}
      >
        <Icon name={icon} size={30} strokeWidth={1.7} />
      </div>
      <p style={{ fontSize: '16px', fontWeight: 700, color: '#111', marginBottom: '8px' }}>
        {title}
      </p>
      {description && (
        <p
          style={{
            fontSize: '13px',
            color: '#999',
            lineHeight: 1.6,
            maxWidth: '260px',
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
