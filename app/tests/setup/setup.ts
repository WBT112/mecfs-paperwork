import * as matchers from '@testing-library/jest-dom/matchers';
import { expect, vi } from 'vitest';

// Jest-dom 7's Vitest adapter still augments the old one-parameter Assertion.
// Vitest 5 exposes Matchers with a separate synchronous/asynchronous return type.
declare module 'vitest' {
  interface Matchers<
    R extends void | Promise<void> = void | Promise<void>,
    T = unknown,
  > extends matchers.TestingLibraryMatchers<unknown, R> {}
}

expect.extend(matchers);

globalThis.scrollTo = vi.fn();
