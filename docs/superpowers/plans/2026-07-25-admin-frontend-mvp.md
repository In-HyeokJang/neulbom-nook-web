# 관리자 패널 프론트 MVP (로그인 + 사용자 관리) 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development 또는 superpowers:executing-plans 로 태스크별 구현. 스텝은 체크박스(`- [ ]`).

**Goal:** 관리자가 브라우저에서 `/admin/login`으로 로그인해, 사이드바가 있는 관리자 화면에서 사용자 목록을 보고 정지·강등·삭제·비밀번호 초기화를 클릭으로 수행하게 한다.

**Architecture:** 소비자 앱과 분리된 `/admin/*` 섹션을 같은 Vite 앱에 추가한다. `AdminLoginPage`(전용 로그인, ADMIN만 통과) → `AdminLayout`(데스크톱 사이드바 셸) 아래 `AdminUsersPage`(표+검색+행 액션). 백엔드는 Plan 2로 이미 배포됨(`/api/v1/admin/users*`, `/auth/verify-password`). 민감작업(강등/삭제)은 `verify-password` 모달로 재확인.

**Tech Stack:** React 19 + TypeScript + Vite, React Router v7, Axios(`@/api/client`), CSS Modules(+ `src/index.css` 토큰), `@/components/ui/{Button,Input,Icon,Alert}` + Toast.

## Global Constraints (엄수 — CLAUDE.md/DESIGN.md)

- **인라인 `style={{}}` 금지.** 스타일은 컴포넌트 옆 `*.module.css` + `className={s.x}`. 동적값(상태별 색)만 최소 인라인 허용.
- **이모지 UI 금지.** 아이콘은 `<Icon name=... />` 만. 새 아이콘은 `Icon.tsx`의 `PATHS`+`IconName`에 추가.
- 색/반지름은 하드코딩 금지 — `src/index.css` CSS 변수(`--color-brand` `#22C55E`, 위험 `#EF4444`, 경고 `#F59E0B`, 텍스트 `#111827/#6B7280/#9CA3AF`, 테두리 `#E5E7EB`, 셸 `#1C1C1E`, 배경 `#F8F9FA`) 사용.
- **11px 미만 폰트 금지**(어르신 기준). 본문 15 / 라벨 13 / 캡션 12 / 배지 11. 저대비 회색 남용 금지.
- 반응형: 관리자 화면은 **데스크톱 우선**(표 중심). 최소 태블릿(768px~)까지 깨지지 않게. 미디어쿼리는 모드전환에만, 크기·여백은 `clamp()`.
- `any` 금지, `as` 최소화. API 응답 타입은 `@/types`.
- 함수형 컴포넌트만(`export default function`), Props는 파일 상단 `interface Props`.
- 검증 게이트(각 태스크): `npx tsc --noEmit` 0 에러 + `npm run lint` 0 에러. **`npm run format` 실행 금지**(repo 전체 재포맷됨 — 손정렬로). 유닛테스트는 이 프로젝트 관례가 아님(수동/타입/린트로 검증).
- 커밋 브랜치 `dev`, main 직접 push 금지(Vercel 자동배포). 커밋은 타스님 컨펌 후.
- 배포된 백엔드: `https://54.180.153.37.nip.io`(`.env.production`). 관리자 API는 이미 라이브.
- **관리자 섹션 베이스 경로는 `/neulbom-backoffice`** (`/admin` 아님 — 추측 난이도 ↑). `src/config/adminRoutes.ts`의 `ADMIN_BASE` 상수로 관리한다. **이 문서에서 `/admin/...`로 쓰인 모든 경로는 실제로 `/neulbom-backoffice/...`를 의미한다** (예: `/admin/login` → `/neulbom-backoffice/login`, `/admin/users` → `/neulbom-backoffice/users`). 라우트/네비/네비게이트는 전부 `ADMIN_BASE` 상수를 통해 만든다(하드코딩 금지). 단, SPA라 경로는 번들에 노출되므로 보안의 핵심이 아니다 — 진짜 방어는 서버 ROLE_ADMIN 게이트.

---

### Task 1: 관리자 타입 + API 클라이언트

**Files:**

- Create: `src/config/adminRoutes.ts` (ADMIN_BASE 경로 상수)
- Modify: `src/types/index.ts` (AdminUser, Page<T>, TempPassword 추가)
- Modify: `src/api/admin.ts` (사용자 관리 함수 추가)
- Modify: `src/api/auth.ts` (verifyPassword 추가)

- [ ] **Step 0: 관리자 경로 상수 (`src/config/adminRoutes.ts` 생성)**

```ts
/**
 * 관리자 섹션 베이스 경로. 추측 난이도를 위해 /admin 대신 사용한다.
 * 주의: SPA라 이 경로는 빌드 번들에 노출된다 — 보안의 핵심이 아니라(서버 ROLE_ADMIN이 진짜 방어),
 * 봇 스캔 노이즈를 줄이는 정도의 부가 조치다. 바꾸려면 이 한 줄만 고치면 된다.
 */
export const ADMIN_BASE = '/neulbom-backoffice'

/** 관리자 하위 경로 생성. adminPath('users') → '/neulbom-backoffice/users' */
export const adminPath = (sub = '') => (sub ? `${ADMIN_BASE}/${sub}` : ADMIN_BASE)
```

**Interfaces (Produces):**

- `AdminUser { id, email, nickname, role, isActive, isDeleted, name, phone, createdAt }`
- `Page<T> { content: T[]; totalElements; totalPages; number; size }`
- `adminApi.listUsers/getUser/changeRole/setStatus/deleteUser/resetPassword`
- `authApi.verifyPassword(password)`

- [ ] **Step 1: 타입 추가 (`src/types/index.ts` 끝에)**

```ts
/** 관리자용 사용자 표현 (GET /admin/users). 소비자 UserProfile보다 필드가 많다. */
export interface AdminUser {
  id: string
  email: string
  nickname: string
  role: string
  isActive: boolean
  isDeleted: boolean
  name: string | null
  phone: string | null
  createdAt: string
}

/** Spring Data Page 응답의 필요한 필드만. */
export interface Page<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

/** 비밀번호 강제 초기화 결과 (POST /admin/users/{id}/password-reset). */
export interface TempPassword {
  temporaryPassword: string
}
```

- [ ] **Step 2: 관리자 사용자 API (`src/api/admin.ts`의 adminApi 객체에 메서드 추가)**

```ts
import type { AdminProvisioning, AdminUser, Page, TempPassword } from '@/types'
// ...기존 createDevices 유지, 아래를 adminApi 객체에 추가:

  /** 사용자 목록/검색 (소프트삭제 제외, 최신순). */
  listUsers: (query: string, page = 0, size = 20) =>
    client.get<{ success: boolean; data: Page<AdminUser> }>('/admin/users', {
      params: { query: query || undefined, page, size },
    }),

  /** 사용자 상세. */
  getUser: (id: string) =>
    client.get<{ success: boolean; data: AdminUser }>(`/admin/users/${id}`),

  /** role 변경 (USER|ADMIN). 민감작업 — 호출 전 verify-password 권장. */
  changeRole: (id: string, role: 'USER' | 'ADMIN') =>
    client.patch<{ success: boolean; data: AdminUser }>(`/admin/users/${id}/role`, { role }),

  /** 정지/활성. */
  setStatus: (id: string, active: boolean) =>
    client.patch<{ success: boolean; data: AdminUser }>(`/admin/users/${id}/status`, { active }),

  /** 소프트 삭제. 민감작업. */
  deleteUser: (id: string) => client.delete(`/admin/users/${id}`),

  /** 비밀번호 강제 초기화 → 임시비번 1회 반환. */
  resetPassword: (id: string) =>
    client.post<{ success: boolean; data: TempPassword }>(`/admin/users/${id}/password-reset`),
```

- [ ] **Step 3: 재인증 API (`src/api/auth.ts`의 authApi에 추가)**

```ts
  /** 민감작업 전 현재 비밀번호 재확인. 일치 200 / 불일치 401(PASSWORD_MISMATCH). */
  verifyPassword: (password: string) =>
    client.post('/auth/verify-password', { password }),
```

- [ ] **Step 4: 게이트**

Run: `cd /d/workspace/neulbom-web/neulbom-nook-web && npx tsc --noEmit && npm run lint`
Expected: 에러 0. (아직 사용처가 없어도 타입/문법만 확인.)

- [ ] **Step 5: 커밋**

```bash
git add src/config/adminRoutes.ts src/types/index.ts src/api/admin.ts src/api/auth.ts
git commit -m "feat(admin): 사용자 관리 API 클라이언트 + 타입(AdminUser/Page) + 경로 상수"
```

---

### Task 2: 아이콘 추가 + `/admin/login` 전용 로그인

**Files:**

- Modify: `src/components/ui/Icon.tsx` (users/search/shield/ban/key/trash 아이콘 추가)
- Create: `src/pages/admin/AdminLoginPage.tsx` + `AdminLoginPage.module.css`
- Modify: `src/App.tsx` (`/admin/login` 라우트 추가)

**Interfaces:**

- Consumes: `authApi.login/getMe/logout`(기존), `useAuth`(authStore).
- Produces: `/admin/login` 경로. 로그인 성공 + role==='ADMIN' 이면 `/admin`으로 이동, 아니면 로그아웃 + 에러.

- [ ] **Step 1: 아이콘 추가 (`Icon.tsx`의 `IconName` union + `PATHS`에 각각 추가)**

`IconName`에 `| 'users' | 'search' | 'shield' | 'ban' | 'key' | 'trash'` 추가하고 `PATHS`에:

```ts
  users: 'M17 21v-2a4 4 0 00-4-4H7a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-4.35-4.35',
  shield: 'M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6l7-3z',
  ban: 'M12 3a9 9 0 100 18 9 9 0 000-18zM5.6 5.6l12.8 12.8',
  key: 'M14 7a4 4 0 11-3.8 5.2L4 18.4V21h2.6l.9-.9H10v-2h1.9l.9-.9A4 4 0 0014 7z',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
```

- [ ] **Step 2: AdminLoginPage 작성**

`AdminLoginPage.tsx` — 데스크톱 중앙 카드. 이메일/비밀번호 Input + Button(primary). 제출 로직:

```tsx
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { authApi } from '@/api/auth'
import { useAuth } from '@/stores/authStore'
import { parseApiError } from '@/utils/apiError'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Alert from '@/components/ui/Alert'
import Icon from '@/components/ui/Icon'
import s from './AdminLoginPage.module.css'

/** 관리자 전용 로그인. ADMIN 계정만 통과하며, 아니면 즉시 로그아웃시킨다. */
export default function AdminLoginPage() {
  const navigate = useNavigate()
  const { refreshUser } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await authApi.login(email, password)
      const { accessToken, refreshToken } = res.data.data!
      localStorage.setItem('accessToken', accessToken)
      localStorage.setItem('refreshToken', refreshToken)
      const me = await authApi.getMe()
      if (me.data.data!.role !== 'ADMIN') {
        // 관리자 아님 → 방금 저장한 세션을 즉시 폐기
        localStorage.removeItem('accessToken')
        localStorage.removeItem('refreshToken')
        setError('관리자 계정이 아닙니다.')
        return
      }
      await refreshUser()
      navigate('/admin', { replace: true })
    } catch (err) {
      setError(parseApiError(err, '로그인에 실패했습니다.'))
    } finally {
      setLoading(false)
    }
  }
  // ...JSX: s.wrap > s.card > (로고/타이틀 "관리자 로그인") + form(Input email, Input password, error && Alert, Button submit)
}
```

CSS(`AdminLoginPage.module.css`): 다크 배경(`#1C1C1E`) 풀스크린 + 중앙 흰 카드(`--radius-card`, 테두리 `#E5E7EB`), 폭 `min(400px, 92vw)`. 소비자 LoginPage와 톤을 구분(관리자 느낌). 상세 스펙은 DESIGN.md 준수.

- [ ] **Step 3: 라우트 추가 (`App.tsx`)**

`<Routes>` 안, `ProtectedRoute`로 감싼 `/` 트리 **밖에** 추가(공개 경로):

```tsx
<Route path="/admin/login" element={<AdminLoginPage />} />
```

import: `import AdminLoginPage from '@/pages/admin/AdminLoginPage'`.

- [ ] **Step 4: 게이트 + 수동확인 + 커밋**

Run: `cd /d/workspace/neulbom-web/neulbom-nook-web && npx tsc --noEmit && npm run lint`
수동: `npm run dev` 후 `/admin/login` 접근 → 일반계정 로그인 시 "관리자 계정이 아닙니다", tass 로그인 시 `/admin` 이동(다음 태스크 전엔 404 가능).

```bash
git add src/components/ui/Icon.tsx src/pages/admin/AdminLoginPage.tsx src/pages/admin/AdminLoginPage.module.css src/App.tsx
git commit -m "feat(admin): 관리자 전용 로그인 /admin/login + 아이콘 추가"
```

---

### Task 3: AdminLayout(사이드바 셸) + /admin 라우팅 재구성

**Files:**

- Create: `src/components/layout/AdminLayout.tsx` + `AdminLayout.module.css`
- Modify: `src/App.tsx` (/admin 트리를 AdminLayout 아래로, 가드 적용)

**Interfaces:**

- Consumes: `useAuth`(role), `ProtectedRoute`/`AdminRoute`(기존 App.tsx), react-router `<Outlet/>`, `NavLink`.
- Produces: `/admin`(→ `/admin/users` redirect), `/admin/users`, `/admin/devices`(기존 AdminDevicesPage 흡수). 비ADMIN 접근 시 `/admin/login`로.

- [ ] **Step 1: AdminLayout 작성**

데스크톱 좌측 다크 사이드바(`#1C1C1E`) + 우측 콘텐츠(`<Outlet/>`). 사이드바 항목: 브랜드/타이틀("Nook 관리자"), NavLink(사용자 관리 `users` 아이콘 → /admin/users, 기기 발급 `device` 아이콘 → /admin/devices), 하단 로그아웃(`logout` 아이콘). 활성 링크는 `--color-brand` 강조.

```tsx
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '@/stores/authStore'
import Icon from '@/components/ui/Icon'
import s from './AdminLayout.module.css'

/** 관리자 섹션 셸. 소비자 AppLayout과 분리된 데스크톱 사이드바 레이아웃. */
export default function AdminLayout() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const onLogout = async () => {
    await logout()
    navigate('/admin/login', { replace: true })
  }
  // JSX: s.shell > (aside s.sidebar > 브랜드 + nav(NavLink들, className으로 active 처리) + logout 버튼) + (main s.content > Outlet)
}
```

CSS: `s.shell { display:flex; min-height:100dvh }`, `s.sidebar { width: clamp(208px,17vw,260px); background:#1C1C1E; color:#fff }`, `s.content { flex:1; background:#F8F9FA; padding: clamp(16px,3vw,32px); overflow:auto }`. NavLink active 클래스는 React Router `className={({isActive})=> isActive ? s.navActive : s.nav}` 패턴. 폰트 12px 이상.

- [ ] **Step 2: App.tsx 라우팅 재구성**

기존 `/` 트리 안의 `admin/devices` 라우트를 제거하고, 별도 `/admin` 트리를 추가한다(둘 다 `ProtectedRoute`로 인증 보장, `AdminRoute`로 role 보장 — 단 AdminRoute의 비ADMIN 리다이렉트를 `/admin/login`으로 바꾼다):

```tsx
<Route
  path="/admin"
  element={
    <ProtectedRoute>
      <AdminRoute>
        <AdminLayout />
      </AdminRoute>
    </ProtectedRoute>
  }
>
  <Route index element={<Navigate to="/admin/users" replace />} />
  <Route path="users" element={<AdminUsersPage />} />
  <Route path="devices" element={<AdminDevicesPage />} />
</Route>
```

그리고 기존 `AdminRoute`의 리다이렉트 대상을 `/home` → `/admin/login`으로 수정:

```tsx
function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  return user?.role === 'ADMIN' ? <>{children}</> : <Navigate to="/admin/login" replace />
}
```

import: `AdminLayout`, `AdminUsersPage`(Task 4에서 생성 — 이 태스크에서는 빈 스텁으로 먼저 만들어 컴파일되게 하거나 Task 4와 함께 커밋). **주의:** Task 3 커밋 전에 `AdminUsersPage`가 존재해야 컴파일된다 → 이 태스크 Step 3에서 최소 스텁을 만든다.

- [ ] **Step 3: AdminUsersPage 최소 스텁 (컴파일용)**

`src/pages/admin/AdminUsersPage.tsx`:

```tsx
import s from './AdminUsersPage.module.css'
/** 관리자 사용자 관리 (Task 4에서 구현). */
export default function AdminUsersPage() {
  return <div className={s.page}>사용자 관리 (준비 중)</div>
}
```

- 최소 `AdminUsersPage.module.css` (`.page { font-size:15px }`).

* [ ] **Step 4: 게이트 + 수동확인 + 커밋**

Run: `cd /d/workspace/neulbom-web/neulbom-nook-web && npx tsc --noEmit && npm run lint`
수동: tass 로그인 → `/admin` → 사이드바 보이고 `/admin/users`(스텁)·`/admin/devices`(기존 발급화면) 이동. 비ADMIN이 `/admin` 직접 접근 → `/admin/login`.

```bash
git add src/components/layout/AdminLayout.tsx src/components/layout/AdminLayout.module.css src/App.tsx src/pages/admin/AdminUsersPage.tsx src/pages/admin/AdminUsersPage.module.css
git commit -m "feat(admin): 관리자 셸 AdminLayout + /admin 라우팅"
```

---

### Task 4: AdminUsersPage — 목록/검색 + 행 액션 + 재인증 모달

**Files:**

- Modify: `src/pages/admin/AdminUsersPage.tsx` + `AdminUsersPage.module.css` (스텁 → 실제)
- Create: `src/pages/admin/VerifyPasswordModal.tsx` + `VerifyPasswordModal.module.css`

**Interfaces:**

- Consumes: `adminApi.listUsers/setStatus/changeRole/deleteUser/resetPassword`, `authApi.verifyPassword`, `useToast`, `parseApiError`, `Button/Input/Icon/Alert`.
- Produces: 사용자 표 + 검색 + 액션.

- [ ] **Step 1: VerifyPasswordModal 작성**

민감작업(강등·삭제) 전 비밀번호 재확인 모달. props: `onConfirm(): void`(검증 통과 시), `onClose()`, `title`. 내부에서 `authApi.verifyPassword(pw)` 호출 → 성공 시 onConfirm, 실패(401) 시 에러 표시.

```tsx
interface Props {
  title: string
  onConfirm: () => void
  onClose: () => void
}
// Input(password) + Alert(error) + Button(확인/취소). verifyPassword 성공 → onConfirm(); 실패 → setError('비밀번호가 일치하지 않습니다.')
```

CSS: 오버레이(`position:fixed; inset:0; background:rgba(0,0,0,.4)`) + 중앙 카드.

- [ ] **Step 2: AdminUsersPage 구현**

상태: `users: AdminUser[]`, `query`, `page`, `total`, `loading`, `pendingAction`(재인증 대기 액션). 마운트/검색 시 `adminApi.listUsers(query, page)` → `setUsers(res.data.data.content)`.

표 컬럼: 이메일 / 닉네임 / 권한(role 배지) / 상태(활성·정지 배지, 동적 색은 인라인 최소 허용 또는 variant 클래스) / 가입일(`formatDate`) / 액션 버튼들.

행 액션:

- **정지/활성 토글**: `adminApi.setStatus(id, !isActive)` → 성공 토스트 + 목록 갱신. (재인증 불필요)
- **강등/승격**: role USER↔ADMIN. **재인증 모달** 통과 후 `adminApi.changeRole(id, next)`.
- **삭제**: **재인증 모달** 통과 후 `adminApi.deleteUser(id)` → 목록에서 사라짐(소프트삭제).
- **비번 초기화**: `adminApi.resetPassword(id)` → 반환된 `temporaryPassword`를 모달/Alert로 1회 노출("이 비번을 사용자에게 전달하세요. 다시 볼 수 없습니다."). 클립보드 복사 버튼(`clipboard` 아이콘).

에러 처리: 백엔드가 `SELF_FORBIDDEN`(본인)·`ADMIN_CANNOT_WITHDRAW`·`LAST_ADMIN` 등 409를 주면 `parseApiError`로 메시지 표시(토스트). 예: 본인 계정 행의 강등/정지/삭제 버튼은 눌러도 409 → "본인 계정에는 할 수 없습니다" 토스트. (선택: 본인 행은 액션 버튼 disabled 처리 — `user.id === 현재로그인 id` 비교. 현재 사용자 id는 `useAuth().user!.id`.)

검색: 상단 Input(`search` 아이콘) + 입력 시 debounce 또는 폼 제출로 `listUsers` 재호출.
페이지네이션: `total`(totalElements)/`totalPages` 기반 이전/다음 버튼(간단).

- [ ] **Step 3: 게이트 + 수동확인**

Run: `cd /d/workspace/neulbom-web/neulbom-nook-web && npx tsc --noEmit && npm run lint`
수동(배포 백엔드 대상, `npm run dev`): tass 로그인 → /admin/users → 목록 조회 / 검색 / 테스트계정 정지→활성 / 비번초기화(임시비번 노출) / 강등·삭제 시 재인증 모달 / 본인 계정 액션 시 409 안내.

- [ ] **Step 4: 커밋**

```bash
git add src/pages/admin/AdminUsersPage.tsx src/pages/admin/AdminUsersPage.module.css src/pages/admin/VerifyPasswordModal.tsx src/pages/admin/VerifyPasswordModal.module.css
git commit -m "feat(admin): 사용자 관리 화면 — 목록/검색/정지/강등/삭제/비번초기화 + 재인증"
```

---

## MVP 완료 기준

- `/admin/login`에서 tass 로그인 → `/admin/users` 진입(비ADMIN은 차단).
- 사용자 목록/검색, 정지↔활성, 강등/승격(재인증), 소프트삭제(재인증), 비번 강제초기화(임시비번 1회 노출)가 브라우저 클릭으로 동작.
- 본인/마지막 관리자 보호(백엔드 409)가 화면에서 안내됨.
- `npx tsc --noEmit` + `npm run lint` 0 에러. DESIGN.md 토큰·CSS Modules·11px 규칙 준수.

## 다음 (분리)

- 대시보드(`/admin` 통계) + 감사 로그 화면 — 백엔드 Plan 3(`/admin/stats`, `/admin/audit-logs`) 이후.
- 하드닝(Plan 4).
- 소비자 앱에서 관리자 진입 링크는 넣지 않음(관리자는 `/admin/login` 직접 접근).
