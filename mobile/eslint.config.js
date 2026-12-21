// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const eslintPluginPrettierRecommended = require('eslint-plugin-prettier/recommended');
const i18next = require('eslint-plugin-i18next');

module.exports = defineConfig([
  expoConfig,
  eslintPluginPrettierRecommended,
  // Every text of the UI goes through a translation key (ADR 0004).
  {
    ...i18next.configs['flat/recommended'],
    rules: { 'i18next/no-literal-string': 'error' },
  },
  {
    files: ['**/__tests__/**', 'jest/**'],
    rules: { 'i18next/no-literal-string': 'off' },
  },
  {
    ignores: ['dist/*', '.expo/*', 'coverage/*'],
  },
]);
