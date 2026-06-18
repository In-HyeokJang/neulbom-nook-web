function Pulse({ style }: { style?: React.CSSProperties }) {
  return (
    <div
      style={{
        background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
        backgroundSize: '200% 100%',
        borderRadius: '8px',
        animation: 'shimmer 1.4s infinite',
        ...style,
      }}
    />
  )
}

export function HeroCardSkeleton() {
  return (
    <div style={{ margin: '0 16px 12px', borderRadius: '20px', overflow: 'hidden' }}>
      <Pulse style={{ height: '200px', borderRadius: '20px' }} />
      <style>{`@keyframes shimmer { to { background-position: -200% 0; } }`}</style>
    </div>
  )
}

export function DeviceListSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '0 16px' }}>
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          style={{
            background: '#fff',
            borderRadius: '14px',
            padding: '14px',
            display: 'flex',
            gap: '12px',
            alignItems: 'center',
            border: '1px solid #E5E7EB',
          }}
        >
          <Pulse style={{ width: '40px', height: '40px', borderRadius: '12px', flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <Pulse style={{ height: '14px', width: '60%', marginBottom: '8px' }} />
            <Pulse style={{ height: '11px', width: '40%' }} />
          </div>
        </div>
      ))}
      <style>{`@keyframes shimmer { to { background-position: -200% 0; } }`}</style>
    </div>
  )
}

export function CardSkeleton() {
  return (
    <div
      style={{
        background: '#fff',
        borderRadius: '14px',
        padding: '16px',
        border: '1px solid #E5E7EB',
      }}
    >
      <Pulse style={{ height: '14px', width: '40%', marginBottom: '12px' }} />
      <Pulse style={{ height: '11px', width: '70%', marginBottom: '8px' }} />
      <Pulse style={{ height: '80px', width: '100%' }} />
      <style>{`@keyframes shimmer { to { background-position: -200% 0; } }`}</style>
    </div>
  )
}

export function SensorCardSkeleton() {
  return (
    <div style={{ padding: '0 16px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            style={{
              background: '#fff',
              borderRadius: '12px',
              padding: '12px',
              border: '1px solid #E5E7EB',
            }}
          >
            <Pulse style={{ height: '20px', width: '50%', marginBottom: '8px' }} />
            <Pulse style={{ height: '13px', width: '70%' }} />
          </div>
        ))}
      </div>
      <style>{`@keyframes shimmer { to { background-position: -200% 0; } }`}</style>
    </div>
  )
}
