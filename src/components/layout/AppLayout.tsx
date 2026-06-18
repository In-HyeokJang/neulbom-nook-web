import { useLocation, Outlet, Link } from 'react-router-dom'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'

const TABS = [
  {
    to: '/home',
    label: '홈',
    icon: (
      <svg
        width="22"
        height="22"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4 12l8-8 8 8M6 10.5V20h4v-5h4v5h4V10.5"
        />
      </svg>
    ),
  },
  {
    to: '/devices',
    label: '디바이스',
    icon: (
      <svg
        width="22"
        height="22"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
      >
        <rect x="3" y="3" width="7" height="7" rx="1.5" strokeLinejoin="round" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" strokeLinejoin="round" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" strokeLinejoin="round" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    to: '/alerts',
    label: '알림',
    icon: (
      <svg
        width="22"
        height="22"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M14 21a2 2 0 01-4 0"
        />
      </svg>
    ),
  },
  {
    to: '/settings',
    label: '설정',
    icon: (
      <svg
        width="22"
        height="22"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"
        />
      </svg>
    ),
  },
]

export default function AppLayout() {
  const { pathname } = useLocation()

  const activeTab = TABS.find((t) => pathname.startsWith(t.to))?.to ?? '/home'

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '430px',
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        background: '#F8F9FA',
        position: 'relative',
      }}
    >
      {/* 스크롤 가능한 콘텐츠 영역 — 하단 탭바 높이만큼 여백 */}
      <main
        style={{
          flex: 1,
          overflowY: 'auto',
          overflowX: 'hidden',
          paddingBottom: 'calc(64px + env(safe-area-inset-bottom, 0px))',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>

      {/* 다크 하단 탭바 */}
      <nav
        style={{
          position: 'fixed',
          bottom: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          width: '100%',
          maxWidth: '430px',
          background: '#1C1C1E',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          zIndex: 50,
          display: 'flex',
          justifyContent: 'space-around',
          borderTop: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.to
          return (
            <Link
              key={tab.to}
              to={tab.to}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '3px',
                padding: '10px 0',
                color: isActive ? '#22C55E' : 'rgba(255,255,255,0.38)',
                textDecoration: 'none',
                fontSize: '10px',
                fontWeight: isActive ? 600 : 400,
                transition: 'color 150ms',
                minHeight: '56px',
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
