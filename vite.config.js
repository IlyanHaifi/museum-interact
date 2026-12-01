import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    {
      name: 'relais',
      configureServer(server) {
        // reçoit un message d'une page et le renvoie à toutes les pages
        server.ws.on('canal', (data) => server.ws.send('canal', data))
      },
    },
  ],
})
