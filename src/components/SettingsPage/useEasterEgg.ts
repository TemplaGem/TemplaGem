import { useEffect, useRef, useState } from "react"

/**
 * Hook to trigger a hidden feature/easter-egg after N rapid clicks within a timeout window.
 */
export function useEasterEgg(clicksRequired = 5, timeoutMs = 1500) {
  const [isTriggered, setIsTriggered] = useState(false)
  const clickCountRef = useRef(0)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  const handleTriggerClick = () => {
    if (isTriggered) return

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    clickCountRef.current += 1
    if (clickCountRef.current >= clicksRequired) {
      setIsTriggered(true)
      clickCountRef.current = 0
    } else {
      timeoutRef.current = setTimeout(() => {
        clickCountRef.current = 0
      }, timeoutMs)
    }
  }

  return { isTriggered, handleTriggerClick }
}

