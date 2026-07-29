import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { adminApi } from '@/api/admin'
import { parseApiError } from '@/utils/apiError'
import { formatDate } from '@/utils/date'
import { useToast } from '@/components/ui/Toast'
import type {
  AdminProvisioning,
  AdminProvisioningListItem,
  ProvisioningStatus,
  ReissueResult,
} from '@/types'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Alert from '@/components/ui/Alert'
import Icon from '@/components/ui/Icon'
import EmptyState from '@/components/ui/EmptyState'
import { CardSkeleton } from '@/components/ui/Skeleton'
import VerifyPasswordModal from './VerifyPasswordModal'
import s from './AdminDevicesPage.module.css'

const STATUS_LABEL: Record<ProvisioningStatus, string> = {
  UNCLAIMED: '미등록(대기)',
  WAITING: '연결 대기',
  ONLINE: '사용 중',
  INACTIVE: '비활성',
}

/** 상태별 배지 색 변이 클래스 매핑 (인라인 style 대신 CSS Modules variant). */
function statusBadgeClass(status: ProvisioningStatus): string {
  switch (status) {
    case 'UNCLAIMED':
      return s.badgeUnclaimed
    case 'WAITING':
      return s.badgeWaiting
    case 'ONLINE':
      return s.badgeOnline
    case 'INACTIVE':
      return s.badgeInactive
  }
}

/** device id는 화면 폭을 아끼려 앞 8자만 보인다(전체 값은 발급 시점에만 노출). */
function shortId(id: string | null): string {
  return id ? id.slice(0, 8) : '—'
}

function ownerLabel(item: AdminProvisioningListItem): string {
  if (!item.ownerEmail) return '—'
  return item.ownerNickname ? `${item.ownerEmail} (${item.ownerNickname})` : item.ownerEmail
}

/**
 * 관리자 기기 사전 발급 + 관리 목록 페이지. ROLE=ADMIN 전용(App의 AdminRoute 가드).
 * "발급" 탭: 배치로 (device_key, claim_code)를 생성하고, 이 화면에서만 전체 값을 노출한다.
 * "목록" 탭: 발급된 기기를 상태·소유 계정과 함께 조회한다(검색·상태필터·페이지네이션, 조회 전용).
 */
export default function AdminDevicesPage() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [tab, setTab] = useState<'issue' | 'list'>('issue')

  // 발급 탭
  const [count, setCount] = useState(1)
  const [batchLabel, setBatchLabel] = useState('')
  const [result, setResult] = useState<AdminProvisioning[] | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // 목록 탭
  const [items, setItems] = useState<AdminProvisioningListItem[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [page, setPage] = useState(0)
  const [queryInput, setQueryInput] = useState('')
  const [activeQuery, setActiveQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [listLoading, setListLoading] = useState(false)

  // 재발급 흐름: 재인증 대상 → 성공 시 새 key 1회 노출
  const [reissueTarget, setReissueTarget] = useState<AdminProvisioningListItem | null>(null)
  const [reissued, setReissued] = useState<ReissueResult | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await adminApi.createDevices(count, batchLabel || undefined)
      setResult(res.data.data!)
    } catch (err) {
      setError(parseApiError(err, '기기 생성에 실패했습니다.'))
    } finally {
      setLoading(false)
    }
  }

  const copyAll = async () => {
    if (!result) return
    // claim_code[TAB]device_id[TAB]device_key 한 줄씩 — 스프레드시트/플래시용
    const text = result.map((r) => `${r.claimCode}\t${r.deviceId}\t${r.deviceKey}`).join('\n')
    await navigator.clipboard.writeText(text)
    showToast('전체 목록을 복사했어요.', 'success')
  }

  /**
   * 목록 실조회. 검색/필터/페이지 변경은 "그 상태를 바꾼 이벤트 핸들러"에서 인자로 직접 넘겨
   * 호출한다(AdminUsersPage.fetchUsers와 동일 패턴) — 반응형 useEffect(deps: query 등)로
   * 재조회하면 "effect가 setState를 트리거하는 파생 상태" 패턴이 되어 react-hooks 경고 대상.
   */
  const runQuery = useCallback(async (query: string, status: string, p: number) => {
    setListLoading(true)
    try {
      const res = await adminApi.listProvisionings(query, status, p)
      const data = res.data.data!
      setItems(data.content)
      setTotalPages(data.totalPages)
    } catch (err) {
      showToast(parseApiError(err, '목록을 불러오지 못했어요.'), 'error')
    } finally {
      setListLoading(false)
    }
    // showToast는 안정적이지 않은 참조라 의존성에서 제외
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // "목록" 탭에 처음 들어올 때만 자동 로드 — 그 다음은 검색 제출/필터/페이지 핸들러가 직접 재조회.
  // 이펙트 안에 인라인 함수로 둔다(AdminUsersPage 마운트 이펙트와 동일 이유 —
  // 외부 useCallback 함수를 이펙트에서 직접 호출하면 react-hooks/set-state-in-effect가 오탐한다).
  useEffect(() => {
    if (tab !== 'list') return
    const load = async () => {
      setListLoading(true)
      try {
        const res = await adminApi.listProvisionings(activeQuery, statusFilter, page)
        const data = res.data.data!
        setItems(data.content)
        setTotalPages(data.totalPages)
      } catch (err) {
        showToast(parseApiError(err, '목록을 불러오지 못했어요.'), 'error')
      } finally {
        setListLoading(false)
      }
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab])

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault()
    const q = queryInput.trim()
    setActiveQuery(q)
    setPage(0)
    runQuery(q, statusFilter, 0)
  }

  const handleStatusFilterChange = (next: string) => {
    setStatusFilter(next)
    setPage(0)
    runQuery(activeQuery, next, 0)
  }

  const goToPage = (next: number) => {
    setPage(next)
    runQuery(activeQuery, statusFilter, next)
  }

  /**
   * 재인증(VerifyPasswordModal) 통과 후 실제 재발급 호출. 성공하면 새 device_key를
   * reveal-once로 노출하고 목록을 새로고침해 마스킹 값을 갱신한다.
   */
  const doReissue = async () => {
    const target = reissueTarget
    setReissueTarget(null)
    if (!target) return
    try {
      const res = await adminApi.reissueDeviceKey(target.provisioningId)
      setReissued(res.data.data!)
      showToast('새 device key를 발급했어요.', 'success')
      runQuery(activeQuery, statusFilter, page)
    } catch (err) {
      showToast(parseApiError(err, '재발급에 실패했어요.'), 'error')
    }
  }

  const handleCopyReissuedKey = async () => {
    if (!reissued) return
    try {
      await navigator.clipboard.writeText(reissued.deviceKey)
      showToast('클립보드에 복사했어요.', 'success')
    } catch {
      showToast('복사에 실패했어요. 직접 선택해 복사해 주세요.', 'error')
    }
  }

  const isLastPage = totalPages === 0 || page >= totalPages - 1

  return (
    <div className={s.page}>
      <div className={s.header}>
        <button onClick={() => navigate(-1)} aria-label="뒤로 가기" className={s.backBtn}>
          <Icon name="chevronLeft" size={20} strokeWidth={2} />
        </button>
        <div>
          <div className={s.headTitle}>기기 관리 (관리자)</div>
          <div className={s.headSub}>
            {tab === 'issue'
              ? 'device key + 등록 코드를 배치로 생성합니다'
              : '발급된 기기를 상태·소유 계정과 함께 조회합니다'}
          </div>
        </div>
      </div>

      <div className={s.tabBar}>
        <button
          type="button"
          onClick={() => setTab('issue')}
          className={`${s.tabBtn} ${tab === 'issue' ? s.tabBtnActive : ''}`}
        >
          <Icon name="plus" size={16} />
          발급
        </button>
        <button
          type="button"
          onClick={() => setTab('list')}
          className={`${s.tabBtn} ${tab === 'list' ? s.tabBtnActive : ''}`}
        >
          <Icon name="grid" size={16} />
          목록
        </button>
      </div>

      {tab === 'issue' ? (
        <div className={s.wrap}>
          <div className={s.card}>
            <form onSubmit={handleSubmit} className={s.form}>
              <Input
                id="count"
                label="생성 개수 (1~100)"
                type="number"
                min={1}
                max={100}
                value={String(count)}
                onChange={(e) => setCount(Number(e.target.value))}
                required
              />
              <Input
                id="batchLabel"
                label="배치 라벨 (선택)"
                value={batchLabel}
                onChange={(e) => setBatchLabel(e.target.value)}
                maxLength={100}
                placeholder="예: 2026-07-베타100"
              />
              {error && <Alert variant="error">{error}</Alert>}
              <button type="submit" disabled={loading} className={s.submitBtn}>
                {loading ? '생성 중...' : `${count}개 생성`}
              </button>
            </form>
          </div>

          {result && (
            <div className={s.resultCard}>
              <div className={s.resultHead}>
                <div className={s.resultTitle}>{result.length}개 생성됨</div>
                <button onClick={copyAll} className={s.copyBtn}>
                  <Icon name="clipboard" size={14} />
                  전체 복사
                </button>
              </div>
              <Alert variant="warning">
                전체 값은 이 화면에서만 볼 수 있어요. device id와 device key를 펌웨어(secrets.h)에
                넣고, 등록 코드는 포장에 인쇄하세요.
              </Alert>
              <div className={s.list}>
                {result.map((r) => (
                  <div key={r.provisioningId} className={s.item}>
                    <div className={s.itemRow}>
                      <span className={s.itemLabel}>등록 코드</span>
                      <span className={s.claimCode}>{r.claimCode}</span>
                    </div>
                    <div className={s.itemRow}>
                      <span className={s.itemLabel}>device id</span>
                      <span className={s.deviceKey}>{r.deviceId}</span>
                    </div>
                    <div className={s.itemRow}>
                      <span className={s.itemLabel}>device key</span>
                      <span className={s.deviceKey}>{r.deviceKey}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className={s.listWrap}>
          <form onSubmit={handleSearchSubmit} className={s.searchForm}>
            <div className={s.searchField}>
              <Icon name="search" size={18} className={s.searchIcon} />
              <Input
                id="device-search"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="등록 코드 또는 소유자(이메일/닉네임) 검색"
                aria-label="기기 검색"
                className={s.searchInput}
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => handleStatusFilterChange(e.target.value)}
              className={s.statusSelect}
              aria-label="상태 필터"
            >
              <option value="">전체 상태</option>
              <option value="UNCLAIMED">미등록(대기)</option>
              <option value="WAITING">연결 대기</option>
              <option value="ONLINE">사용 중</option>
              <option value="INACTIVE">비활성</option>
            </select>
            <Button type="submit" variant="secondary" size="md">
              검색
            </Button>
          </form>

          {listLoading ? (
            <CardSkeleton />
          ) : items.length === 0 ? (
            <EmptyState icon="device" title="발급된 기기가 없습니다." />
          ) : (
            <>
              <div className={s.tableWrap}>
                <table className={s.table}>
                  <thead>
                    <tr>
                      <th>device id</th>
                      <th>등록 코드</th>
                      <th>device key</th>
                      <th>상태</th>
                      <th>소유자</th>
                      <th>마지막 통신</th>
                      <th>발급일</th>
                      <th>관리</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.provisioningId}>
                        <td className={s.mono}>{shortId(item.deviceId)}</td>
                        <td className={s.mono}>{item.claimCode}</td>
                        <td className={s.mono}>{item.deviceKeyMasked}</td>
                        <td>
                          <span className={`${s.badge} ${statusBadgeClass(item.status)}`}>
                            {STATUS_LABEL[item.status]}
                          </span>
                        </td>
                        <td>{ownerLabel(item)}</td>
                        <td>{item.lastSeenAt ? formatDate(item.lastSeenAt) : '—'}</td>
                        <td>{formatDate(item.createdAt)}</td>
                        <td>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setReissueTarget(item)}
                          >
                            <Icon name="key" size={14} />
                            재발급
                          </Button>
                        </td>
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
      )}

      {reissueTarget && (
        <VerifyPasswordModal
          title="device key 재발급 확인"
          onConfirm={doReissue}
          onClose={() => setReissueTarget(null)}
        />
      )}

      {reissued && (
        <div className={s.overlay} onClick={() => setReissued(null)}>
          <div className={s.revealCard} onClick={(e) => e.stopPropagation()}>
            <h2 className={s.revealTitle}>새 device key 발급됨</h2>
            <Alert variant="warning">
              이 값을 펌웨어(secrets.h)에 다시 넣어 플래시하세요. 이 창을 닫으면 다시 볼 수 없어요.
            </Alert>
            <div className={s.revealKeyRow}>
              <span className={s.revealKeyValue}>{reissued.deviceKey}</span>
              <button type="button" onClick={handleCopyReissuedKey} className={s.copyBtn}>
                <Icon name="clipboard" size={14} />
                복사
              </button>
            </div>
            <Button
              variant="primary"
              size="md"
              onClick={() => setReissued(null)}
              className={s.revealCloseBtn}
            >
              닫기
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
