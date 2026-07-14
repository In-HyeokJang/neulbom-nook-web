import { useSyncExternalStore } from 'react'

export type Breakpoint = 'mobile' | 'tablet' | 'desktop'

/** 컨테이너 최대 폭 — AppLayout 및 각 페이지가 공통으로 사용 */
export const CONTAINER_WIDTH: Record<Breakpoint, number> = {
  mobile: 430,
  tablet: 720,
  desktop: 1080,
}

const TABLET_QUERY = '(min-width: 768px)'
const DESKTOP_QUERY = '(min-width: 1024px)'

function getBreakpoint(): Breakpoint {
  if (typeof window === 'undefined') return 'mobile'
  if (window.matchMedia(DESKTOP_QUERY).matches) return 'desktop'
  if (window.matchMedia(TABLET_QUERY).matches) return 'tablet'
  return 'mobile'
}

function subscribe(callback: () => void) {
  const tablet = window.matchMedia(TABLET_QUERY)
  const desktop = window.matchMedia(DESKTOP_QUERY)
  tablet.addEventListener('change', callback)
  desktop.addEventListener('change', callback)
  return () => {
    tablet.removeEventListener('change', callback)
    desktop.removeEventListener('change', callback)
  }
}

/**
 * 현재 화면 폭에 따른 브레이크포인트를 반환한다.
 * mobile: ~767px, tablet: 768~1023px, desktop: 1024px~
 */
export function useBreakpoint() {
  const bp = useSyncExternalStore(subscribe, getBreakpoint, () => 'mobile' as Breakpoint)
  return {
    bp,
    isMobile: bp === 'mobile',
    isTablet: bp === 'tablet',
    isDesktop: bp === 'desktop',
    isTabletUp: bp !== 'mobile',
    containerWidth: CONTAINER_WIDTH[bp],
  }
}
