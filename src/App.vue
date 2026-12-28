<script setup lang="ts">
import AdminPage from './pages/AdminPage.vue';
import Message from './components/Message.vue';
import Toast from './components/Toast.vue';
import NotFoundIcon from '~icons/lucide/search-x';

const path = location.pathname;
const isAdmin = path === '/admin' || path.startsWith('/admin/');
</script>

<template>
  <AdminPage v-if="isAdmin" />
  <Message v-else :icon="NotFoundIcon" title="找不到這個短網址" body="可能打錯了，或是連結已經被刪除" />
  <Toast />
</template>
