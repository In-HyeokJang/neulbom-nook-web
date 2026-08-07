/**
 * Device Key 표시용 마스킹 유틸.
 *
 * deviceKey는 기기 인증에 쓰이는 민감값이라 화면에 평문으로 남기지 않는다.
 *
 * 남은 소비처는 **기기 등록 직후 화면 하나뿐**이다. 조회 API 는 이제 이 값을 아예 보내지
 * 않으므로(API-4) 목록·상세에서는 가릴 대상 자체가 없다. 등록 화면은 사용자가 키를 받아
 * 적어야 하는 자리라, 보기 전까지 가려 두고 reveal 버튼으로 여는 용도로만 쓴다.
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
