import tseslint from 'typescript-eslint'

export default [
  { ignores: ['dist/**', '.frame-review/**', 'playwright-report/**', 'test-results/**'] },
  ...tseslint.configs.recommended,
]
