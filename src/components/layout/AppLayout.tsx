import { Link, useLocation, Outlet } from 'react-router-dom'
import { useAuth } from '@/stores/authStore'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import AppFooter from '@/components/layout/AppFooter'

/**
 * 앱 네비게이션 메뉴 항목.
 * 추가/삭제는 이 배열만 수정.
 */
const NAV_ITEMS = [
  { to: '/dashboard', icon: '🌿', label: '대시보드' },
  { to: '/devices', icon: '📟', label: '기기 관리' },
  { to: '/settings', icon: '⚙️', label: '설정' },
]

/**
 * 앱 전체 반응형 레이아웃.
 *
 * 모바일 (< 768px):
 *   상단 헤더(sticky) + 콘텐츠 + 하단 탭 네비(fixed)
 *
 * 데스크톱 (≥ 768px):
 *   좌측 사이드바(fixed, 256px) + 우측 콘텐츠 영역
 *   - 사이드바: slate-900 배경, 로고/네비/사용자 정보
 *   - 콘텐츠: 상단 breadcrumb 헤더 + 스크롤 영역
 */
export default function AppLayout() {
  const { pathname } = useLocation()
  const { user, logout } = useAuth()

  // 현재 활성 메뉴 찾기 (헤더 타이틀에 사용)
  const activeNav = NAV_ITEMS.find((n) => pathname.startsWith(n.to))

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* ═══════════════════════════════════════════════════════
          데스크톱 사이드바 (md 이상에서만 표시)
          fixed로 고정, 나머지 콘텐츠는 ml-64로 밀어냄
      ═══════════════════════════════════════════════════════ */}
      <aside className="hidden md:flex md:flex-col md:fixed md:inset-y-0 md:w-64 bg-slate-900 z-30">
        {/* 로고 영역 */}
        <div className="h-16 flex items-center px-6 border-b border-slate-700/50">
          <Link to="/dashboard" className="flex items-center gap-2.5">
            <span className="text-xl" aria-hidden="true">
              🌱
            </span>
            <div>
              <p className="text-white font-semibold tracking-tight leading-none">Nook</p>
              <p className="text-slate-400 text-xs mt-0.5">스마트팜 관리</p>
            </div>
          </Link>
        </div>

        {/* 네비게이션 메뉴 */}
        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="메인 내비게이션">
          {NAV_ITEMS.map((item) => {
            const active = pathname.startsWith(item.to)
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm' // 활성: 파란 배경
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white' // 비활성: hover 시 밝아짐
                }`}
              >
                <span className="text-base" aria-hidden="true">
                  {item.icon}
                </span>
                {item.label}
              </Link>
            )
          })}
        </nav>

        {/* 하단 사용자 정보 */}
        <div className="p-4 border-t border-slate-700/50">
          <div className="flex items-center gap-2.5 mb-3">
            {/* 아바타 원 */}
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
              {user?.nickname?.charAt(0).toUpperCase() ?? 'U'}
            </div>
            <div className="min-w-0">
              <p className="text-sm text-white font-medium truncate">{user?.nickname}</p>
              <p className="text-xs text-slate-400 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full text-xs text-slate-400 hover:text-white hover:bg-slate-800 py-1.5 px-3 rounded-md transition-colors text-left"
          >
            로그아웃
          </button>
        </div>
      </aside>

      {/* ═══════════════════════════════════════════════════════
          메인 콘텐츠 영역
          데스크톱: ml-64 (사이드바 너비만큼 오른쪽으로)
          모바일: ml-0 (사이드바 없음)
      ═══════════════════════════════════════════════════════ */}
      <div className="flex-1 flex flex-col md:ml-64 min-w-0">
        {/* ── 모바일 헤더 (md 미만에서만 표시) ── */}
        <header className="md:hidden sticky top-0 z-40 bg-white border-b border-slate-200 h-14 flex items-center justify-between px-4 flex-shrink-0">
          <Link to="/dashboard" className="flex items-center gap-2">
            <span aria-hidden="true">🌱</span>
            <span className="font-semibold text-slate-900">Nook</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-500 hidden sm:block">{user?.nickname}</span>
            <button
              onClick={logout}
              className="text-xs text-slate-400 hover:text-slate-700 py-1 px-2 rounded hover:bg-slate-100 transition-colors"
            >
              로그아웃
            </button>
          </div>
        </header>

        {/* ── 데스크톱 상단 헤더 (md 이상에서만 표시) ── */}
        <header className="hidden md:flex h-14 items-center justify-between px-8 bg-white border-b border-slate-200 flex-shrink-0">
          {/* 현재 페이지 이름 (breadcrumb 역할) */}
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span>{activeNav?.icon}</span>
            <span className="font-medium text-slate-900">{activeNav?.label}</span>
          </div>
          {/* 우측: 닉네임 표시 */}
          <span className="text-sm text-slate-500">{user?.nickname} 님</span>
        </header>

        {/* ── 페이지 콘텐츠 ── */}
        <main className="flex-1 overflow-y-auto">
          {/*
            max-w-5xl: 데스크톱에서 너무 넓어지지 않게 제한
            px-4 md:px-8: 모바일은 좁게, 데스크톱은 여유있게
            pb-24 md:pb-8: 모바일 하단 탭 높이만큼 여백
          */}
          <div className="max-w-5xl mx-auto px-4 md:px-8 py-6 pb-24 md:pb-10">
            <ErrorBoundary>
              <Outlet />
            </ErrorBoundary>
            <AppFooter />
          </div>
        </main>
      </div>

      {/* ═══════════════════════════════════════════════════════
          모바일 하단 탭 네비게이션 (md 미만에서만 표시)
          모바일 UX 표준: 엄지 손가락 닿기 쉬운 하단 위치
      ═══════════════════════════════════════════════════════ */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200"
        aria-label="모바일 내비게이션"
      >
        <div className="flex">
          {NAV_ITEMS.map((item) => {
            const active = pathname.startsWith(item.to)
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`flex-1 flex flex-col items-center gap-1 pt-2.5 pb-3 text-xs font-medium transition-colors relative ${
                  active ? 'text-blue-600' : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                {/* 활성 탭 상단 파란 인디케이터 */}
                {active && (
                  <span className="absolute top-0 left-1/4 right-1/4 h-0.5 bg-blue-600 rounded-full" />
                )}
                <span className="text-lg leading-none" aria-hidden="true">
                  {item.icon}
                </span>
                {item.label.split(' ')[0]} {/* "기기 관리" → "기기" 로 축약 */}
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
