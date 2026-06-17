import { type InputHTMLAttributes } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
}

/**
 * 공용 텍스트 입력 컴포넌트.
 * 농부 사용자를 위해 입력창 높이를 충분히 크게(52px) 유지한다.
 *
 * @param label - 라벨 텍스트
 * @param error - 오류 메시지 (있을 때 빨간 테두리)
 * @param hint  - 힌트 텍스트 (오류 없을 때 표시)
 */
export default function Input({ label, error, hint, id, className = '', ...props }: InputProps) {
  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label htmlFor={id} className="text-sm font-semibold text-gray-700">
          {label}
          {props.required && <span className="text-green-600 ml-1">*</span>}
        </label>
      )}
      <input
        id={id}
        {...props}
        className={`
          w-full bg-white border rounded-xl px-4 py-3.5 text-base text-gray-900
          placeholder:text-gray-400 outline-none min-h-[52px]
          focus:border-green-500 focus:ring-2 focus:ring-green-500/20
          disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed
          transition-all duration-150
          ${
            error
              ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
              : 'border-gray-300 hover:border-gray-400'
          }
          ${className}
        `}
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!error && hint && <p className="text-sm text-gray-400">{hint}</p>}
    </div>
  )
}
