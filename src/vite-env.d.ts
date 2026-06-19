/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** OCI API 서버 기본 URL. 미설정 시 Vite 개발 프록시 사용. 예: https://1.2.3.4.nip.io */
  readonly VITE_API_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
