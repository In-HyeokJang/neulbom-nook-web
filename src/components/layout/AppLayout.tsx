import { Link, useLocation, Outlet } from 'react-router-dom'
import { useAuth } from '../../stores/authStore'

const navItems = [
  { to: '/dashboard', icon: '🌿', label: '대시보드' },
  { to: '/devices', icon: '📟', label: '기기' },
  { to: '/settings', icon: '⚙️', label: '설정' },
]

export default function AppLayout() {
  const { pathname } = useLocation()
  const { user, logout } = useAuth()

  return (
    <div className="min-h-screen bg-[#0B1510] text-[#E2EBE4] flex flex-col">
      {/* 상단 헤더 */}
      <header className="sticky top-0 z-50 bg-[#0B1510]/95 backdrop-blur border-b border-[#243B2E] px-4 py-3 flex items-center justify-between">
        <Link to="/dashboard" className="flex items-center gap-2 font-black text-lg text-[#4ADE80]">
          🌱 Nook
        </Link>
        <div className="flex items-center gap-3">
          <span className="text-sm text-[#8BA895]">{user?.nickname}</span>
          <button
            onClick={logout}
            className="text-xs text-[#8BA895] hover:text-[#E2EBE4] transition-colors"
          >
            로그아웃
          </button>
        </div>
      </header>

      {/* 콘텐츠 */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>

      {/* 하단 탭 네비게이션 (모바일 PWA) */}
      <nav className="sticky bottom-0 bg-[#121E17]/95 backdrop-blur border-t border-[#243B2E] flex">
        {navItems.map((item) => {
          const active = pathname.startsWith(item.to)
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex-1 flex flex-col items-center gap-1 py-3 text-xs font-medium transition-colors ${
                active ? 'text-[#4ADE80]' : 'text-[#8BA895] hover:text-[#E2EBE4]'
              }`}
            >
              <span className="text-lg leading-none">{item.icon}</span>
              {item.label}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
