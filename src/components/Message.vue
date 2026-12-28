<script setup lang="ts">
import type { Component } from 'vue';

defineProps<{ title: string; body?: string; icon?: Component }>();
</script>

<template>
  <main class="page narrow">
    <div class="msg">
      <span v-if="icon" class="msg-icon"><component :is="icon" /></span>
      <h1>{{ title }}</h1>
      <p v-if="body">{{ body }}</p>
    </div>
  </main>
</template>

<style scoped>
.msg { display: flex; flex-direction: column; align-items: center; text-align: center; padding-top: 18vh; }
.msg-icon { display: grid; place-items: center; width: 72px; height: 72px; margin-bottom: 20px; border-radius: 50%; background: var(--fill); color: var(--text-2); }
.msg-icon svg { width: 34px; height: 34px; }
h1 { margin: 0; font-size: 26px; font-weight: 700; letter-spacing: -.03em; }
p { margin: 8px 0 0; color: var(--text-2); }
</style>
