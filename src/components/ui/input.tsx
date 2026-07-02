import * as React from 'react'
import { cn } from '@/lib/utils'

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string
  startAdornment?: React.ReactNode
  endAdornment?: React.ReactNode
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, error, startAdornment, endAdornment, id, ...props }, ref) => {
    const inputId = id ?? React.useId()
    const hasAdornments = Boolean(startAdornment || endAdornment)

    return (
      <div className="w-full">
        {hasAdornments ? (
          <div className="relative flex items-center">
            {startAdornment && (
              <div className="pointer-events-none absolute left-3 flex items-center text-zinc-400">
                {startAdornment}
              </div>
            )}
            <input
              id={inputId}
              type={type}
              className={cn(
                'flex h-10 w-full rounded-md border bg-zinc-800 py-2 text-sm text-zinc-100',
                'placeholder:text-zinc-500',
                'transition-colors duration-150',
                'focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent',
                'disabled:cursor-not-allowed disabled:opacity-50',
                'file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-zinc-100',
                error
                  ? 'border-red-500 focus:ring-red-500'
                  : 'border-zinc-700 hover:border-zinc-600',
                startAdornment ? 'pl-9' : 'px-3',
                endAdornment ? 'pr-9' : 'px-3',
                className
              )}
              ref={ref}
              aria-invalid={error ? 'true' : undefined}
              aria-describedby={error ? `${inputId}-error` : undefined}
              {...props}
            />
            {endAdornment && (
              <div className="pointer-events-none absolute right-3 flex items-center text-zinc-400">
                {endAdornment}
              </div>
            )}
          </div>
        ) : (
          <input
            id={inputId}
            type={type}
            className={cn(
              'flex h-10 w-full rounded-md border bg-zinc-800 px-3 py-2 text-sm text-zinc-100',
              'placeholder:text-zinc-500',
              'transition-colors duration-150',
              'focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent',
              'disabled:cursor-not-allowed disabled:opacity-50',
              'file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-zinc-100',
              error
                ? 'border-red-500 focus:ring-red-500'
                : 'border-zinc-700 hover:border-zinc-600',
              className
            )}
            ref={ref}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? `${inputId}-error` : undefined}
            {...props}
          />
        )}
        {error && (
          <p id={`${inputId}-error`} className="mt-1.5 text-xs text-red-400" role="alert">
            {error}
          </p>
        )}
      </div>
    )
  }
)
Input.displayName = 'Input'

export { Input }
