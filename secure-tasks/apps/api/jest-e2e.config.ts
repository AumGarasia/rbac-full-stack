export default {
    displayName: 'api-e2e',
    preset: '../../jest.preset.js',
    testEnvironment: 'node',
    testMatch: ['**/*.e2e-spec.ts'],
    transform: {
      '^.+\\.[tj]s$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.spec.json' }],
    },
    moduleFileExtensions: ['ts', 'js', 'html'],
    coverageDirectory: '../../coverage/apps/api-e2e',
    // run E2E sequentially to avoid port clashes
    runInBand: true,
  };
  