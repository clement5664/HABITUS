import { create } from 'zustand';

export interface Toast {
  id: number;
  message: string;
  tone: 'xp' | 'info' | 'error';
}

interface ToastState {
  toast: Toast | null;
  show: (message: string, tone?: Toast['tone']) => void;
  hide: () => void;
}

let n = 0;
export const useToast = create<ToastState>((set) => ({
  toast: null,
  show: (message, tone = 'info') => set({ toast: { id: ++n, message, tone } }),
  hide: () => set({ toast: null }),
}));

export const toast = (message: string, tone?: Toast['tone']) => useToast.getState().show(message, tone);
