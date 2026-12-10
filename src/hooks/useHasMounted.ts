import { useSyncExternalStore } from 'react';

const noopSubscribe = () => () => {};

/**
 * False on the server and during hydration, true once React runs in the browser.
 * Use it to keep server HTML and the first client render identical, and to disable
 * controls whose click handlers do not exist until the page has hydrated.
 */
export const useHasMounted = () =>
  useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
