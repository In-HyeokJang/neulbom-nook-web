import { useCallback, useEffect, useState, type ChangeEvent } from 'react'
import { adminApi } from '@/api/admin'
import { parseApiError } from '@/utils/apiError'
import { formatDateTime } from '@/utils/date'
import { useToast } from '@/components/ui/Toast'
import type { AdminAuditLog } from '@/types'
import Button from '@/components/ui/Button'
import Icon from '@/components/ui/Icon'
import EmptyState from '@/components/ui/EmptyState'
import { CardSkeleton } from '@/components/ui/Skeleton'
import s from './AdminAuditPage.module.css'

/** action(enum 원문) → 한글 라벨. 라벨 없는 값은 원문을 그대로 표시(폴백). */
const ACTION_LABEL: Record<string, string> = {
  USER_ROLE_CHANGE: '권한 변경',
  USER_SUSPEND: '정지',
  USER_ACTIVATE: '활성화',
  USER_DELETE: '삭제',
  USER_PASSWORD_RESET: '비번 초기화',
  DEVICE_PROVISION: '기기 발급',
  DEVICE_KEY_REISSUE: '키 재발급',
  ADMIN_LOGIN: '관리자 로그인',
}

/** targetId는 화면 폭을 아끼려 앞 8자만 보인다. */
function shortTargetId(id: string | null): string {
  return id ? id.slice(0, 8) : ''
}

function targetLabel(l: AdminAuditLog): string {
  if (!l.targetType) return '—'
  const id = shortTargetId(l.targetId)
  return id ? `${l.targetType} ${id}` : l.targetType
}

/** 관리자 감사로그 조회 화면 — 최신순 표, 액션 필터, 페이지네이션. ROLE=ADMIN 전용(App의 AdminRoute 가드). */
export default function AdminAuditPage() {
  const { showToast } = useToast()

  const [logs, setLogs] = useState<AdminAuditLog[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [page, setPage] = useState(0)
  const [action, setAction] = useState('')
  const [loading, setLoading] = useState(true)

  /**
   * 실제 조회 로직. 필터/페이지 변경은 "그 상태를 바꾼 이벤트 핸들러"에서 직접 호출하고,
   * 이펙트는 최초 마운트 1회만 쓴다 — 반응형 useEffect(deps: action/page)로 재조회하면
   * "effect가 setState를 트리거하는 파생 상태" 패턴이 되어 react-hooks 경고 대상이 된다
   * (공식 가이드 "You Might Not Need an Effect" — 사용자 상호작용에 의한 재조회는 핸들러에서).
   */
  const fetchLogs = useCallback(async (a: string, p: number) => {
    try {
      const res = await adminApi.listAuditLogs(a, p)
      const data = res.data.data!
      setLogs(data.content)
      setTotalPages(data.totalPages)
    } catch (err) {
      showToast(parseApiError(err, '감사 로그를 불러오지 못했습니다.'), 'error')
    } finally {
      setLoading(false)
    }
    // showToast는 안정적이지 않은 참조라 의존성에서 제외 — 마운트 시 1회만 정의되면 충분
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    // 마운트 1회만 — 이후 재조회는 필터 변경/페이지 이동 핸들러에서 직접 호출한다.
    // AdminUsersPage.load와 동일하게 이펙트 안에 인라인 함수로 둔다
    // (외부 useCallback 함수를 이펙트에서 직접 호출하면 react-hooks/set-state-in-effect가 오탐한다).
    const load = async () => {
      try {
        const res = await adminApi.listAuditLogs('', 0)
        const data = res.data.data!
        setLogs(data.content)
        setTotalPages(data.totalPages)
      } catch (err) {
        showToast(parseApiError(err, '감사 로그를 불러오지 못했습니다.'), 'error')
      } finally {
        setLoading(false)
      }
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleActionChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const next = e.target.value
    setAction(next)
    setPage(0)
    fetchLogs(next, 0)
  }

  const goToPage = (nextPage: number) => {
    setPage(nextPage)
    fetchLogs(action, nextPage)
  }

  const isLastPage = totalPages === 0 || page >= totalPages - 1

  return (
    <div className={s.page}>
      <div className={s.header}>
        <div>
          <div className={s.title}>감사 로그</div>
          <div className={s.subtitle}>관리자 활동 내역</div>
        </div>
      </div>

      <div className={s.wrap}>
        <div className={s.filterRow}>
          <select
            value={action}
            onChange={handleActionChange}
            className={s.actionSelect}
            aria-label="액션 필터"
          >
            <option value="">전체</option>
            {Object.entries(ACTION_LABEL).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <CardSkeleton />
        ) : logs.length === 0 ? (
          <EmptyState icon="list" title="감사 로그가 없습니다." />
        ) : (
          <>
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>시각</th>
                    <th>관리자</th>
                    <th>액션</th>
                    <th>대상</th>
                    <th>IP</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td>{formatDateTime(l.createdAt)}</td>
                      <td>{l.adminEmail}</td>
                      <td>{ACTION_LABEL[l.action] ?? l.action}</td>
                      <td>{targetLabel(l)}</td>
                      <td>{l.ip ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className={s.pagination}>
              <Button
                size="sm"
                variant="secondary"
                disabled={page === 0}
                onClick={() => goToPage(page - 1)}
              >
                <Icon name="chevronLeft" size={16} />
                이전
              </Button>
              <span className={s.pageInfo}>
                {page + 1} / {Math.max(totalPages, 1)}
              </span>
              <Button
                size="sm"
                variant="secondary"
                disabled={isLastPage}
                onClick={() => goToPage(page + 1)}
              >
                다음
                <Icon name="chevronRight" size={16} />
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
