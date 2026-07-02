'use client'

import { useToastContext } from '@/components/ui/toast'

export function useToast() {
  const { toast, dismiss, toasts } = useToastContext()
  return { toast, dismiss, toasts }
}
