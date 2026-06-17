import { type ButtonHTMLAttributes } from 'react'

/**
 * info 추가: 물주기·알림 등 파랑 계열 액션에 사용
 * ghost: 보더 없는 텍스트 전용 버튼 (로그아웃 등)
 */
type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'info'
type Size = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
}

/**
 * 공용 버튼 컴포넌트 — 아웃라인(외곽선) 스타일.
 * 배경은 투명, 기능에 따라 테두리·글씨 색만 다르게 적용한다.
 *
 * - primary  : 초록 (저장, 등록, 확인)
 * - info     : 파랑 (물주기, 정보성 액션)
 * - secondary: 회색 (설정보기, 취소 등 보조)
 * - danger   : 빨강 (삭제, 비활성 등 위험)
 * - ghost    : 테두리 없는 텍스트 전용 (로그아웃 등)
 */
const variantClass: Record<Variant, string> = {
  primary:
    'bg-transparent border border-green-600 text-green-700 hover:bg-green-50 active:bg-green-100',
  info: 'bg-transparent border border-blue-500 text-blue-700 hover:bg-blue-50 active:bg-blue-100',
  secondary:
    'bg-transparent border border-gray-300 text-gray-600 hover:bg-gray-50 active:bg-gray-100',
  danger: 'bg-transparent border border-red-500 text-red-600 hover:bg-red-50 active:bg-red-100',
  ghost: 'bg-transparent border-transparent text-gray-500 hover:bg-gray-100 active:bg-gray-200',
}

const sizeClass: Record<Size, string> = {
  sm: 'text-sm px-4 py-2 rounded-lg min-h-[38px]',
  md: 'text-base px-5 py-2.5 rounded-xl min-h-[46px]',
  lg: 'text-base px-6 py-3.5 rounded-xl min-h-[54px] font-semibold',
}

export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  children,
  className = '',
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={`
        inline-flex items-center justify-center gap-2 font-medium border
        transition-all duration-150 cursor-pointer select-none
        disabled:opacity-40 disabled:cursor-not-allowed
        ${variantClass[variant]} ${sizeClass[size]} ${className}
      `}
    >
      {loading && (
        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
        </svg>
      )}
      {children}
    </button>
  )
}
