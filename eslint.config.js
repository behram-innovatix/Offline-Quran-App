// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierRecommended = require('eslint-plugin-prettier/recommended');

module.exports = defineConfig([
  expoConfig,
  prettierRecommended,
  {
    rules: {
      // Brief: no `any` unless justified in a comment (use an eslint-disable line with the reason).
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    ignores: ['dist/*', '.expo/*', 'android/*', 'ios/*', 'pipeline/sources/*'],
  },
]);
