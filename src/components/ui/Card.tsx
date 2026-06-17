interface CardProps {
  children: React.ReactNode
  className?: string
  accent?: 'primary' | 'success' | 'warning' | 'danger'
}

/**
 * 공용 카드 컴포넌트 — 심플/클린 섹션 스타일.
 * 양옆 선 없음. 상하 구분만 section-divider로 처리.
 */
export function Card({ children, className = '' }: CardProps) {
  return <div className={`py-1 ${className}`}>{children}</div>
}

export function CardHeader({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      style={{ paddingBottom: '10px', marginBottom: '2px' }}
      className={`border-b border-gray-200 ${className}`}
    >
      {children}
    </div>
  )
}

export function CardBody({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div style={{ padding: '8px 0' }} className={className}>
      {children}
    </div>
  )
}

export function CardTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="text-base font-bold text-gray-800 tracking-tight">{children}</h3>
}
