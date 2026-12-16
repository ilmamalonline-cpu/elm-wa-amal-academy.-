// components/ui/Alert.tsx
//
// One feedback pattern for the whole platform. Before this, every form wrote
// its own <p role="alert"> with slightly different padding, colour and text
// size, so the same message looked different on every screen.
//
// tone="danger" is announced immediately (role="alert"); success and info are
// announced politely (role="status"), which is the difference between "you got
// something wrong" and "that saved".

export type AlertTone = 'danger' | 'success' | 'info'

export function Alert({ tone, children, className }: {
  tone: AlertTone
  children: React.ReactNode
  className?: string
}) {
  return (
    <p role={tone === 'danger' ? 'alert' : 'status'} className={`alert alert-${tone}${className ? ` ${className}` : ''}`}>
      {children}
    </p>
  )
}
