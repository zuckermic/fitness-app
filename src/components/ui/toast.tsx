'use client'

import * as React from 'react'
import { X, CheckCircle2, AlertCircle, Info, AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'

export type ToastVariant = 'default' | 'success' | 'error' | 'warning' | 'info'

export interface ToastProps {
  id: string
  title?: string
  description?: string
  variant?: ToastVariant
  duration?: number
}

interface ToastContextValue {
  toasts: ToastProps[]
  toast: (props: Omit<ToastProps, 'id'>) => void
  dismiss: (id: string) => void
}

const ToastContext = React.createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastProps[]>([])

  const dismiss = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const toast = React.useCallback(
    ({ duration = 4000, ...props }: Omit<ToastProps, 'id'>) => {
      const id = Math.random().toString(36).slice(2)
      setToasts((prev) => [...prev, { ...props, id, duration }])
      if (duration > 0) {
        setTimeout(() => dismiss(id), duration)
      }
    },
    [dismiss]
  )

  return (
    <ToastContext.Provider value={{ toasts, toast, dismiss }}>
      {children}
      <ToastViewport toasts={toasts} dismiss={dismiss} />
    </ToastContext.Provider>
  )
}

export function useToastContext() {
  const ctx = React.useContext(ToastContext)
  if (!ctx) throw new Error('useToastContext must be used within ToastProvider')
  return ctx
}

const variantConfig: Record<
  ToastVariant,
  { icon: React.ReactNode; classes: string }
> = {
  default: {
    icon: <Info className="h-4 w-4 text-zinc-400" />,
    classes: 'border-zinc-700 bg-zinc-900',
  },
  success: {
    icon: <CheckCircle2 className="h-4 w-4 text-emerald-400" />,
    classes: 'border-emerald-800/60 bg-zinc-900',
  },
  error: {
    icon: <AlertCircle className="h-4 w-4 text-red-400" />,
    classes: 'border-red-800/60 bg-zinc-900',
  },
  warning: {
    icon: <AlertTriangle className="h-4 w-4 text-amber-400" />,
    classes: 'border-amber-800/60 bg-zinc-900',
  },
  info: {
    icon: <Info className="h-4 w-4 text-indigo-400" />,
    classes: 'border-indigo-800/60 bg-zinc-900',
  },
}

function ToastItem({
  id,
  title,
  description,
  variant = 'default',
  dismiss,
}: ToastProps & { dismiss: (id: string) => void }) {
  const [visible, setVisible] = React.useState(false)

  React.useEffect(() => {
    const t = requestAnimationFrame(() => setVisible(true))
    return () => cancelAnimationFrame(t)
  }, [])

  const { icon, classes } = variantConfig[variant]

  return (
    <div
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
      className={cn(
        'pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-lg border p-4 shadow-lg',
        'transition-all duration-300 ease-out',
        classes,
        visible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
      )}
    >
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0 flex-1">
        {title && (
          <p className="text-sm font-semibold text-zinc-100">{title}</p>
        )}
        {description && (
          <p className={cn('text-sm text-zinc-400', title && 'mt-0.5')}>
            {description}
          </p>
        )}
      </div>
      <button
        onClick={() => dismiss(id)}
        className="shrink-0 rounded-sm text-zinc-500 transition-colors hover:text-zinc-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        aria-label="Dismiss notification"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}

function ToastViewport({
  toasts,
  dismiss,
}: {
  toasts: ToastProps[]
  dismiss: (id: string) => void
}) {
  return (
    <div
      className="pointer-events-none fixed bottom-0 right-0 z-[100] flex max-h-screen w-full flex-col-reverse gap-2 p-4 sm:bottom-4 sm:right-4 sm:max-w-sm"
      aria-label="Notifications"
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} {...t} dismiss={dismiss} />
      ))}
    </div>
  )
}

export { ToastViewport }
