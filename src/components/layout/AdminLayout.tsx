import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '@/stores/authStore'
import Icon, { type IconName } from '@/components/ui/Icon'
import { ADMIN_BASE, adminPath } from '@/config/adminRoutes'
import s from './AdminLayout.module.css'

/** 관리자 사이드바 네비게이션 항목 */
const NAV: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: adminPath(''), label: '대시보드', icon: 'chart', end: true },
  { to: adminPath('users'), label: '사용자 관리', icon: 'users' },
  { to: adminPath('devices'), label: '기기 발급', icon: 'device' },
  { to: adminPath('audit'), label: '감사 로그', icon: 'list' },
]

/** 관리자 섹션 셸. 소비자 AppLayout과 분리된 데스크톱 사이드바 레이아웃. */
export default function AdminLayout() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  const onLogout = async () => {
    await logout()
    navigate(`${ADMIN_BASE}/login`, { replace: true })
  }

  return (
    <div className={s.shell}>
      <aside className={s.sidebar}>
        <div className={s.brand}>
          <span className={s.brandMark}>
            <Icon name="shield" size={18} strokeWidth={2} />
          </span>
          <span className={s.brandName}>Nook 관리자</span>
        </div>

        <nav className={s.navList}>
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => (isActive ? s.navActive : s.nav)}
            >
              <span className={s.navIcon}>
                <Icon name={item.icon} size={19} strokeWidth={1.8} />
              </span>
              <span className={s.navLabel}>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className={s.spacer} />

        <button type="button" className={s.logoutButton} onClick={onLogout}>
          <span className={s.navIcon}>
            <Icon name="logout" size={19} strokeWidth={1.8} />
          </span>
          <span className={s.navLabel}>로그아웃</span>
        </button>
      </aside>

      <main className={s.content}>
        <Outlet />
      </main>
    </div>
  )
}
