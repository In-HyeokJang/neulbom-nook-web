/**
 * 공통 Tailwind 클래스 상수
 *
 * JSP의 common.css 역할.
 * 반복되는 클래스 조합에 이름을 붙여 한 곳에서 관리합니다.
 * 사용법: className={cx.pageTitle}
 */

// ─── 타이포그래피 ────────────────────────────────────────────────────────────
export const text = {
  pageTitle: 'text-lg font-semibold text-slate-900',
  sectionTitle: 'text-sm font-semibold text-slate-700',
  body: 'text-sm text-slate-600',
  bodyBold: 'text-sm font-medium text-slate-900',
  caption: 'text-xs text-slate-500',
  hint: 'text-xs text-slate-400',
  mono: 'font-mono text-sm text-slate-900',
  link: 'text-blue-600 hover:underline font-medium',
}

// ─── 레이아웃 ────────────────────────────────────────────────────────────────
export const layout = {
  page: 'flex flex-col gap-5', // 페이지 최상위 컨테이너
  section: 'flex flex-col gap-4', // 섹션 내부
  row: 'flex items-center justify-between',
  rowGap: 'flex items-center gap-2',
}

// ─── 인터랙티브 ──────────────────────────────────────────────────────────────
export const interactive = {
  focus: 'focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500',
}

// ─── 상태 색상 (중요도별 배경 + 테두리 + 텍스트 세트) ───────────────────────
export const alertStyle = {
  error: 'bg-red-50 border border-red-200 text-red-700',
  warning: 'bg-amber-50 border border-amber-200 text-amber-700',
  success: 'bg-green-50 border border-green-200 text-green-700',
  info: 'bg-blue-50 border border-blue-200 text-blue-700',
}
