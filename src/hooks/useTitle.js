import { useEffect } from 'react'

// Browser-tab title of the current page (also what screen readers announce first).
export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ThinkTwice` : 'ThinkTwice'
  }, [title])
}
