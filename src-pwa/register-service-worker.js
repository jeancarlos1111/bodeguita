import { register } from 'register-service-worker'

const UPDATE_INTERVAL_MS = 5 * 60 * 1000 // Revisar actualizaciones cada 5 minutos
let refreshing = false
const hadController = Boolean(navigator.serviceWorker && navigator.serviceWorker.controller)

function reloadPage () {
  if (refreshing) return
  refreshing = true
  window.location.reload()
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Evitar recarga innecesaria en la primera instalación del Service Worker
    if (!hadController) return
    reloadPage()
  })
}

register(process.env.SERVICE_WORKER_FILE, {
  registrationOptions: {
    updateViaCache: 'none'
  },

  ready (/* registration */) {
    // Service worker activo
  },

  registered (registration) {
    if (!registration) return

    const checkForUpdate = () => {
      if (navigator.onLine) {
        registration.update().catch(() => {})
      }
    }

    // Revisar al iniciar, periódicamente, al volver a la app y al recuperar conexión
    checkForUpdate()
    setInterval(checkForUpdate, UPDATE_INTERVAL_MS)

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkForUpdate()
      }
    })

    window.addEventListener('online', checkForUpdate)
  },

  cached (/* registration */) {
    // Contenido cacheado para uso offline
  },

  updatefound (/* registration */) {
    // Descargando nueva versión
  },

  updated (/* registration */) {
    // Nueva versión lista: recarga inmediata
    reloadPage()
  },

  offline () {
    // Modo offline
  },

  error (err) {
    console.error('Error registrando Service Worker:', err)
  }
})
