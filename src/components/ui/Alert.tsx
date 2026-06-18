import type { ReactNode } from 'react'

interface AlertProps {
  variant?: 'error' | 'warning' | 'success' | 'info'
  children: ReactNode
}

const styles: Record<string, { bg: string; border: string; color: string; icon: string }> = {
  error: { bg: '#FEF2F2', border: '#FECACA', color: '#991B1B', icon: '⚠️' },
  warning: { bg: '#FFFBEB', border: '#FDE68A', color: '#92400E', icon: '⚠️' },
  success: { bg: '#F0FDF4', border: '#BBF7D0', color: '#166534', icon: '✓' },
  info: { bg: '#EFF6FF', border: '#BFDBFE', color: '#1E40AF', icon: 'ℹ' },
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
      <span style={{ flexShrink: 0, fontStyle: 'normal' }}>{s.icon}</span>
      <span>{children}</span>
    </div>
  )
}
