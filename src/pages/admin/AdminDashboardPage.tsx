import { useEffect, useState } from 'react'
import { adminApi } from '@/api/admin'
import { parseApiError } from '@/utils/apiError'
import { useToast } from '@/components/ui/Toast'
import { CardSkeleton } from '@/components/ui/Skeleton'
import type { AdminStats } from '@/types'
import s from './AdminDashboardPage.module.css'

/** 스탯 타일 하나. accent는 그룹 안에서 "정상/활성" 신호 하나에만 준다 — 전부 초록이면 신호가 죽는다. */
interface StatTile {
  label: string
  value: number
  accent?: boolean
}

interface StatGroup {
  title: string
  tiles: StatTile[]
}

/** AdminStats → 라벨링된 그룹 배열. 순서는 브리프의 사용자/기기/프로비저닝/최근가입 순. */
function buildGroups(data: AdminStats): StatGroup[] {
  return [
    {
      title: '사용자',
      tiles: [
        { label: '총 가입자', value: data.totalUsers },
        { label: '활성', value: data.activeUsers, accent: true },
        { label: '정지', value: data.suspendedUsers },
      ],
    },
    {
      title: '기기',
      tiles: [{ label: '활성 기기', value: data.activeDevices, accent: true }],
    },
    {
      title: '프로비저닝',
      tiles: [
        { label: '발급', value: data.provisioningIssued },
        { label: '등록', value: data.provisioningClaimed },
        { label: '미등록', value: data.provisioningUnclaimed },
      ],
    },
    {
      title: '최근 가입',
      tiles: [{ label: '최근 7일', value: data.recentSignups7d }],
    },
  ]
}

/** 관리자 대시보드 — 사용자/기기/프로비저닝/최근가입 현황을 그룹별 스탯 타일로 보여준다. */
export default function AdminDashboardPage() {
  const { showToast } = useToast()
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // 마운트 1회만 — 필터·페이지네이션이 없는 화면이라 재조회 트리거 자체가 없다.
    // AdminUsersPage.load와 동일하게 이펙트 안에 인라인 함수로 둔다
    // (외부 useCallback 함수를 이펙트에서 직접 호출하면 react-hooks/set-state-in-effect가 오탐한다).
    const load = async () => {
      try {
        const res = await adminApi.getStats()
        const data = res.data.data!
        setStats(data)
      } catch (err) {
        showToast(parseApiError(err, '통계를 불러오지 못했습니다.'), 'error')
      } finally {
        setLoading(false)
      }
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const groups = stats ? buildGroups(stats) : []

  return (
    <div className={s.page}>
      <div className={s.header}>
        <div className={s.title}>대시보드</div>
        <div className={s.subtitle}>서비스 현황을 한눈에 확인하세요</div>
      </div>

      <div className={s.wrap}>
        {loading ? (
          <div className={s.skeletonGrid}>
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : (
          groups.map((group) => (
            <section key={group.title} className={s.group}>
              <h2 className={s.groupTitle}>{group.title}</h2>
              <div className={s.grid}>
                {group.tiles.map((tile) => (
                  <div
                    key={tile.label}
                    className={[s.tile, tile.accent ? s.tileAccent : ''].join(' ').trim()}
                  >
                    <div className={s.value}>{tile.value.toLocaleString('ko-KR')}</div>
                    <div className={s.label}>{tile.label}</div>
                  </div>
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  )
}
