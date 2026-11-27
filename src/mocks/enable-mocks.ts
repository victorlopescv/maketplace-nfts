/** Importado dinamicamente por main.tsx, só quando os mocks estão ligados. */
export async function enableMocks(): Promise<void> {
  // Service worker e WebCrypto só existem em contexto seguro (https ou localhost).
  if (!window.isSecureContext || !('serviceWorker' in navigator)) {
    throw new Error('A API simulada precisa de https ou de localhost (contexto seguro).')
  }
  const { worker } = await import('./browser')
  await worker.start({
    onUnhandledRequest: 'bypass',
    serviceWorker: { url: '/mockServiceWorker.js' },
  })
}
