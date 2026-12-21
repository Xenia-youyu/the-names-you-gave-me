import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/**
 * 两种构建目标：
 * - `vite build`（默认）：常规 dist/，由静态服务器托管；
 * - `vite build --mode single`：dist-single/index.html 单文件内联，可直接双击用 file:// 打开。
 */
export default defineConfig(({ mode }) => {
  const single = mode === 'single';

  return {
    base: './',
    plugins: [react(), tailwindcss(), ...(single ? [viteSingleFile({ removeViteModuleLoader: true })] : [])],
    build: {
      target: 'es2020',
      outDir: single ? 'dist-single' : 'dist',
      emptyOutDir: true,
      ...(single
        ? {
            cssCodeSplit: false,
            assetsInlineLimit: 100 * 1024 * 1024,
            chunkSizeWarningLimit: 4096,
            rollupOptions: { output: { inlineDynamicImports: true } },
          }
        : {}),
    },
    test: {
      environment: 'node',
      include: ['tests/**/*.test.{ts,tsx}'],
      testTimeout: 15000,
    },
  };
});
