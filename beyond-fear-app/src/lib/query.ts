import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState } from 'react-native';
import { ApiError } from './api';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Retry only when the server could not be reached or failed, not when it said no.
      retry: (count, error) => count < 2 && error instanceof ApiError && (error.status === 0 || error.status >= 500),
      // Always try, even if the phone thinks it is offline. The app shows its own message.
      networkMode: 'always',
    },
    mutations: { networkMode: 'always' },
  },
});

/** Refreshes data when the user comes back to the app. */
export function watchAppFocus() {
  const subscription = AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));
  return () => subscription.remove();
}
