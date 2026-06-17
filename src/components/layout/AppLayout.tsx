import { Link, useLocation, Outlet } from 'react-router-dom'
import { useAuth } from '@/stores/authStore'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'

const NAV_ITEMS = [
  { to: '/dashboard', icon: '🌿', label: '대시보드' },
  { to: '/devices', icon: '📟', label: '기기' },
  { to: '/settings', icon: '⚙️', label: '설정' },
]

export default function AppLayout() {
  const { pathname } = useLocation()
  const { user, logout } = useAuth()

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* 상단 헤더 */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between">
        <Link to="/dashboard" className="flex items-center gap-2">
          <span className="text-lg">🌱</span>
          <span className="font-semibold text-slate-900">Nook</span>
        </Link>
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-500 hidden sm:block">{user?.nickname}</span>
          <button
            onClick={logout}
            className="text-xs text-slate-400 hover:text-slate-700 transition-colors"
          >
            로그아웃
          </button>
        </div>
      </header>

      {/* 콘텐츠 영역 */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-5 pb-24">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>

      {/* 하단 탭 네비게이션 */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 flex safe-area-pb">
        {NAV_ITEMS.map((item) => {
          const active = pathname.startsWith(item.to)
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex-1 flex flex-col items-center gap-0.5 py-3 text-xs font-medium transition-colors ${
                active ? 'text-blue-600' : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              <span className="text-base leading-none">{item.icon}</span>
              {item.label}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
