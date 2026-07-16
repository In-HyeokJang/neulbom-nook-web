import { useLocation, Outlet, Link } from 'react-router-dom'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import Icon, { type IconName } from '@/components/ui/Icon'
import { useAlertCount } from '@/hooks/useAlertCount'
import s from './AppLayout.module.css'

/** 네비게이션 항목 — 모바일 하단 탭바 / 데스크톱 사이드바가 공유한다 */
const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: '/home', label: '홈', icon: 'home' },
  { to: '/devices', label: '디바이스', icon: 'grid' },
  { to: '/alerts', label: '알림', icon: 'bell' },
  { to: '/settings', label: '설정', icon: 'sliders' },
]

/** 데스크톱/태블릿 좌측 사이드바 네비게이션 (표시 여부는 CSS 미디어쿼리가 결정) */
function Sidebar({ activeTab, alertCount }: { activeTab: string; alertCount: number }) {
  return (
    <aside className={s.sidebar}>
      {/* 브랜드 */}
      <div className={s.brand}>
        <span className={s.brandMark}>
          <Icon name="leaf" size={19} strokeWidth={2} />
        </span>
        <span className={s.brandName}>Nook</span>
      </div>

      {/* 네비게이션 */}
      <nav className={s.nav}>
        {NAV.map((item) => {
          const isActive = activeTab === item.to
          const showBadge = item.to === '/alerts' && alertCount > 0
          return (
            <Link key={item.to} to={item.to} className={`${s.navLink} ${isActive ? s.active : ''}`}>
              <span className={s.navIcon}>
                <Icon name={item.icon} size={20} strokeWidth={isActive ? 2 : 1.8} />
              </span>
              <span className={s.navLabel}>{item.label}</span>
              {showBadge && <span className={s.badge}>{alertCount > 9 ? '9+' : alertCount}</span>}
            </Link>
          )
        })}
      </nav>

      <div className={s.spacer} />
      <div className={s.version}>Nook v1.0.0</div>
    </aside>
  )
}

/** 모바일 하단 탭바 (표시 여부는 CSS 미디어쿼리가 결정) */
function BottomTabBar({ activeTab, alertCount }: { activeTab: string; alertCount: number }) {
  return (
    <nav className={s.bottomBar}>
      {NAV.map((item) => {
        const isActive = activeTab === item.to
        const showBadge = item.to === '/alerts' && alertCount > 0
        return (
          <Link key={item.to} to={item.to} className={`${s.tabLink} ${isActive ? s.active : ''}`}>
            <span className={s.tabIconWrap}>
              <Icon name={item.icon} size={22} strokeWidth={isActive ? 2.1 : 1.8} />
              {showBadge && (
                <span className={s.tabBadge}>{alertCount > 9 ? '9+' : alertCount}</span>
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
  const alertCount = useAlertCount()

  const activeTab = NAV.find((t) => pathname.startsWith(t.to))?.to ?? '/home'

  return (
    <div className={s.shell}>
      {/* 사이드바/탭바 둘 다 렌더하고, 표시는 CSS 미디어쿼리로 전환 */}
      <Sidebar activeTab={activeTab} alertCount={alertCount} />

      {/* 콘텐츠 컬럼 */}
      <div className={s.content}>
        <main className={s.main}>
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>

      <BottomTabBar activeTab={activeTab} alertCount={alertCount} />
    </div>
  )
}
