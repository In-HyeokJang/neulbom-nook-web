interface EmptyStateProps {
  icon?: string // 이모지 아이콘
  title: string
  description?: string
  action?: React.ReactNode
}

/**
 * 데이터가 없을 때 보여주는 빈 상태 컴포넌트.
 * "등록된 기기가 없습니다" 같은 빈 목록 UI를 공통화.
 */
export default function EmptyState({ icon = '📭', title, description, action }: EmptyStateProps) {
  return (
    <div className="text-center py-12">
      <p className="text-3xl mb-3">{icon}</p>
      <p className="text-sm font-medium text-slate-600 mb-1">{title}</p>
      {description && <p className="text-xs text-slate-400 mb-5">{description}</p>}
      {action && <div className="flex justify-center">{action}</div>}
    </div>
  )
}
