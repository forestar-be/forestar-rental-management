// `@forestar-be/core` est publié en ESM seul : ts-jest le transpile pour jest.
module.exports = {
  clearMocks: true,
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/src'],
  testMatch: ['**/src/clients/**/*.test.ts', '**/src/clients/**/*.test.tsx'],
  transform: {
    '^.+\\.(ts|tsx|js)$': [
      'ts-jest',
      {
        tsconfig: '<rootDir>/tsconfig.json',
      },
    ],
  },
  transformIgnorePatterns: ['/node_modules/(?!(\\.pnpm/)?@forestar-be)'],
};
