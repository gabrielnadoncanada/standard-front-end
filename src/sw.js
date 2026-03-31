import { clientsClaim } from 'workbox-core'
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { NetworkOnly } from 'workbox-strategies'

self.__WB_DISABLE_DEV_LOGS = true

// Workbox precache installs can reject when a new SW arrives while the client is
// already offline. Swallowing the unhandled rejection keeps the console readable.
self.addEventListener('unhandledrejection', (event) => {
  event.preventDefault()
})

self.skipWaiting()
clientsClaim()

precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()

registerRoute(
  new NavigationRoute(createHandlerBoundToURL('index.html'), {
    denylist: [/^\/api\//],
  }),
)

const offlineApiPlugin = {
  async handlerDidError({ request }) {
    if (request.method === 'HEAD') {
      return new Response(null, { status: 503 })
    }

    if (request.method === 'GET') {
      return new Response('[]', {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ offline: true }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    })
  },
}

registerRoute(
  ({ url }) => url.pathname.startsWith('/api/'),
  new NetworkOnly({ plugins: [offlineApiPlugin] }),
  'GET',
)

registerRoute(
  ({ url }) => url.pathname.startsWith('/api/'),
  new NetworkOnly({ plugins: [offlineApiPlugin] }),
  'HEAD',
)

registerRoute(
  ({ url }) => url.pathname.startsWith('/api/'),
  new NetworkOnly({ plugins: [offlineApiPlugin] }),
  'POST',
)
