import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { adminApi } from '@/api/admin'
import { useAuth } from '@/stores/authStore'
import { parseApiError } from '@/utils/apiError'
import { formatDate } from '@/utils/date'
import { useToast } from '@/components/ui/Toast'
import type { AdminUser, PasswordResetTrigger } from '@/types'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Alert from '@/components/ui/Alert'
import Icon from '@/components/ui/Icon'
import EmptyState from '@/components/ui/EmptyState'
import { CardSkeleton } from '@/components/ui/Skeleton'
import VerifyPasswordModal from './VerifyPasswordModal'
import s from './AdminUsersPage.module.css'

/** 재인증 후 실행할 대기 액션. */
interface PendingAction {
  type: 'role' | 'delete' | 'password'
  targetUser: AdminUser
}

const VERIFY_TITLE: Record<PendingAction['type'], string> = {
  role: '권한 변경 확인',
  delete: '계정 삭제 확인',
  password: '비밀번호 초기화 확인',
}

/** 관리자 사용자 관리 화면 — 목록/검색, 정지·강등·삭제·비번초기화. */
export default function AdminUsersPage() {
  const { user: me } = useAuth()
  const { showToast } = useToast()

  const [users, setUsers] = useState<AdminUser[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [page, setPage] = useState(0)
  const [queryInput, setQueryInput] = useState('')
  const [activeQuery, setActiveQuery] = useState('')
  const [loading, setLoading] = useState(true)

  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const [resetSent, setResetSent] = useState<PasswordResetTrigger | null>(null)
  // 재인증 통과 후 실제 요청이 나가는 동안의 중복 실행 가드.
  // 모달은 onConfirm 시점에 닫히므로 모달 자체의 loading만으로는 막을 수 없다.
  const [actionInFlight, setActionInFlight] = useState(false)

  /**
   * 실제 조회 로직. 검색/페이지 변경은 "그 상태를 바꾼 이벤트 핸들러"에서 직접 호출하고,
   * 이펙트는 최초 마운트 1회만 쓴다 — 반응형 useEffect(deps: query/page)로 재조회하면
   * "effect가 setState를 트리거하는 파생 상태" 패턴이 되어 react-hooks 경고 대상이 된다
   * (공식 가이드 "You Might Not Need an Effect" — 사용자 상호작용에 의한 재조회는 핸들러에서).
   */
  const fetchUsers = useCallback(async (q: string, p: number) => {
    try {
      const res = await adminApi.listUsers(q, p)
      const data = res.data.data!
      setUsers(data.content)
      setTotalElements(data.totalElements)
      setTotalPages(data.totalPages)
    } catch (err) {
      showToast(parseApiError(err, '사용자 목록을 불러오지 못했습니다.'), 'error')
    } finally {
      setLoading(false)
    }
    // showToast는 안정적이지 않은 참조라 의존성에서 제외 — 마운트 시 1회만 정의되면 충분
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    // 마운트 1회만 — 이후 재조회는 검색 제출/페이지 이동 핸들러에서 직접 호출한다.
    // AlertsPage.fetchAlerts와 동일하게 이펙트 안에 인라인 함수로 둔다
    // (외부 useCallback 함수를 이펙트에서 직접 호출하면 react-hooks/set-state-in-effect가 오탐한다).
    const load = async () => {
      try {
        const res = await adminApi.listUsers('', 0)
        const data = res.data.data!
        setUsers(data.content)
        setTotalElements(data.totalElements)
        setTotalPages(data.totalPages)
      } catch (err) {
        showToast(parseApiError(err, '사용자 목록을 불러오지 못했습니다.'), 'error')
      } finally {
        setLoading(false)
      }
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault()
    const q = queryInput.trim()
    setPage(0)
    setActiveQuery(q)
    fetchUsers(q, 0)
  }

  const goToPage = (nextPage: number) => {
    setPage(nextPage)
    fetchUsers(activeQuery, nextPage)
  }

  const handleToggleStatus = async (target: AdminUser) => {
    try {
      await adminApi.setStatus(target.id, !target.isActive)
      showToast(target.isActive ? '계정을 정지했습니다.' : '계정을 활성화했습니다.', 'success')
      await fetchUsers(activeQuery, page)
    } catch (err) {
      showToast(parseApiError(err), 'error')
    }
  }

  const handleVerified = async () => {
    if (!pendingAction || actionInFlight) return
    const { type, targetUser } = pendingAction
    setPendingAction(null)
    setActionInFlight(true)
    try {
      if (type === 'role') {
        const next = targetUser.role === 'ADMIN' ? 'USER' : 'ADMIN'
        await adminApi.changeRole(targetUser.id, next)
        showToast(
          next === 'ADMIN' ? '관리자로 승격했습니다.' : '일반 사용자로 강등했습니다.',
          'success',
        )
      } else if (type === 'delete') {
        await adminApi.deleteUser(targetUser.id)
        showToast('계정을 삭제했습니다.', 'success')
      } else {
        // 비번초기화는 목록에 보이는 값(권한·상태)을 바꾸지 않으므로 재조회 없이 결과만 띄운다.
        const res = await adminApi.resetPassword(targetUser.id)
        setResetSent(res.data.data!)
        return
      }
      await fetchUsers(activeQuery, page)
    } catch (err) {
      showToast(parseApiError(err), 'error')
    } finally {
      setActionInFlight(false)
    }
  }

  const isLastPage = totalPages === 0 || page >= totalPages - 1

  return (
    <div className={s.page}>
      <div className={s.header}>
        <div>
          <div className={s.title}>사용자 관리</div>
          <div className={s.subtitle}>{totalElements}명 등록됨</div>
        </div>
      </div>

      <div className={s.wrap}>
        <form onSubmit={handleSearchSubmit} className={s.searchForm}>
          <div className={s.searchField}>
            <Icon name="search" size={18} className={s.searchIcon} />
            <Input
              id="user-search"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="이메일 또는 닉네임 검색"
              aria-label="사용자 검색"
              className={s.searchInput}
            />
          </div>
          <Button type="submit" variant="secondary" size="md">
            검색
          </Button>
        </form>

        {loading ? (
          <CardSkeleton />
        ) : users.length === 0 ? (
          <EmptyState icon="users" title="사용자가 없습니다." />
        ) : (
          <>
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>이메일</th>
                    <th>닉네임</th>
                    <th>권한</th>
                    <th>상태</th>
                    <th>가입일</th>
                    <th>관리</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const isSelf = !!me && me.id === u.id
                    const isAdmin = u.role === 'ADMIN'
                    return (
                      <tr key={u.id}>
                        <td>{u.email}</td>
                        <td>{u.nickname}</td>
                        <td>
                          <span className={`${s.badge} ${isAdmin ? s.roleAdmin : s.roleUser}`}>
                            {isAdmin ? '관리자' : '일반'}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`${s.badge} ${u.isActive ? s.statusActive : s.statusSuspended}`}
                          >
                            {u.isActive ? '활성' : '정지'}
                          </span>
                        </td>
                        <td>{formatDate(u.createdAt)}</td>
                        <td>
                          <div className={s.actionsCell}>
                            <Button
                              size="sm"
                              variant={u.isActive ? 'danger' : 'secondary'}
                              disabled={isSelf}
                              onClick={() => handleToggleStatus(u)}
                            >
                              <Icon name="ban" size={14} />
                              {u.isActive ? '정지' : '활성화'}
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={isSelf}
                              onClick={() => setPendingAction({ type: 'role', targetUser: u })}
                            >
                              <Icon name="shield" size={14} />
                              {isAdmin ? '강등' : '승격'}
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              // 본인 초기화는 막는다 — 서버가 기존 세션을 끊으므로
                              // 지금 쓰고 있는 관리자 세션이 그대로 날아간다.
                              disabled={isSelf || actionInFlight}
                              onClick={() => setPendingAction({ type: 'password', targetUser: u })}
                            >
                              <Icon name="key" size={14} />
                              비번초기화
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              disabled={isSelf}
                              onClick={() => setPendingAction({ type: 'delete', targetUser: u })}
                            >
                              <Icon name="trash" size={14} />
                              삭제
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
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

      {pendingAction && (
        <VerifyPasswordModal
          title={VERIFY_TITLE[pendingAction.type]}
          onConfirm={handleVerified}
          onClose={() => setPendingAction(null)}
        />
      )}

      {resetSent && (
        <div className={s.overlay} onClick={() => setResetSent(null)}>
          <div className={s.resultCard} onClick={(e) => e.stopPropagation()}>
            <h2 className={s.resultTitle}>재설정 메일을 보냈습니다</h2>
            <Alert variant="success">
              사용자가 메일의 링크로 직접 새 비밀번호를 정합니다. 관리자는 새 비밀번호를 알 수
              없습니다.
            </Alert>
            <div className={s.resultRow}>
              <Icon name="mail" size={16} />
              <span className={s.resultEmail}>{resetSent.email}</span>
            </div>
            <p className={s.resultNote}>
              링크는 {resetSent.expiresInMinutes}분 후 만료됩니다. 메일이 오지 않으면 스팸함을
              확인하고, 그래도 없으면 다시 눌러 새 링크를 보내세요. 해당 사용자의 기존 로그인은 모두
              해제됐습니다.
            </p>
            <Button
              variant="primary"
              size="md"
              onClick={() => setResetSent(null)}
              className={s.resultCloseBtn}
            >
              닫기
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
