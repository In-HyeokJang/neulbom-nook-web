import { useLocation, Outlet, Link } from 'react-router-dom'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import Icon, { type IconName } from '@/components/ui/Icon'
import { useBreakpoint } from '@/hooks/useBreakpoint'
import { useAlertCount } from '@/hooks/useAlertCount'

/** 네비게이션 항목 — 모바일 하단 탭바 / 데스크톱 사이드바가 공유한다 */
const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: '/home', label: '홈', icon: 'home' },
  { to: '/devices', label: '디바이스', icon: 'grid' },
  { to: '/alerts', label: '알림', icon: 'bell' },
  { to: '/settings', label: '설정', icon: 'sliders' },
]

/** 데스크톱/태블릿 좌측 사이드바 네비게이션 */
function Sidebar({
  activeTab,
  alertCount,
  width,
}: {
  activeTab: string
  alertCount: number
  width: number
}) {
  return (
    <aside
      style={{
        position: 'sticky',
        top: 0,
        alignSelf: 'flex-start',
        height: '100dvh',
        width: `${width}px`,
        flexShrink: 0,
        background: '#1C1C1E',
        display: 'flex',
        flexDirection: 'column',
        padding: '24px 14px',
        boxSizing: 'border-box',
      }}
    >
      {/* 브랜드 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '4px 10px 24px',
        }}
      >
        <span
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '9px',
            background: '#22C55E',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            flexShrink: 0,
          }}
        >
          <Icon name="leaf" size={19} strokeWidth={2} />
        </span>
        <span style={{ fontSize: '19px', fontWeight: 800, color: '#fff', letterSpacing: '-0.3px' }}>
          Nook
        </span>
      </div>

      {/* 네비게이션 */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {NAV.map((item) => {
          const isActive = activeTab === item.to
          const showBadge = item.to === '/alerts' && alertCount > 0
          return (
            <Link
              key={item.to}
              to={item.to}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '11px 12px',
                borderRadius: '11px',
                textDecoration: 'none',
                color: isActive ? '#fff' : 'rgba(255,255,255,0.55)',
                background: isActive ? 'rgba(34,197,94,0.16)' : 'transparent',
                fontSize: '14px',
                fontWeight: isActive ? 700 : 500,
                transition: 'background 150ms, color 150ms',
                position: 'relative',
              }}
            >
              <span
                style={{
                  color: isActive ? '#22C55E' : 'rgba(255,255,255,0.55)',
                  display: 'flex',
                }}
              >
                <Icon name={item.icon} size={20} strokeWidth={isActive ? 2 : 1.8} />
              </span>
              <span style={{ flex: 1 }}>{item.label}</span>
              {showBadge && (
                <span
                  style={{
                    minWidth: '18px',
                    height: '18px',
                    padding: '0 5px',
                    borderRadius: '9px',
                    background: '#EF4444',
                    color: '#fff',
                    fontSize: '11px',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {alertCount > 9 ? '9+' : alertCount}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      <div style={{ flex: 1 }} />
      <div style={{ padding: '0 12px', fontSize: '11px', color: 'rgba(255,255,255,0.3)' }}>
        Nook v1.0.0
      </div>
    </aside>
  )
}

/** 모바일 하단 탭바 */
function BottomTabBar({ activeTab, alertCount }: { activeTab: string; alertCount: number }) {
  return (
    <nav
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        background: '#1C1C1E',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        zIndex: 50,
        display: 'flex',
        justifyContent: 'space-around',
        borderTop: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      {NAV.map((item) => {
        const isActive = activeTab === item.to
        const showBadge = item.to === '/alerts' && alertCount > 0
        return (
          <Link
            key={item.to}
            to={item.to}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '3px',
              padding: '9px 0',
              color: isActive ? '#22C55E' : 'rgba(255,255,255,0.4)',
              textDecoration: 'none',
              fontSize: '10px',
              fontWeight: isActive ? 700 : 500,
              transition: 'color 150ms',
              minHeight: '56px',
            }}
          >
            <span style={{ position: 'relative', display: 'flex' }}>
              <Icon name={item.icon} size={22} strokeWidth={isActive ? 2.1 : 1.8} />
              {showBadge && (
                <span
                  style={{
                    position: 'absolute',
                    top: '-3px',
                    right: '-6px',
                    minWidth: '15px',
                    height: '15px',
                    padding: '0 4px',
                    borderRadius: '8px',
                    background: '#EF4444',
                    color: '#fff',
                    fontSize: '9px',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '1.5px solid #1C1C1E',
                    boxSizing: 'content-box',
                  }}
                >
                  {alertCount > 9 ? '9+' : alertCount}
                </span>
              )}
            </span>
            <span>{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

export default function AppLayout() {
  const { pathname } = useLocation()
  const { isTabletUp, isDesktop } = useBreakpoint()
  const alertCount = useAlertCount()

  const activeTab = NAV.find((t) => pathname.startsWith(t.to))?.to ?? '/home'

  const sidebarWidth = isDesktop ? 236 : 208
  const contentMaxWidth = isDesktop ? 1040 : 760

  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: isTabletUp ? 'row' : 'column',
        background: '#F8F9FA',
      }}
    >
      {isTabletUp && (
        <Sidebar activeTab={activeTab} alertCount={alertCount} width={sidebarWidth} />
      )}

      {/* 콘텐츠 컬럼 */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <main
          style={{
            flex: 1,
            minWidth: 0,
            width: '100%',
            maxWidth: isTabletUp ? `${contentMaxWidth}px` : undefined,
            margin: isTabletUp ? '0 auto' : undefined,
            paddingBottom: isTabletUp
              ? '32px'
              : 'calc(64px + env(safe-area-inset-bottom, 0px))',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>

      {!isTabletUp && <BottomTabBar activeTab={activeTab} alertCount={alertCount} />}
    </div>
  )
}
