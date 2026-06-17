interface PageHeaderProps {
  title: string
  subtitle?: string
  action?: React.ReactNode // 우측에 배치할 버튼 등
}

/**
 * 페이지 상단 헤더 — 제목 + 부제목 + 우측 액션 버튼 슬롯.
 * 모든 페이지에서 동일한 헤더 레이아웃을 사용하도록 공통화.
 */
export default function PageHeader({ title, subtitle, action }: PageHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
        {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  )
}
