import { Link, useLocation, Outlet } from 'react-router-dom'
import { useAuth } from '@/stores/authStore'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import AppFooter from '@/components/layout/AppFooter'

/**
 * 앱 내 메뉴 탭 구성.
 * 메뉴 추가/삭제는 이 배열만 수정하면 된다.
 * JSP의 공통 include 파일(header.jsp의 메뉴 목록)과 같은 역할.
 */
const NAV_ITEMS = [
  { to: '/dashboard', icon: '🌿', label: '대시보드' },
  { to: '/devices', icon: '📟', label: '기기' },
  { to: '/settings', icon: '⚙️', label: '설정' },
]

/**
 * 앱 전체 레이아웃 컴포넌트.
 *
 * React Router의 Outlet 패턴을 사용해 공통 레이아웃(헤더/네비/푸터)을 유지하면서
 * 라우트별 콘텐츠만 교체한다. JSP의 include 기반 공통 레이아웃과 동일한 개념.
 *
 * 구조:
 *   [Header]      ← sticky top (항상 상단 고정)
 *   [Main]        ← 라우트별 페이지 콘텐츠 (스크롤)
 *     [Footer]    ← 콘텐츠 하단 (스크롤과 함께 이동)
 *   [Bottom Nav]  ← fixed bottom (항상 하단 고정, PWA 모바일 탭)
 */
export default function AppLayout() {
  const { pathname } = useLocation()
  const { user, logout } = useAuth()

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* ─── 상단 헤더 ──────────────────────────────────────────────────────
          sticky: 스크롤해도 상단에 고정
          z-40: 콘텐츠보다 위에 표시 (모달은 z-50 이상 사용)
      ──────────────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          {/* 로고 — 클릭 시 대시보드로 이동 */}
          <Link to="/dashboard" className="flex items-center gap-2">
            <span className="text-lg" aria-hidden="true">
              🌱
            </span>
            <span className="font-semibold text-slate-900 tracking-tight">Nook</span>
          </Link>

          {/* 우측 사용자 영역 */}
          <div className="flex items-center gap-3">
            {/* sm(640px) 이상에서만 닉네임 표시 — 모바일에선 숨김 */}
            <span className="text-sm text-slate-500 hidden sm:block">{user?.nickname}</span>
            <button
              onClick={logout}
              className="text-xs text-slate-400 hover:text-slate-700 transition-colors py-1 px-2 rounded hover:bg-slate-100"
            >
              로그아웃
            </button>
          </div>
        </div>
      </header>

      {/* ─── 콘텐츠 영역 ────────────────────────────────────────────────────
          pb-24: 하단 탭 네비(56px)에 가리지 않도록 여백
          max-w-2xl: 태블릿/PC에서 너무 넓어지지 않게 제한
      ──────────────────────────────────────────────────────────────────── */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-5 pb-24">
        {/*
          ErrorBoundary: 페이지 컴포넌트에서 예외가 터져도 앱 전체가 죽지 않도록 보호.
          JSP에서는 에러 페이지로 리다이렉트되지만, React SPA는 ErrorBoundary로 처리.
        */}
        <ErrorBoundary>
          {/*
            Outlet: React Router가 현재 경로에 맞는 페이지 컴포넌트를 여기에 렌더링.
            JSP의 <jsp:include page="content.jsp" /> 와 같은 개념.
          */}
          <Outlet />
        </ErrorBoundary>

        {/* 콘텐츠 하단 푸터 (스크롤과 함께 내려감) */}
        <AppFooter />
      </main>

      {/* ─── 하단 탭 네비게이션 ─────────────────────────────────────────────
          fixed: 스크롤해도 하단 고정 (모바일 앱의 탭 바)
          React PWA에서 헤더 상단 메뉴 대신 하단 탭을 쓰는 이유:
          엄지 손가락으로 닿기 쉬운 위치 (모바일 UX 표준)
      ──────────────────────────────────────────────────────────────────── */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200"
        aria-label="메인 내비게이션"
      >
        <div className="max-w-2xl mx-auto flex">
          {NAV_ITEMS.map((item) => {
            // pathname.startsWith로 하위 경로도 활성 탭으로 인식
            // 예: /devices/register → '기기' 탭 활성
            const active = pathname.startsWith(item.to)
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`flex-1 flex flex-col items-center gap-0.5 pt-2.5 pb-3 text-xs font-medium transition-colors relative ${
                  active ? 'text-blue-600' : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                {/* 활성 탭 상단 인디케이터 (파란 줄) */}
                {active && (
                  <span className="absolute top-0 left-1/4 right-1/4 h-0.5 bg-blue-600 rounded-full" />
                )}
                <span className="text-base leading-none" aria-hidden="true">
                  {item.icon}
                </span>
                {item.label}
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
