import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ command, mode, isPreview }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const configuredBase = env.VITE_BASE_PATH || process.env.VITE_BASE_PATH;
  // 로컬 개발(dev)은 '/', GitHub Pages 등 VITE_BASE_PATH 지정 시 해당 하위 경로(예: /flod-web/), 미지정 빌드 시 상대 경로('./') 사용
  const base = configuredBase || (command === 'serve' && !isPreview ? '/' : './');

  return {
    base,
    build: {
      outDir: 'dist',
      assetsDir: 'assets',
      sourcemap: false,
      target: 'es2020'
    },
    server: {
      port: 5173
    },
    preview: {
      port: 4173
    }
  };
});
