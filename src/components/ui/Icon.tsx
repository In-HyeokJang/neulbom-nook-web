import type { CSSProperties } from 'react'

/**
 * 통일된 SVG 라인 아이콘 시스템.
 *
 * 이 프로젝트는 이모지를 UI 요소로 절대 사용하지 않는다 (OS/브라우저마다
 * 렌더링이 달라 데모·IR 품질을 해침). 모든 아이콘은 이 컴포넌트를 통해서만 쓴다.
 *
 * - 24x24 viewBox 기준, stroke 방식 (currentColor 상속 → 색상은 부모 color로 제어)
 * - 점(dot) 표현은 `h.01` 패턴 + strokeLinecap="round" 로 렌더
 */
export type IconName =
  | 'home'
  | 'grid'
  | 'bell'
  | 'sliders'
  | 'gear'
  | 'droplet'
  | 'thermometer'
  | 'snowflake'
  | 'leaf'
  | 'wifiOff'
  | 'check'
  | 'checkCircle'
  | 'alertTriangle'
  | 'info'
  | 'x'
  | 'chevronRight'
  | 'chevronLeft'
  | 'chevronDown'
  | 'plus'
  | 'copy'
  | 'clipboard'
  | 'inbox'
  | 'mail'
  | 'device'
  | 'logout'
  | 'sun'
  | 'users'
  | 'search'
  | 'shield'
  | 'ban'
  | 'key'
  | 'trash'
  | 'chart'
  | 'list'

/** 아이콘별 path 데이터 (단일 색, stroke 렌더) */
const PATHS: Record<IconName, string> = {
  home: 'M4 12l8-8 8 8M6 10.5V20h4v-5h4v5h4V10.5',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  bell: 'M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M14 21a2 2 0 01-4 0',
  sliders: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
  gear: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z',
  droplet: 'M12 3s6 6.4 6 10.5A6 6 0 016 13.5C6 9.4 12 3 12 3z',
  thermometer: 'M14 14.76V5a2 2 0 00-4 0v9.76a4 4 0 104 0z',
  snowflake: 'M12 2v20M4.5 7.5l15 9M19.5 7.5l-15 9M12 6l3-2M12 6L9 4M12 18l3 2M12 18l-3 2',
  leaf: 'M4 20c0-9 7-16 16-16 0 9-7 16-16 16zM4 20C9 15 13 11 17 9',
  wifiOff:
    'M2 8.8a15 15 0 015-3M18 8.8a15 15 0 00-3.6-2.1M5 12.9a10 10 0 015-2.8M8.5 16.4a5 5 0 017 0M12 20h.01M2 2l20 20',
  check: 'M5 13l4 4L19 7',
  checkCircle: 'M12 3a9 9 0 100 18 9 9 0 000-18zM8.5 12.5l2.5 2.5 4.5-5',
  alertTriangle: 'M12 3.5l9 16H3zM12 10v4M12 17h.01',
  info: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v5M12 8h.01',
  x: 'M6 6l12 12M18 6L6 18',
  chevronRight: 'M9 5l7 7-7 7',
  chevronLeft: 'M15 19l-7-7 7-7',
  chevronDown: 'M6 9l6 6 6-6',
  plus: 'M12 5v14M5 12h14',
  copy: 'M9 9h11v11H9zM5 15V5a2 2 0 012-2h8',
  clipboard:
    'M9 4h6v3H9zM9 5.5H7a2 2 0 00-2 2V19a2 2 0 002 2h10a2 2 0 002-2V7.5a2 2 0 00-2-2h-2M9 12h6M9 16h4',
  inbox: 'M4 13h4l1.5 3h5L16 13h4M4 13l2.5-8h11L20 13v5a2 2 0 01-2 2H6a2 2 0 01-2-2z',
  mail: 'M4 5h16a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V6a1 1 0 011-1zM3.5 6.5l8.5 6 8.5-6',
  device: 'M7 7h10v10H7zM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3',
  logout: 'M15 12H4M11 8l-4 4 4 4M13 4h5a1 1 0 011 1v14a1 1 0 01-1 1h-5',
  sun: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  users:
    'M17 21v-2a4 4 0 00-4-4H7a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-4.35-4.35',
  shield: 'M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6l7-3z',
  ban: 'M12 3a9 9 0 100 18 9 9 0 000-18zM5.6 5.6l12.8 12.8',
  key: 'M14 7a4 4 0 11-3.8 5.2L4 18.4V21h2.6l.9-.9H10v-2h1.9l.9-.9A4 4 0 0014 7z',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  chart: 'M4 19V10M9 19V5M14 19v-7M19 19V8',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
}

interface IconProps {
  name: IconName
  /** 아이콘 한 변 크기(px). 기본 20 */
  size?: number
  /** 선 두께. 기본 1.8 */
  strokeWidth?: number
  style?: CSSProperties
  className?: string
  'aria-hidden'?: boolean
}

export default function Icon({
  name,
  size = 20,
  strokeWidth = 1.8,
  style,
  className,
  'aria-hidden': ariaHidden = true,
}: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0, display: 'block', ...style }}
      className={className}
      aria-hidden={ariaHidden}
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
