/**
 * Jest設定ファイル
 * フロントエンドのAPI関数テスト用
 */

const nextJest = require('next/jest');

const createJestConfig = nextJest({
  // next.config.jsとテスト環境の.envファイルをロードするためのパスを提供
  dir: './',
});

// Jestに渡すカスタム設定
const customJestConfig = {
  // テストファイルのセットアップファイル（各テスト前に実行）
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],

  // テスト環境
  testEnvironment: 'jest-environment-jsdom',

  // モジュール名のマッピング（TypeScriptのpathエイリアスに対応）
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },

  // テストファイルのパターン
  testMatch: [
    '<rootDir>/__tests__/**/*.test.ts',
    '<rootDir>/__tests__/**/*.test.tsx',
  ],

  // カバレッジ収集対象
  collectCoverageFrom: [
    'lib/**/*.{js,jsx,ts,tsx}',
    '!lib/**/*.d.ts',
    '!lib/**/*.stories.{js,jsx,ts,tsx}',
    '!lib/**/__tests__/**',
  ],

  // カバレッジのしきい値
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
};

// createJestConfigはasync関数なのでexport
module.exports = createJestConfig(customJestConfig);
