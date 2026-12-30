import { create } from 'zustand';

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

export interface NotificationEntry extends ToastItem {
  createdAt: number;
  read: boolean;
}

interface ToastState {
  toasts: ToastItem[];
  history: NotificationEntry[];
  addToast: (message: string, variant?: ToastVariant, durationMs?: number) => void;
  dismissToast: (id: string) => void;
  markAllRead: () => void;
  clearHistory: () => void;
}

const notificationAudio =
  typeof Audio !== 'undefined' ? new Audio('/notification.wav') : null;
if (notificationAudio) {
  notificationAudio.preload = 'auto';
  notificationAudio.volume = 0.8;
}

function playNotificationSound() {
  try {
    if (!notificationAudio) return;
    notificationAudio.currentTime = 0;
    const playPromise = notificationAudio.play();
    if (playPromise) {
      void playPromise.catch((err) => {
        console.warn('Notification sound blocked or failed:', err);
      });
    }
  } catch (err) {
    console.warn('Notification sound error:', err);
  }
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  history: [],
  addToast: (message, variant = 'info', durationMs = 3500) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    playNotificationSound();
    set((state) => ({
      toasts: [...state.toasts.slice(-4), { id, message, variant }],
      history: [{ id, message, variant, createdAt: Date.now(), read: false }, ...state.history].slice(0, 20),
    }));
    if (durationMs > 0) {
      setTimeout(() => {
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        }));
      }, durationMs);
    }
  },
  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
  markAllRead: () =>
    set((state) => ({
      history: state.history.map((h) => ({ ...h, read: true })),
    })),
  clearHistory: () => set({ history: [] }),
}));

export const toast = {
  success: (message: string, durationMs?: number) =>
    useToastStore.getState().addToast(message, 'success', durationMs),
  error: (message: string, durationMs?: number) =>
    useToastStore.getState().addToast(message, 'error', durationMs),
  info: (message: string, durationMs?: number) =>
    useToastStore.getState().addToast(message, 'info', durationMs),
};
