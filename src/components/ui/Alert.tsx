interface AlertProps {
  variant?: 'error' | 'warning' | 'success' | 'info'
  children: React.ReactNode
  className?: string
}

const variantStyle = {
  error: 'bg-red-50 border border-red-200 text-red-700',
  warning: 'bg-amber-50 border border-amber-200 text-amber-700',
  success: 'bg-green-50 border border-green-200 text-green-700',
  info: 'bg-blue-50 border border-blue-200 text-blue-700',
}

const variantIcon = {
  error: '❌',
  warning: '⚠️',
  success: '✅',
  info: 'ℹ️',
}

/**
 * 인라인 알림 박스 (에러/경고/성공/정보).
 * JSP의 .alert-error, .alert-warning 클래스 역할.
 */
export default function Alert({ variant = 'info', children, className = '' }: AlertProps) {
  return (
    <div
      className={`flex items-start gap-2 rounded-lg px-3 py-2.5 text-xs ${variantStyle[variant]} ${className}`}
    >
      <span className="mt-px">{variantIcon[variant]}</span>
      <span>{children}</span>
    </div>
  )
}
