/**
 * 이메일 도메인 상수.
 *
 * `EmailField.tsx`가 아니라 별도 파일에 두는 이유: 컴포넌트 파일이 컴포넌트 외의 값을 export 하면
 * Fast Refresh가 동작하지 않는다(react-refresh/only-export-components).
 */

/** 국내 사용자 비중이 높은 순으로 배치한 자주 쓰는 도메인. */
export const EMAIL_DOMAINS = [
  'gmail.com',
  'naver.com',
  'daum.net',
  'hanmail.net',
  'kakao.com',
  'nate.com',
  'outlook.com',
  'icloud.com',
] as const

/** select에서 "직접 입력" 모드를 나타내는 특수값. 실제 도메인과 겹치지 않는다. */
export const DIRECT_INPUT = 'DIRECT'
