<script setup lang="ts">
import { ToastProvider, ToastRoot, ToastTitle, ToastViewport } from 'reka-ui';
import { currentToast } from '../lib/toast';
</script>

<template>
  <ToastProvider :duration="2000" swipe-direction="up" label="Notification">
    <ToastRoot v-if="currentToast" :key="currentToast.id" class="toast" :default-open="true">
      <ToastTitle>{{ currentToast.message }}</ToastTitle>
    </ToastRoot>
    <ToastViewport class="toast-viewport" />
  </ToastProvider>
</template>

<style>
.toast-viewport {
  position: fixed; top: calc(env(safe-area-inset-top, 0px) + 12px); left: 50%; z-index: 10000;
  transform: translateX(-50%); display: flex; flex-direction: column; align-items: center;
  margin: 0; padding: 0; list-style: none; outline: none; max-width: calc(100vw - 32px);
}
.toast {
  padding: 12px 22px; border-radius: 980px; background: var(--material-pop); box-shadow: var(--shadow-pop);
  font-size: 15px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  -webkit-backdrop-filter: saturate(180%) blur(24px); backdrop-filter: saturate(180%) blur(24px);
}
.toast[data-state="open"] { animation: toast-in .4s cubic-bezier(.2, .9, .3, 1.2); }
.toast[data-state="closed"] { animation: toast-out .2s ease-in forwards; }
.toast[data-swipe="move"] { transform: translateY(var(--reka-toast-swipe-move-y)); }
.toast[data-swipe="cancel"] { transform: translateY(0); transition: transform .2s ease-out; }
.toast[data-swipe="end"] { animation: toast-swipe-out .15s ease-out forwards; }
@keyframes toast-in { from { opacity: 0; transform: translateY(-20px) scale(.96); } }
@keyframes toast-out { to { opacity: 0; transform: scale(.96); } }
@keyframes toast-swipe-out { from { transform: translateY(var(--reka-toast-swipe-end-y)); } to { opacity: 0; transform: translateY(-100%); } }
</style>
