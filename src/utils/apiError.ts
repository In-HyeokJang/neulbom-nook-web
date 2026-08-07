import axios from 'axios'

const ERROR_MESSAGES: Record<string, string> = {
  EMAIL_DUPLICATE: '이미 사용 중인 이메일입니다.',
  VALIDATION_ERROR: '입력값을 확인해주세요.',
  DATA_CONFLICT: '데이터 충돌이 발생했습니다.',
  INVALID_CREDENTIALS: '이메일 또는 비밀번호가 올바르지 않습니다.',
  INVALID_TOKEN: '인증 토큰이 유효하지 않습니다.',
  TOKEN_EXPIRED: '인증이 만료됐습니다. 다시 로그인해주세요.',
  RATE_LIMIT_EXCEEDED: '로그인 시도가 너무 많습니다. 15분 후 다시 시도해주세요.',
  DEVICE_NOT_FOUND: '기기를 찾을 수 없습니다.',
  SETTING_NOT_FOUND: '기기 설정을 찾을 수 없습니다.',
  USER_NOT_FOUND: '사용자를 찾을 수 없습니다.',
  MQTT_DISABLED: '현재 기기 제어 서비스를 이용할 수 없습니다.',
  // 서버가 브로커까지 명령을 넘기지 못한 경우(API-6). 예전에는 이 실패가 200으로 나와서
  // "명령을 보냈습니다"가 떴다 — 물은 안 나오는데.
  MQTT_PUBLISH_FAILED: '명령을 기기로 보내지 못했습니다. 잠시 후 다시 시도해 주세요.',
  INTERNAL_ERROR: '서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.',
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
 * 그런데 급수 상한은 "몇 분 뒤에 되는지"가 안내의 핵심이고, 그 숫자는 서버만 안다.
 * 클라이언트가 계산할 수 없는 값이 들어 있는 문구만 예외로 통과시킨다.
 */
const SERVER_MESSAGE_CODES = new Set(['WATERING_COOLDOWN', 'WATERING_DAILY_LIMIT'])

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
    // 429 는 로그인 브루트포스 차단에도, 급수 상한에도 쓰인다. 코드가 없을 때만
    // 로그인 쪽 문구로 떨어뜨린다 — 위에서 코드가 잡히면 여기까지 오지 않는다.
    if (err.response?.status === 429) return ERROR_MESSAGES.RATE_LIMIT_EXCEEDED
    if (err.response?.status === 401) return ERROR_MESSAGES.TOKEN_EXPIRED
    if (err.response?.status === 404) return '요청한 항목을 찾을 수 없습니다.'
    if (err.response?.status === 503) return ERROR_MESSAGES.MQTT_DISABLED
  }
  return fallback
}
