/**
 * Device Key 표시용 마스킹 유틸.
 *
 * deviceKey는 기기 인증에 쓰이는 민감값이라 화면에 평문으로 남기지 않는다.
 * 등록 직후 1회(reveal)를 제외하면 어디서든 뒤 4자만 남기고 가린다.
 * (목록 API 응답에서 키 자체를 빼는 근본 하드닝은 nook-api 몫 — 여기선 프론트 노출만 줄인다.)
 */

/** 마스킹에 쓰는 점 개수 — 실제 키 길이를 숨기려 길이와 무관하게 고정한다. */
const MASK_DOTS = 8

/**
 * 키를 `••••••••1234` 형태로 가린다. 뒤 4자만 노출.
 * @param key - 원본 Device Key
 * @returns 앞부분은 고정 개수의 점, 마지막 4자만 표시한 문자열
 */
export function maskDeviceKey(key: string): string {
  if (!key) return ''
  const tail = key.slice(-4)
  return '•'.repeat(MASK_DOTS) + tail
}
