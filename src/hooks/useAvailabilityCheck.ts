import { useEffect, useRef, useState } from 'react'

export type AvailabilityState = 'idle' | 'checking' | 'available' | 'taken' | 'error'

/** 특정 입력값에 대해 확정된 확인 결과. */
interface Resolved {
  value: string
  state: 'available' | 'taken' | 'error'
}

/**
 * 입력값의 사용 가능 여부를 서버에 확인하는 훅. (이메일/닉네임 중복 확인)
 *
 * - 타이핑마다 요청하지 않도록 debounce 한다.
 * - **응답 도착 순서가 뒤바뀌어도 안전하다.** 결과를 "어떤 값에 대한 결과인지"와 함께 저장하고,
 *   현재 입력값과 일치할 때만 반영한다. 이게 없으면 느린 옛 요청의 응답이 최신 결과를 덮어쓴다.
 * - `idle`/`checking`은 상태로 저장하지 않고 **렌더 중에 파생**한다.
 *   (effect 안에서 동기 setState를 하면 불필요한 재렌더 + 린트 위반)
 *
 * @param value   확인할 값
 * @param enabled 확인을 수행할 조건 (형식 검증 통과 여부 등)
 * @param check   실제 확인 함수 — available(true/false)을 반환
 * @param delay   debounce 지연(ms)
 */
export function useAvailabilityCheck(
  value: string,
  enabled: boolean,
  check: (v: string) => Promise<boolean>,
  delay = 450,
): AvailabilityState {
  const [resolved, setResolved] = useState<Resolved | null>(null)
  /** 가장 마지막으로 요청한 값 — 늦게 도착한 옛 응답을 버리기 위해 사용 */
  const latestRef = useRef('')

  useEffect(() => {
    if (!enabled || !value) return

    latestRef.current = value
    const requested = value

    const timer = setTimeout(() => {
      check(requested)
        .then((available) => {
          if (latestRef.current !== requested) return
          setResolved({ value: requested, state: available ? 'available' : 'taken' })
        })
        .catch(() => {
          if (latestRef.current !== requested) return
          // 확인에 실패해도 가입을 막지는 않는다 — 최종 판단은 서버가 한다.
          setResolved({ value: requested, state: 'error' })
        })
    }, delay)

    return () => clearTimeout(timer)
  }, [value, enabled, check, delay])

  // 렌더 중 파생: 확인 대상이 아니면 idle, 현재 값에 대한 결과가 있으면 그것, 없으면 확인 중.
  if (!enabled || !value) return 'idle'
  if (resolved?.value === value) return resolved.state
  return 'checking'
}
