import { useSyncExternalStore } from 'react';

import {
  type ConnectedAccount,
  createInitialAccounts,
  type InsightPlatform,
} from '@/components/insights/insightsData';

let accounts: ConnectedAccount[] = createInitialAccounts();
const listeners = new Set<() => void>();

function getAccounts(): ConnectedAccount[] {
  return accounts;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setAccountConnected(id: InsightPlatform, connected: boolean) {
  accounts = accounts.map((account) =>
    account.id === id
      ? {
          ...account,
          connected,
          handle: connected ? account.handle || 'Synced' : account.handle,
        }
      : account
  );
  listeners.forEach((listener) => listener());
}

export function useAccounts(): ConnectedAccount[] {
  return useSyncExternalStore(subscribe, getAccounts, getAccounts);
}
