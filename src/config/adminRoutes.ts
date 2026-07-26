/**
 * 관리자 섹션 베이스 경로. 추측 난이도를 위해 /admin 대신 사용한다.
 * 주의: SPA라 이 경로는 빌드 번들에 노출된다 — 보안의 핵심이 아니라(서버 ROLE_ADMIN이 진짜 방어),
 * 봇 스캔 노이즈를 줄이는 정도의 부가 조치다. 바꾸려면 이 한 줄만 고치면 된다.
 */
export const ADMIN_BASE = '/neulbom-backoffice'

/** 관리자 하위 경로 생성. adminPath('users') → '/neulbom-backoffice/users' */
export const adminPath = (sub = '') => (sub ? `${ADMIN_BASE}/${sub}` : ADMIN_BASE)
