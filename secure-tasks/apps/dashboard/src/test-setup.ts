import { setupZoneTestEnv } from 'jest-preset-angular/setup-env/zone';

// Initialize Angular testing environment for Jest
setupZoneTestEnv();

// Optional: silence noisy browser polyfill warnings in CI
const origError = console.error;
console.error = (...args: any[]) => {
  if (String(args?.[0] ?? '').includes('ResizeObserver loop limit exceeded')) return;
  origError(...args);
};
