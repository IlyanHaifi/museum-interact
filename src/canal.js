// Canal entre la vue tactile et la projection.
// Passe par le serveur Vite : marche aussi entre deux appareils (téléphone et PC).
export const canal = {
  onmessage: null,
  postMessage(data) {
    if (import.meta.hot) import.meta.hot.send('canal', data)
  },
}

if (import.meta.hot) {
  import.meta.hot.on('canal', (data) => canal.onmessage?.({ data }))
}
