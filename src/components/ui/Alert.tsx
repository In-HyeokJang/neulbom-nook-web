import type { ReactNode } from 'react'
import Icon, { type IconName } from '@/components/ui/Icon'

interface AlertProps {
  variant?: 'error' | 'warning' | 'success' | 'info'
  children: ReactNode
}

const styles: Record<string, { bg: string; border: string; color: string; icon: IconName }> = {
  error: { bg: '#FEF2F2', border: '#FECACA', color: '#991B1B', icon: 'alertTriangle' },
  warning: { bg: '#FFFBEB', border: '#FDE68A', color: '#92400E', icon: 'alertTriangle' },
  success: { bg: '#F0FDF4', border: '#BBF7D0', color: '#166534', icon: 'checkCircle' },
  info: { bg: '#EFF6FF', border: '#BFDBFE', color: '#1E40AF', icon: 'info' },
}

export default function Alert({ variant = 'info', children }: AlertProps) {
  const s = styles[variant]
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: '10px',
        background: s.bg,
        border: `1px solid ${s.border}`,
        borderRadius: '12px',
        padding: '12px 14px',
        fontSize: '13px',
        color: s.color,
        lineHeight: 1.5,
      }}
    >
      <span style={{ flexShrink: 0, color: s.color, marginTop: '1px' }}>
        <Icon name={s.icon} size={17} />
      </span>
      <span>{children}</span>
    </div>
  )
}
