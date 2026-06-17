interface PageHeaderProps {
  title: string
  subtitle?: string
  action?: React.ReactNode
}

/**
 * 페이지 상단 헤더 — 제목 + 부제목 + 우측 액션 버튼 슬롯.
 * 농부 사용자를 위해 텍스트 크기를 크게 유지한다.
 */
export default function PageHeader({ title, subtitle, action }: PageHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-4 mb-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">{title}</h1>
        {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  )
}
