import axios from 'axios'

const ERROR_MESSAGES: Record<string, string> = {
  EMAIL_DUPLICATE: '이미 사용 중인 이메일입니다.',
  VALIDATION_ERROR: '입력값을 확인해주세요.',
  DATA_CONFLICT: '데이터 충돌이 발생했습니다.',
  INVALID_CREDENTIALS: '이메일 또는 비밀번호가 올바르지 않습니다.',
  INVALID_TOKEN: '인증 토큰이 유효하지 않습니다.',
  TOKEN_EXPIRED: '인증이 만료됐습니다. 다시 로그인해주세요.',
  // 이제 로그인 말고도 여러 경로가 이 코드를 쓴다(API-9). 서버가 "무엇을 하다 막혔는지"를
  // 담은 문구를 보내므로 SERVER_MESSAGE_CODES 로 그걸 우선 쓴다. 아래는 본문이 없을 때의 기본값.
  RATE_LIMIT_EXCEEDED: '요청이 너무 많습니다. 잠시 후 다시 시도해주세요.',
  DEVICE_NOT_FOUND: '기기를 찾을 수 없습니다.',
  SETTING_NOT_FOUND: '기기 설정을 찾을 수 없습니다.',
  USER_NOT_FOUND: '사용자를 찾을 수 없습니다.',
  MQTT_DISABLED: '현재 기기 제어 서비스를 이용할 수 없습니다.',
  // 서버가 브로커까지 명령을 넘기지 못한 경우(API-6). 예전에는 이 실패가 200으로 나와서
  // "명령을 보냈습니다"가 떴다 — 물은 안 나오는데.
  MQTT_PUBLISH_FAILED: '명령을 기기로 보내지 못했습니다. 잠시 후 다시 시도해 주세요.',
  INTERNAL_ERROR: '서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.',
  // 관리자 강제 초기화의 메일 발송 실패(API-19). 예전에는 실패해도 "발송 완료"가 떠서,
  // 관리자가 그 말을 사용자에게 전하고 사용자는 오지 않는 메일을 기다렸다.
  MAIL_DELIVERY_FAILED:
    '메일을 보내지 못했습니다. 재설정 링크는 발급되지 않았으니 잠시 후 다시 시도해 주세요.',
  // 잘못 만들어진 요청(API-17). 정상 화면에서는 뜨지 않는다 — 뜬다면 프론트 버그다.
  MALFORMED_REQUEST: '요청 형식이 올바르지 않습니다.',
  INVALID_PARAMETER: '입력값을 확인해주세요.',
  MISSING_PARAMETER: '필요한 값이 빠졌습니다.',
  // 센서 조회 범위 상한(API-13). 화면은 최대 7일까지만 요청하므로 정상 사용에서는 안 뜬다.
  INVALID_TIME_RANGE: '조회 기간이 올바르지 않습니다.',
  TIME_RANGE_TOO_WIDE: '조회 기간이 너무 깁니다. 기간을 줄여서 다시 시도해 주세요.',
  PASSWORD_MISMATCH: '비밀번호가 일치하지 않습니다.',
  SELF_FORBIDDEN: '본인 계정에는 이 작업을 할 수 없습니다.',
  ADMIN_CANNOT_WITHDRAW: '관리자 계정은 탈퇴할 수 없습니다.',
  LAST_ADMIN: '마지막 관리자 계정은 이 작업을 할 수 없습니다.',
  // 수동 급수 상한(API-3). 아래 SERVER_MESSAGE_CODES 로 서버 문구를 우선 쓰지만,
  // 본문이 비어 오는 경우를 대비한 기본 문구를 함께 둔다.
  WATERING_COOLDOWN: '방금 물을 줬습니다. 잠시 후 다시 시도해 주세요.',
  WATERING_DAILY_LIMIT: '오늘 물주기 한도를 모두 썼습니다. 자동 급수는 그대로 동작합니다.',
}

/**
 * 서버 문구를 그대로 보여줄 에러 코드.
 *
 * 보통은 위 표의 고정 문구를 쓴다 — 서버 문구가 개발자용일 수 있기 때문이다.
 * 예외는 **클라이언트가 알 수 없는 정보가 문구에 들어 있는** 경우다:
 *
 * - 급수 상한: "몇 분 뒤에 되는지"가 안내의 핵심인데 그 숫자는 서버만 안다.
 * - 레이트리밋: 한 코드가 로그인·메일발송·등록코드·기기명령을 모두 덮는다(API-9).
 *   무엇을 하다 막혔는지는 서버만 알고, 그걸 빼면 "요청이 너무 많습니다"만 남는다.
 */
const SERVER_MESSAGE_CODES = new Set([
  'WATERING_COOLDOWN',
  'WATERING_DAILY_LIMIT',
  'RATE_LIMIT_EXCEEDED',
])

/** 서버 문구를 그대로 노출할 때의 길이 상한. 스택트레이스 같은 게 새어 나오지 않게 한다. */
const MAX_SERVER_MESSAGE_LEN = 120

export function parseApiError(err: unknown, fallback = '오류가 발생했습니다.'): string {
  if (axios.isAxiosError(err)) {
    const code = err.response?.data?.error?.code as string | undefined
    if (code && SERVER_MESSAGE_CODES.has(code)) {
      const message = err.response?.data?.error?.message as string | undefined
      if (message && message.length <= MAX_SERVER_MESSAGE_LEN) return message
    }
    if (code && ERROR_MESSAGES[code]) return ERROR_MESSAGES[code]
    // 코드가 없는 429 만 여기로 온다 — 위에서 코드가 잡히면 도달하지 않는다.
    if (err.response?.status === 429) return ERROR_MESSAGES.RATE_LIMIT_EXCEEDED
    if (err.response?.status === 401) return ERROR_MESSAGES.TOKEN_EXPIRED
    if (err.response?.status === 404) return '요청한 항목을 찾을 수 없습니다.'
    if (err.response?.status === 503) return ERROR_MESSAGES.MQTT_DISABLED
  }
  return fallback
}
