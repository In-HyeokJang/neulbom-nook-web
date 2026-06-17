interface EmptyStateProps {
  icon?: string
  title: string
  description?: string
  action?: React.ReactNode
}

/**
 * 데이터가 없을 때 보여주는 빈 상태 컴포넌트.
 * 농부 사용자가 쉽게 다음 행동을 할 수 있도록 안내 문구와 액션 버튼을 크게 표시한다.
 */
export default function EmptyState({ icon = '📭', title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 w-full">
      <p className="text-5xl mb-4">{icon}</p>
      <p className="text-lg font-semibold text-gray-700 mb-2">{title}</p>
      {description && (
        <p className="text-base text-gray-400 mb-6 max-w-xs leading-relaxed">{description}</p>
      )}
      {action && <div className="flex justify-center">{action}</div>}
    </div>
  )
}
