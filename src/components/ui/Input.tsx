import { type InputHTMLAttributes } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
}

export default function Input({ label, error, hint, id, className = '', ...props }: InputProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-xs font-medium text-slate-600">
          {label}
          {props.required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}
      <input
        id={id}
        {...props}
        className={`
          w-full bg-white border rounded-lg px-3 py-2 text-sm text-slate-900
          placeholder:text-slate-400 outline-none
          focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10
          disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed
          transition-all duration-150
          ${error ? 'border-red-400 focus:border-red-500 focus:ring-red-500/10' : 'border-slate-200'}
          ${className}
        `}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
      {!error && hint && <p className="text-xs text-slate-400">{hint}</p>}
    </div>
  )
}
