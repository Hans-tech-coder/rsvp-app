import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Tests may import files that use the "@/" path from tsconfig.json.
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
});
