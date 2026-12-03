// @ts-check
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['**/dist/**', '**/node_modules/**', '**/data/**', '_old/**'] },

  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,

  {
    languageOptions: {
      parserOptions: {
        // tự tìm tsconfig gần nhất cho từng file (apps/api, apps/web, packages/shared)
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // --- dễ đọc ---
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      curly: ['error', 'multi-line', 'consistent'],
      'no-var': 'error',
      'prefer-const': 'error',
      'prefer-template': 'error',
      'object-shorthand': ['error', 'always'],
      'no-nested-ternary': 'error',
      'no-else-return': ['error', { allowElseIf: false }],
      'max-depth': ['warn', 4],
      'max-params': ['warn', 5],
      complexity: ['warn', 25],
      'no-console': ['warn', { allow: ['info', 'warn', 'error'] }],

      // --- TypeScript ---
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@typescript-eslint/naming-convention': [
        'error',
        { selector: 'typeLike', format: ['PascalCase'] },
        {
          selector: 'variable',
          format: ['camelCase', 'UPPER_CASE', 'PascalCase'],
          leadingUnderscore: 'allow',
        },
        // cho phép destructure field snake_case từ API/DB (vd. const { venue_id } = query)
        { selector: 'variable', modifiers: ['destructured'], format: null },
        // PascalCase cho React component
        { selector: 'function', format: ['camelCase', 'PascalCase'] },
      ],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/no-non-null-assertion': 'warn',
    },
  },

  // ----- backend + shared types: môi trường Node -----
  {
    files: ['apps/api/**/*.ts', 'packages/shared/**/*.ts', 'apps/web/serve.mjs'],
    languageOptions: { globals: globals.node },
  },

  // ----- frontend React -----
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        // hook đi kèm Provider được export cùng file là chủ ý
        {
          allowConstantExport: true,
          allowExportNames: [
            'useCatalog',
            'useAuth',
            'useMeta',
            'useToast',
            'useLoginPrompt',
            'DEMO_PLAYERS',
            'useOrg',
            'useSiteOrg',
            'EMPTY_ORG',
            'INVOICE_STATUS',
            'sportColor',
            'PLACEMENT_LABEL',
            'useConfirm',
            'useFeature',
            'useCan',
            'THEME_LABEL',
          ],
        },
      ],
      // onClick={() => void promise} là cách dùng phổ biến trong JSX
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
    },
  },
  {
    files: ['apps/web/public/sw.js'],
    ...tseslint.configs.disableTypeChecked,
    languageOptions: {
      globals: globals.serviceworker,
      parserOptions: { projectService: false, project: false, program: null },
    },
  },
  {
    files: ['apps/web/vite.config.ts'],
    languageOptions: { globals: globals.node },
  },

  {
    files: ['**/*.mjs'],
    ...tseslint.configs.disableTypeChecked,
  },

  // tắt các rule định dạng trùng với Prettier – luôn để cuối
  prettier,
);
