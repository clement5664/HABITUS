import { create } from 'zustand';

export const useNetwork = create<{ online: boolean }>(() => ({ online: true }));
