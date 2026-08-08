/**
 * 급수 파라미터의 허용 범위와 그 근거.
 *
 * 이 숫자들은 취향이 아니라 기기 펌웨어에서 도출된 값이다. 화면에서 이 범위를 벗어난 값을
 * 고를 수 있게 두면 "저장은 됐는데 그대로 동작하지 않는" 상태가 되고, 그건 사용자가 스스로
 * 알아챌 방법이 없는 종류의 거짓말이다.
 *
 * 서버에도 같은 범위가 Bean Validation 으로 걸려 있다(nook-api WateringLimits.kt).
 * 한쪽만 바꾸면 화면에서는 고를 수 있는데 저장에서 400 이 나는 막다른 길이 생긴다.
 */

/**
 * 1회 급수 시간 상한 (초).
 * 펌웨어 `PUMP_HARD_MAX_MS = 30초`가 그 이상을 잘라낸다.
 */
export const MAX_DURATION_SEC = 30
export const MIN_DURATION_SEC = 1

/**
 * 급수 간격 하한 (분).
 *
 * 펌웨어 쿨다운이 30분이고, 원격 급수도 쿨다운 타이머를 갱신한다. 간격이 30분 이하면
 * 기기의 자동급수가 쿨다운을 영원히 통과하지 못해 "물통이 비었는지" 판단하는 안전장치가
 * 통째로 죽는다. 과습보다 이쪽이 더 위험해서 여유를 두고 60분으로 잡았다.
 */
export const MIN_INTERVAL_MIN = 60

/** 급수 간격 상한 (분) = 24시간. */
export const MAX_INTERVAL_MIN = 1440

/** 기기가 "흙이 충분히 젖었다"고 보는 기준 (%). 펌웨어 MOISTURE_OFF 와 같다. */
export const SOIL_WET_ENOUGH_PCT = 55

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)

export const clampDurationSec = (v: number) =>
  clamp(Math.round(v), MIN_DURATION_SEC, MAX_DURATION_SEC)
export const clampIntervalMin = (v: number) =>
  clamp(Math.round(v), MIN_INTERVAL_MIN, MAX_INTERVAL_MIN)

/**
 * "즉시 급수" 버튼이 보낼 급수 시간 (초).
 *
 * 설정의 급수 지속 시간을 그대로 쓴다. 예전에는 5초로 고정돼 있어서, 설정에서 10초로 바꿔도
 * 버튼은 계속 5초를 보냈다. 화면 어디에도 그 사실이 안 적혀 있어 알아챌 방법이 없었다.
 * 설정을 아직 안 읽었으면(null) 기존 기본값 5초.
 */
export function manualWaterDurationSec(waterDurationSec: number | null | undefined): number {
  return clampDurationSec(waterDurationSec ?? 5)
}

/**
 * 흙이 이미 충분히 젖었는지. 즉시 급수를 **막지는 않고** 한 번 되묻는 용도다.
 *
 * 사람이 누른 급수를 기기가 거부하면 "성공 메시지는 떴는데 물은 안 나옴"이 되어 고장으로
 * 오인된다. 그래서 방어는 거부가 아니라 정보 제공으로 한다 — 판단은 사람이 한다.
 * 토양값을 아직 못 받았으면 되묻지 않는다(모르면서 겁주지 않는다).
 */
export function isSoilAlreadyWet(soilMoisture: number | null | undefined): boolean {
  return soilMoisture != null && soilMoisture >= SOIL_WET_ENOUGH_PCT
}

/** 급수 간격을 사람이 읽는 문구로. 60분 미만은 이 화면에서 만들 수 없으므로 다루지 않는다. */
export function formatInterval(min: number): string {
  if (min % 1440 === 0) return `${min / 1440}일`
  if (min % 60 === 0) return `${min / 60}시간`
  return `${Math.floor(min / 60)}시간 ${min % 60}분`
}
