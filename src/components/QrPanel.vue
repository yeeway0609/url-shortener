<script setup lang="ts">
import { computed } from 'vue';
import { qrPng, qrSvg } from '../lib/qr';
import { triggerDownload } from '../lib/api';
import { toast } from '../lib/toast';
import DownloadIcon from '~icons/lucide/download';

const { text, name } = defineProps<{ text: string; name: string }>();
const svg = computed(() => qrSvg(text));

function save(blob: Blob, ext: string) {
  const url = URL.createObjectURL(blob);
  triggerDownload(url, `qr-${name}.${ext}`);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function savePng() {
  try { save(await qrPng(text), 'png'); } catch (e) { toast((e as Error).message); }
}
const saveSvg = () => save(new Blob([svg.value], { type: 'image/svg+xml' }), 'svg');
</script>

<template>
  <div class="qr">
    <div class="qr-img" role="img" :aria-label="`QR code for ${text}`" v-html="svg" />
    <div class="qr-actions">
      <button class="btn tinted" type="button" @click="savePng"><DownloadIcon />PNG</button>
      <button class="btn gray" type="button" @click="saveSvg"><DownloadIcon />SVG</button>
    </div>
  </div>
</template>

<style scoped>
.qr { display: flex; flex-direction: column; align-items: center; gap: 12px; }
.qr-img { width: 168px; height: 168px; border-radius: 12px; overflow: hidden; box-shadow: 0 0 0 .5px var(--separator); }
.qr-img :deep(svg) { display: block; width: 100%; height: 100%; }
.qr-actions { display: flex; gap: 8px; }
</style>
