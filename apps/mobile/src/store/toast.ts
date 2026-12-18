import { create } from 'zustand';

export type ToastTone = 'success' | 'error' | 'info';
interface Toast {
  id: number;
  tone: ToastTone;
  message: string;
}

let seq = 0;
export const useToasts = create<{ toasts: Toast[]; push: (t: ToastTone, m: string) => void; dismiss: (id: number) => void }>((set, get) => ({
  toasts: [],
  push: (tone, message) => {
    const id = ++seq;
    set({ toasts: [...get().toasts.slice(-2), { id, tone, message }] });
    setTimeout(() => get().dismiss(id), tone === 'error' ? 5000 : 3000);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));

export const toast = {
  success: (m: string) => useToasts.getState().push('success', m),
  error: (m: string) => useToasts.getState().push('error', m),
  info: (m: string) => useToasts.getState().push('info', m),
};
