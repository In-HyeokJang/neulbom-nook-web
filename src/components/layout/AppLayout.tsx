import { useState, useRef, useEffect } from 'react'
import { Link, useLocation, Outlet } from 'react-router-dom'
import { useAuth } from '@/stores/authStore'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import AppFooter from '@/components/layout/AppFooter'

const NAV_ITEMS = [
  { to: '/dashboard', label: '대시보드' },
  { to: '/devices', label: '기기 관리' },
  { to: '/settings', label: '설정' },
]

/** 헤더 높이 (px) */
const HEADER_H = 56

/**
 * 앱 전체 레이아웃 — Databricks 구조.
 *
 * ┌─────────────────────────────────────────┐  ← 헤더 (전체 너비, 고정)
 * ├──────────┬──────────────────────────────┤
 * │ 사이드바  │      메인 콘텐츠              │  ← 그 아래에 사이드바+콘텐츠
 * └──────────┴──────────────────────────────┘
 */
export default function AppLayout() {
  const { pathname } = useLocation()
  const { user, logout } = useAuth()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const activeNav = NAV_ITEMS.find((n) => pathname.startsWith(n.to))

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const initial = user?.nickname?.charAt(0).toUpperCase() ?? 'U'

  return (
    <div className="min-h-[100dvh] bg-[#f0fdf4] flex flex-col">
      {/* ═══════════════════════════════════════════════════════
          전체 너비 헤더 — 사이드바 위에도 걸쳐 있음
          사이드바가 헤더에 의해 잘리는 Databricks 스타일
      ═══════════════════════════════════════════════════════ */}
      <header
        className="sticky top-0 z-40 bg-white border-b border-gray-200 shadow-sm flex items-center flex-shrink-0"
        style={{ height: HEADER_H }}
      >
        {/* 사이드바 토글 버튼 */}
        <button
          onClick={() => setSidebarOpen((v) => !v)}
          className="hidden md:flex items-center justify-center w-10 h-10 ml-3 rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-colors flex-shrink-0"
          aria-label="사이드바 열기/닫기"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <rect
              x="0.75"
              y="1.75"
              width="14.5"
              height="12.5"
              rx="2.25"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <rect x="3" y="4.25" width="1.5" height="7.5" rx="0.75" fill="currentColor" />
          </svg>
        </button>

        {/* 로고 텍스트만 표시 (N 박스 제거) */}
        <Link to="/dashboard" className="flex items-center px-4 flex-shrink-0">
          <span className="font-bold text-gray-900 text-base tracking-tight">Nook</span>
        </Link>

        {/* 구분선 (데스크톱) */}
        <div className="hidden md:block h-5 w-px bg-gray-200 mx-1" />

        {/* 페이지 타이틀 */}
        <div className="flex-1 flex items-center px-3 min-w-0">
          {activeNav && (
            <span className="text-sm font-semibold text-gray-600">{activeNav.label}</span>
          )}
        </div>

        {/* 우측: 계정 드롭다운 */}
        <div className="flex items-center flex-shrink-0 pr-8" ref={dropdownRef}>
          <button
            id="header-account-btn"
            onClick={() => setDropdownOpen((v) => !v)}
            className="flex items-center gap-2.5 py-2 px-3 rounded-lg hover:bg-gray-50 transition-colors"
            aria-haspopup="true"
            aria-expanded={dropdownOpen}
          >
            <div className="w-7 h-7 rounded-full bg-green-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
              {initial}
            </div>
            <span className="hidden md:block text-sm font-medium text-gray-700 max-w-[120px] truncate">
              {user?.nickname}
            </span>
            <svg
              className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-150 ${dropdownOpen ? 'rotate-180' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {dropdownOpen && (
            <div className="absolute top-14 right-8 w-64 bg-white border border-gray-200 rounded-xl shadow-lg z-50 overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-green-600 flex items-center justify-center text-white font-bold flex-shrink-0">
                    {initial}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-gray-900 truncate">{user?.nickname}</p>
                    <p className="text-xs text-gray-400 truncate mt-0.5">{user?.email}</p>
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  setDropdownOpen(false)
                  logout()
                }}
                className="w-full flex items-center gap-2.5 px-5 py-3.5 text-sm text-gray-600 hover:bg-red-50 hover:text-red-600 transition-colors font-medium"
              >
                로그아웃
              </button>
            </div>
          )}
        </div>
      </header>

      {/* ═══════════════════════════════════════════════════════
          헤더 아래: 사이드바 + 메인 콘텐츠 (flex row)
          사이드바가 헤더에 의해 위에서 잘림
      ═══════════════════════════════════════════════════════ */}
      <div className="flex flex-1 min-h-0">
        {/* 사이드바 — top-[56px]로 헤더 아래에서 시작 */}
        <aside
          style={{
            width: sidebarOpen ? '220px' : '0',
            transition: 'width 220ms ease-out',
            overflow: 'hidden',
            flexShrink: 0,
            top: HEADER_H,
            height: `calc(100vh - ${HEADER_H}px)`,
          }}
          className="hidden md:block sticky bg-white border-r border-gray-200 z-30"
        >
          <nav
            className="px-3 pb-4 space-y-3"
            style={{ paddingTop: '25px' }}
            aria-label="메인 내비게이션"
          >
            {NAV_ITEMS.map((item) => {
              const active = pathname.startsWith(item.to)
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center px-5 py-5 rounded-lg text-base font-medium transition-all duration-150 whitespace-nowrap ${
                    active
                      ? 'bg-green-50 text-green-800 font-semibold'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </aside>

        {/* 메인 콘텐츠 — 헤더와 13px 간격 확보 */}
        <div className="flex-1 min-w-0 flex flex-col" style={{ marginTop: '25px' }}>
          <main className="flex-1">
            <div
              style={{ maxWidth: '1100px', marginLeft: 'auto', marginRight: 'auto' }}
              className="w-full px-8 sm:px-12 pt-24 pb-24 md:pb-16"
            >
              <ErrorBoundary>
                <Outlet />
              </ErrorBoundary>
            </div>
          </main>
          <AppFooter />
        </div>
      </div>

      {/* 모바일 하단 탭 */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 h-16"
        aria-label="모바일 내비게이션"
      >
        <div className="flex h-full">
          {NAV_ITEMS.map((item) => {
            const active = pathname.startsWith(item.to)
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`flex-1 flex flex-col items-center justify-center text-xs font-medium transition-colors relative ${
                  active ? 'text-green-700' : 'text-gray-400 hover:text-gray-700'
                }`}
              >
                {active && (
                  <span className="absolute top-0 left-1/4 right-1/4 h-0.5 bg-green-600 rounded-full" />
                )}
                <span>{item.label}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
