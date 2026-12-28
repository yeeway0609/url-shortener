import { readonly, shallowRef } from 'vue';

const current = shallowRef<{ id: number; message: string } | null>(null);
let seq = 0;

export const currentToast = readonly(current);

// 同時只顯示一則，新的直接取代舊的
export function toast(message: string) {
  current.value = { id: ++seq, message };
}
