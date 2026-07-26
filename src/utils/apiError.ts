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
  INTERNAL_ERROR: '서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.',
  PASSWORD_MISMATCH: '비밀번호가 일치하지 않습니다.',
  SELF_FORBIDDEN: '본인 계정에는 이 작업을 할 수 없습니다.',
  ADMIN_CANNOT_WITHDRAW: '관리자 계정은 탈퇴할 수 없습니다.',
  LAST_ADMIN: '마지막 관리자 계정은 이 작업을 할 수 없습니다.',
}

export function parseApiError(err: unknown, fallback = '오류가 발생했습니다.'): string {
  if (axios.isAxiosError(err)) {
    const code = err.response?.data?.error?.code as string | undefined
    if (code && ERROR_MESSAGES[code]) return ERROR_MESSAGES[code]
    if (err.response?.status === 429) return ERROR_MESSAGES.RATE_LIMIT_EXCEEDED
    if (err.response?.status === 401) return ERROR_MESSAGES.TOKEN_EXPIRED
    if (err.response?.status === 404) return '요청한 항목을 찾을 수 없습니다.'
    if (err.response?.status === 503) return ERROR_MESSAGES.MQTT_DISABLED
  }
  return fallback
}
