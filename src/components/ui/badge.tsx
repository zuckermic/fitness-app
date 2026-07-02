import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  [
    'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
    'transition-colors duration-150 select-none',
    'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
  ].join(' '),
  {
    variants: {
      variant: {
        default:
          'border-transparent bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30',
        secondary:
          'border-transparent bg-zinc-800 text-zinc-300 hover:bg-zinc-700',
        destructive:
          'border-transparent bg-red-500/20 text-red-400 hover:bg-red-500/30',
        outline:
          'border-zinc-700 text-zinc-300 hover:bg-zinc-800',
        success:
          'border-transparent bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30',
        warning:
          'border-transparent bg-amber-500/20 text-amber-400 hover:bg-amber-500/30',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
