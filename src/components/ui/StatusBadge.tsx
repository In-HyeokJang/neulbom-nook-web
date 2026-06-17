export function StatusBadge({ status }: { status: 'ONLINE' | 'OFFLINE' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full ${
        status === 'ONLINE'
          ? 'bg-[#4ADE80]/10 text-[#4ADE80]'
          : 'bg-[#8BA895]/10 text-[#8BA895]'
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${status === 'ONLINE' ? 'bg-[#4ADE80] animate-pulse' : 'bg-[#8BA895]'}`}
      />
      {status === 'ONLINE' ? '온라인' : '오프라인'}
    </span>
  )
}
