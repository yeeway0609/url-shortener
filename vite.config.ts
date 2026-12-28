import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import Icons from 'unplugin-icons/vite';

// 開發時：另開 `pnpm dev:worker`（wrangler dev，port 8787），API 轉給它
export default defineConfig({
  plugins: [vue(), Icons({ compiler: 'vue3' })],
  server: {
    proxy: { '/admin/api': 'http://localhost:8787' },
  },
});
