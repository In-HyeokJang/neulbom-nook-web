import { type InputHTMLAttributes } from 'react'
import s from './Input.module.css'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
}

export default function Input({ label, error, hint, id, className, style, ...props }: InputProps) {
  const inputClass = [s.input, error ? s.hasError : '', className].filter(Boolean).join(' ')

  return (
    <div className={s.field}>
      {label && (
        <label htmlFor={id} className={s.label}>
          {label}
          {props.required && <span className={s.required}>*</span>}
        </label>
      )}
      <input id={id} {...props} className={inputClass} style={style} />
      {error && <p className={s.errorText}>{error}</p>}
      {!error && hint && <p className={s.hint}>{hint}</p>}
    </div>
  )
}
