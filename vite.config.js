import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import basicSsl from '@vitejs/plugin-basic-ssl'

export default defineConfig({
  plugins: [vue(), tailwindcss(), basicSsl()],
  server: {
    // Expone el servidor en la red local para probar el escáner desde el celular
    host: true,
    port: 5173,
    // El json-server corre en HTTP; se accede a través de este proxy para evitar CORS
    // y bloqueo de contenido mixto (la app corre en HTTPS por la cámara).
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
    watch: {
      ignored: ['**/mock/**'],
    },
  },
})
