// Dedicated source glob manifest so Vite does not self-exclude githubRepoPublisher.ts
export const projectSourceLoaders = import.meta.glob<string>(
  [
    '/index.html',
    '/package.json',
    '/tsconfig.json',
    '/vite.config.ts',
    '/src/**/*.{ts,tsx,css}',
  ],
  { query: '?raw', import: 'default' }
);
