import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'kathi-motion-enabled';
const listeners = new Set<() => void>();

let enabled = true;

function syncDocumentMotion(isEnabled: boolean): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.motion = isEnabled ? 'on' : 'off';
}

if (typeof window !== 'undefined') {
  try {
    enabled = window.localStorage.getItem(STORAGE_KEY) !== 'false';
  } catch {
    enabled = true;
  }
  syncDocumentMotion(enabled);
}

export function isMotionEnabled(): boolean {
  return enabled;
}

export function subscribeMotion(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function toggleMotion(): boolean {
  enabled = !enabled;
  syncDocumentMotion(enabled);

  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, String(enabled));
    }
  } catch {
    // Keep the in-memory preference when storage is unavailable.
  }

  for (const listener of listeners) listener();
  return enabled;
}

function getServerSnapshot(): boolean {
  return true;
}

export function useMotionEnabled(): boolean {
  return useSyncExternalStore(subscribeMotion, isMotionEnabled, getServerSnapshot);
}

export function useMotionReduced(): boolean {
  return !useMotionEnabled();
}
