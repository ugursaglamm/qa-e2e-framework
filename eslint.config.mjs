import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import playwright from 'eslint-plugin-playwright';
import prettier from 'eslint-config-prettier';
import { defineConfig } from 'eslint/config';

export default defineConfig(
  {
    ignores: ['node_modules/', 'playwright-report/', 'test-results/', 'blob-report/'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // Playwright kuralları yalnızca E2E testlerine uygulanır (scripts/ vitest kullanır).
    ...playwright.configs['flat/recommended'],
    files: ['tests/**/*.ts'],
  },
  // Biçimlendirme kurallarıyla çakışmaması için en sonda olmalı.
  prettier,
);
