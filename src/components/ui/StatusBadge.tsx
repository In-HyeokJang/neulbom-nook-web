export function StatusBadge({ status }: { status: 'ONLINE' | 'OFFLINE' }) {
  const online = status === 'ONLINE'
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-full border ${
        online
          ? 'bg-green-50 text-green-700 border-green-200'
          : 'bg-slate-100 text-slate-500 border-slate-200'
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${online ? 'bg-green-500 animate-pulse' : 'bg-slate-400'}`}
      />
      {online ? '온라인' : '오프라인'}
    </span>
  )
}

export function PlanBadge({ plan }: { plan: string }) {
  const colors: Record<string, string> = {
    FREE: 'bg-slate-100 text-slate-600 border-slate-200',
    BASIC: 'bg-blue-50 text-blue-700 border-blue-200',
    PRO: 'bg-purple-50 text-purple-700 border-purple-200',
  }
  return (
    <span
      className={`inline-flex text-xs font-medium px-2 py-0.5 rounded-full border ${colors[plan] ?? colors.FREE}`}
    >
      {plan}
    </span>
  )
}
