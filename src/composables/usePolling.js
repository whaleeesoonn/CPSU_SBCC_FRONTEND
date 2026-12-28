import { onUnmounted } from 'vue'

export function usePolling(task, intervalMs = 3000) {
  let timerId = null

  function stop() {
    if (timerId !== null) {
      clearInterval(timerId)
      timerId = null
    }
  }

  function start() {
    if (timerId !== null) return
    timerId = setInterval(() => {
      task()
    }, intervalMs)
  }

  onUnmounted(stop)

  return { start, stop }
}
