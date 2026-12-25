class EventBus {
  constructor() {
    this.listeners = {}
  }

  on(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = []
    }
    this.listeners[event].push(callback)
    return this
  }

  off(event, callback) {
    if (!this.listeners[event]) return this
    this.listeners[event] = this.listeners[event].filter((cb) => cb !== callback)
    return this
  }

  emit(event, data) {
    if (!this.listeners[event]) return this
    this.listeners[event].forEach((callback) => {
      try {
        callback(data)
      } catch (err) {
        console.error(`EventBus error in ${event}:`, err)
      }
    })
    return this
  }

  once(event, fn) {
    const wrap = (data) => {
      this.off(event, wrap)
      fn(data)
    }
    return this.on(event, wrap)
  }

  clear() {
    this.listeners = {}
    return this
  }
}

export const eventBus = new EventBus()
