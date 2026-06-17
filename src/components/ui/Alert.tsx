interface AlertProps {
  variant?: 'error' | 'warning' | 'success' | 'info'
  children: React.ReactNode
  className?: string
}

/**
 * 인라인 알림 박스.
 * 폼 에러, 성공 메시지 등에 사용한다.
 */

const variantStyle: Record<string, string> = {
  error: 'bg-red-50 border border-red-200 text-red-700',
  warning: 'bg-amber-50 border border-amber-200 text-amber-700',
  success: 'bg-green-50 border border-green-200 text-green-700',
  info: 'bg-blue-50 border border-blue-200 text-blue-700',
}

const variantIcon: Record<string, string> = {
  error: '❌',
  warning: '⚠️',
  success: '✅',
  info: 'ℹ️',
}

export default function Alert({ variant = 'info', children, className = '' }: AlertProps) {
  return (
    <div
      className={`flex items-start gap-3 rounded-xl px-4 py-3 text-sm ${variantStyle[variant]} ${className}`}
    >
      <span className="flex-shrink-0 mt-px">{variantIcon[variant]}</span>
      <span className="leading-relaxed">{children}</span>
    </div>
  )
}
