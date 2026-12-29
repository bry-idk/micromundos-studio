import { defineConfig } from 'vite';
import { wgslVitePlugin } from '@vgpu/wgsl/loader-vite';

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [
    wgslVitePlugin({
      minify: mode === 'production'
    })
  ],
  build: {
    target: 'es2022',
    outDir: 'dist',
    sourcemap: false
  }
}));
