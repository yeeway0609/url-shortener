<script setup lang="ts">
import { DialogClose, DialogContent, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui';
import XIcon from '~icons/lucide/x';

const open = defineModel<boolean>('open', { required: true });
const { title } = defineProps<{ title: string }>();

// 預設會聚焦第一個可聚焦元素（右上角關閉鈕），改成聚焦標了 autofocus 的欄位
function onOpenAutoFocus(e: Event) {
  const target = (e.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>('[autofocus]');
  if (!target) return;
  e.preventDefault();
  target.focus();
}
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogPortal>
      <DialogOverlay class="modal-overlay">
        <DialogContent class="modal-box" :aria-describedby="undefined" @open-auto-focus="onOpenAutoFocus">
          <header class="modal-head">
            <DialogTitle class="modal-title">{{ title }}</DialogTitle>
            <DialogClose class="icon-btn modal-close" aria-label="Close"><XIcon /></DialogClose>
          </header>
          <div class="modal-content">
            <slot />
          </div>
          <footer v-if="$slots.footer" class="modal-foot">
            <slot name="footer" />
          </footer>
        </DialogContent>
      </DialogOverlay>
    </DialogPortal>
  </DialogRoot>
</template>

<style>
.modal-overlay {
  position: fixed; inset: 0; z-index: 100; display: grid; place-items: center; overflow-y: auto;
  padding: max(16px, env(safe-area-inset-top, 0px)) 16px max(16px, env(safe-area-inset-bottom, 0px));
  background: rgba(0, 0, 0, .4);
}
.modal-box {
  display: flex; flex-direction: column; width: 100%; max-width: 480px; max-height: calc(100dvh - 32px);
  border-radius: 16px; background: var(--bg); box-shadow: var(--shadow-pop); outline: none;
}
.modal-head { display: flex; align-items: center; gap: 12px; padding: 14px 12px 6px 20px; }
.modal-title { flex: 1; margin: 0; font-size: 20px; font-weight: 700; letter-spacing: -.02em; }
.modal-box .modal-close { color: var(--text-2); background: var(--fill); width: 30px; height: 30px; }
.modal-box .modal-close svg { width: 17px; height: 17px; }
.modal-content { overflow-y: auto; overscroll-behavior: contain; padding: 8px 20px 20px; }
.modal-foot { display: flex; justify-content: flex-end; gap: 8px; padding: 12px 20px 16px; border-top: .5px solid var(--separator); }

.modal-overlay[data-state="open"] { animation: modal-fade-in .2s ease-out; }
.modal-overlay[data-state="closed"] { animation: modal-fade-out .15s ease-in forwards; }
.modal-box[data-state="open"] { animation: modal-pop-in .22s cubic-bezier(.2, .9, .25, 1); }
.modal-box[data-state="closed"] { animation: modal-pop-out .15s ease-in forwards; }
@keyframes modal-fade-in { from { opacity: 0; } }
@keyframes modal-fade-out { to { opacity: 0; } }
@keyframes modal-pop-in { from { opacity: 0; transform: scale(.96); } }
@keyframes modal-pop-out { to { opacity: 0; transform: scale(.96); } }
</style>
