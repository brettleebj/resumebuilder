import { useCallback } from 'react'

export function useNavigateToBuilder() {
  return useCallback(() => {
    // Force a navigation so the SPA reliably switches to `/builder`
    window.location.href = '/builder'
  }, [])
}
