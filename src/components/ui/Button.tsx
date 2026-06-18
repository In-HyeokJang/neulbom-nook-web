import { type ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
}

const variantStyle: Record<Variant, React.CSSProperties> = {
  primary: { background: '#22C55E', color: '#fff', border: 'none' },
  secondary: { background: '#fff', color: '#111', border: '1.5px solid #E5E7EB' },
  ghost: { background: 'transparent', color: '#666', border: 'none' },
  danger: { background: 'transparent', color: '#EF4444', border: '1.5px solid #FECACA' },
}

const sizeStyle: Record<Size, React.CSSProperties> = {
  sm: { fontSize: '13px', padding: '8px 16px', borderRadius: '10px', minHeight: '36px' },
  md: { fontSize: '14px', padding: '10px 20px', borderRadius: '12px', minHeight: '44px' },
  lg: {
    fontSize: '15px',
    padding: '14px 24px',
    borderRadius: '14px',
    minHeight: '52px',
    fontWeight: 700,
  },
}

export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  children,
  style,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        fontWeight: 600,
        fontFamily: 'inherit',
        cursor: disabled || loading ? 'not-allowed' : 'pointer',
        opacity: disabled || loading ? 0.45 : 1,
        transition: 'opacity 150ms, transform 100ms',
        outline: 'none',
        ...variantStyle[variant],
        ...sizeStyle[size],
        ...style,
      }}
    >
      {loading && (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          style={{ animation: 'spin 0.8s linear infinite', flexShrink: 0 }}
        >
          <circle
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="3"
            strokeOpacity="0.3"
          />
          <path
            d="M12 2a10 10 0 0110 10"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      )}
      {children}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </button>
  )
}
