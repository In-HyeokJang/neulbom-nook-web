interface CardProps {
  children: React.ReactNode
  className?: string
  accent?: 'primary' | 'success' | 'warning' | 'danger'
}

const accentBorder: Record<string, string> = {
  primary: 'border-l-4 border-l-[#2563EB]',
  success: 'border-l-4 border-l-[#16A34A]',
  warning: 'border-l-4 border-l-[#D97706]',
  danger: 'border-l-4 border-l-[#DC2626]',
}

export function Card({ children, className = '', accent }: CardProps) {
  return (
    <div
      className={`bg-white border border-slate-200 rounded-xl shadow-sm ${accent ? accentBorder[accent] : ''} ${className}`}
    >
      {children}
    </div>
  )
}

export function CardHeader({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  return <div className={`px-5 py-4 border-b border-slate-100 ${className}`}>{children}</div>
}

export function CardBody({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  return <div className={`px-5 py-4 ${className}`}>{children}</div>
}

export function CardTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="text-sm font-semibold text-slate-900">{children}</h3>
}
