import { type InputHTMLAttributes } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
}

export default function Input({
  label,
  error,
  hint,
  id,
  className = '',
  style,
  ...props
}: InputProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      {label && (
        <label htmlFor={id} style={{ fontSize: '13px', fontWeight: 600, color: '#444' }}>
          {label}
          {props.required && <span style={{ color: '#22C55E', marginLeft: '3px' }}>*</span>}
        </label>
      )}
      <input
        id={id}
        {...props}
        className={className}
        style={{
          width: '100%',
          background: '#fff',
          border: `1.5px solid ${error ? '#EF4444' : '#E5E7EB'}`,
          borderRadius: '12px',
          padding: '12px 16px',
          fontSize: '15px',
          color: '#111',
          outline: 'none',
          minHeight: '50px',
          fontFamily: 'inherit',
          transition: 'border-color 150ms, box-shadow 150ms',
          ...style,
        }}
        onFocus={(e) => {
          e.currentTarget.style.borderColor = error ? '#EF4444' : '#22C55E'
          e.currentTarget.style.boxShadow = error
            ? '0 0 0 3px rgba(239,68,68,0.1)'
            : '0 0 0 3px rgba(34,197,94,0.12)'
          props.onFocus?.(e)
        }}
        onBlur={(e) => {
          e.currentTarget.style.borderColor = error ? '#EF4444' : '#E5E7EB'
          e.currentTarget.style.boxShadow = 'none'
          props.onBlur?.(e)
        }}
      />
      {error && <p style={{ fontSize: '12px', color: '#EF4444' }}>{error}</p>}
      {!error && hint && <p style={{ fontSize: '12px', color: '#999' }}>{hint}</p>}
    </div>
  )
}
