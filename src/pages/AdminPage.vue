<script setup lang="ts">
import { computed, onMounted, shallowRef, useTemplateRef } from 'vue';
import Modal from '../components/Modal.vue';
import QrPanel from '../components/QrPanel.vue';
import { copy, createLink, deleteLink, updateLink, displayUrl, fetchLinks, fmtDate, type ShortLink } from '../lib/links';
import { toast } from '../lib/toast';
import CopyIcon from '~icons/lucide/copy';
import QrIcon from '~icons/lucide/qr-code';
import TrashIcon from '~icons/lucide/trash';
import PencilIcon from '~icons/lucide/pencil';
import SearchIcon from '~icons/lucide/search';
import ClickIcon from '~icons/lucide/mouse-pointer-click';
import ExternalIcon from '~icons/lucide/external-link';

const host = location.host;

const links = shallowRef<ShortLink[]>([]);
const loadError = shallowRef('');
const loading = shallowRef(true);

const url = shallowRef('');
const slug = shallowRef('');
const creating = shallowRef(false);
const created = shallowRef<ShortLink | null>(null);
const urlInput = useTemplateRef<HTMLInputElement>('urlInput');

const query = shallowRef('');
const qrLink = shallowRef<ShortLink | null>(null);
const qrOpen = computed({ get: () => !!qrLink.value, set: (v) => { if (!v) qrLink.value = null; } });

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return links.value;
  return links.value.filter((l) => [l.slug, l.url, l.title].some((s) => s.toLowerCase().includes(q)));
});
const count = (n: number, unit: string) => `${n.toLocaleString('en-US')} ${unit}${n === 1 ? '' : 's'}`;
const totalClicks = computed(() => links.value.reduce((n, l) => n + l.clicks, 0));

async function load() {
  try {
    links.value = await fetchLinks();
    loadError.value = '';
  } catch (e) {
    loadError.value = (e as Error).message;
  } finally {
    loading.value = false;
  }
}
onMounted(load);

async function submit() {
  if (creating.value || !url.value.trim()) return;
  creating.value = true;
  try {
    const l = await createLink(url.value, slug.value);
    created.value = l;
    links.value = [l, ...links.value];
    url.value = '';
    slug.value = '';
    copy(l.shortUrl);
  } catch (e) {
    toast((e as Error).message);
  } finally {
    creating.value = false;
  }
}

function startOver() {
  created.value = null;
  urlInput.value?.focus();
}

const editing = shallowRef<ShortLink | null>(null);
const editUrl = shallowRef('');
const saving = shallowRef(false);
const editOpen = computed({ get: () => !!editing.value, set: (v) => { if (!v) editing.value = null; } });

function startEdit(l: ShortLink) {
  editing.value = l;
  editUrl.value = l.url;
}

async function saveEdit() {
  const l = editing.value;
  if (!l || saving.value) return;
  saving.value = true;
  try {
    const updated = await updateLink(l.slug, editUrl.value);
    links.value = links.value.map((x) => (x.slug === updated.slug ? updated : x));
    if (created.value?.slug === updated.slug) created.value = updated;
    editing.value = null;
    toast('Saved');
  } catch (e) {
    toast((e as Error).message);
  } finally {
    saving.value = false;
  }
}

async function remove(l: ShortLink) {
  if (!confirm(`Delete ${host}/${l.slug}?`)) return;
  try {
    await deleteLink(l.slug);
    links.value = links.value.filter((x) => x.slug !== l.slug);
    if (created.value?.slug === l.slug) created.value = null;
    toast('Deleted');
  } catch (e) {
    toast((e as Error).message);
  }
}
</script>

<template>
  <main class="page">
    <header class="hero">
      <p class="eyebrow">{{ host }}</p>
      <h1 class="large-title">Short links</h1>
      <p v-if="!loading && !loadError" class="subtitle">{{ count(links.length, 'link') }} · {{ count(totalClicks, 'click') }}</p>
    </header>

    <section class="card create">
      <form class="create-form" @submit.prevent="submit">
        <label class="label" for="url">Target URL<span class="required" aria-hidden="true">*</span></label>
        <input id="url" required ref="urlInput" v-model="url" class="field" type="text" inputmode="url" autocomplete="off"
          autocapitalize="off" spellcheck="false" placeholder="https://example.com/page" autofocus />
        <label class="label" for="slug">Slug</label>
        <div class="slug-field">
          <span class="slug-prefix">{{ host }}/</span>
          <input id="slug" v-model="slug" class="field" type="text" autocomplete="off" autocapitalize="off"
            spellcheck="false" maxlength="64" placeholder="my-link" aria-describedby="slug-hint" />
        </div>
        <p id="slug-hint" class="hint">Chinese characters are supported, e.g. {{ host }}/我的連結</p>
        <button class="btn lg block" type="submit" :disabled="creating || !url.trim()">
          {{ creating ? 'Shortening…' : 'Shorten' }}
        </button>
      </form>

      <div v-if="created" class="result">
        <div class="result-main">
          <a class="result-url" :href="created.shortUrl" target="_blank" rel="noreferrer">{{ displayUrl(created.shortUrl) }}</a>
          <p class="result-dest">{{ created.title || displayUrl(created.url) }}</p>
          <div class="result-actions">
            <button class="btn" type="button" @click="copy(created.shortUrl)"><CopyIcon />Copy</button>
            <button class="btn gray" type="button" @click="startOver">New link</button>
          </div>
        </div>
        <QrPanel :text="created.shortUrl" :name="created.slug" />
      </div>
    </section>

    <div class="list-head">
      <h2 class="section-title">Links</h2>
      <label class="search">
        <SearchIcon />
        <input v-model="query" type="search" placeholder="Search" aria-label="Search links" />
      </label>
    </div>

    <div class="list">
      <div v-if="loading" class="empty">Loading…</div>
      <div v-else-if="loadError" class="empty">{{ loadError }}</div>
      <div v-else-if="!filtered.length" class="empty">{{ query ? 'No results' : 'No links yet' }}</div>
      <div v-for="l in filtered" :key="l.slug" class="list-row link-row">
        <div class="list-text">
          <a class="link-short" :href="l.shortUrl" target="_blank" rel="noreferrer">{{ host }}/{{ l.slug }}</a>
          <div class="list-title">{{ l.title || displayUrl(l.url) }}</div>
          <div class="list-detail">
            <a class="dest" :href="l.url" target="_blank" rel="noreferrer" :title="l.url">{{ displayUrl(l.url) }}<ExternalIcon /></a>
          </div>
          <div class="list-detail meta">
            <span class="clicks"><ClickIcon />{{ count(l.clicks, 'click') }}</span>
            <span>{{ fmtDate(l.createdAt) }}</span>
          </div>
        </div>
        <div class="row-actions">
          <button class="icon-btn" type="button" aria-label="Copy" title="Copy" @click="copy(l.shortUrl)"><CopyIcon /></button>
          <button class="icon-btn" type="button" aria-label="QR code" title="QR code" @click="qrLink = l"><QrIcon /></button>
          <button class="icon-btn" type="button" aria-label="Edit" title="Edit" @click="startEdit(l)"><PencilIcon /></button>
          <button class="icon-btn danger" type="button" aria-label="Delete" title="Delete" @click="remove(l)"><TrashIcon /></button>
        </div>
      </div>
    </div>

    <Modal v-model:open="editOpen" title="Edit link">
      <form v-if="editing" id="edit-form" @submit.prevent="saveEdit">
        <p class="edit-short">{{ host }}/{{ editing.slug }}</p>
        <label class="label" for="edit-url">Target URL<span class="required" aria-hidden="true">*</span></label>
        <input id="edit-url" required v-model="editUrl" class="field" type="text" inputmode="url" autocomplete="off"
          autocapitalize="off" spellcheck="false" autofocus />
      </form>
      <template #footer>
        <button class="btn gray" type="button" @click="editing = null">Cancel</button>
        <button class="btn" type="submit" form="edit-form" :disabled="saving || !editUrl.trim() || editUrl.trim() === editing?.url">
          {{ saving ? 'Saving…' : 'Save' }}
        </button>
      </template>
    </Modal>

    <Modal v-model:open="qrOpen" title="QR code">
      <div v-if="qrLink" class="qr-modal">
        <QrPanel :text="qrLink.shortUrl" :name="qrLink.slug" />
        <p class="qr-caption">{{ displayUrl(qrLink.shortUrl) }}</p>
      </div>
    </Modal>
  </main>
</template>

<style scoped>
.card { background: var(--surface); border-radius: var(--radius); box-shadow: var(--shadow-card); padding: 20px; }
.create-form { display: flex; flex-direction: column; }
.label { display: block; font-size: 13px; font-weight: 600; color: var(--text-2); margin: 0 0 6px; }
.label + .field, .label + .slug-field { margin-bottom: 16px; }
.hint { margin: -10px 0 16px; font-size: 13px; color: var(--text-2); }
.required { color: var(--danger); margin-left: 2px; }
.slug-field { display: flex; align-items: center; border-radius: var(--radius-sm); background: var(--fill); }
.slug-field:focus-within { box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 35%, transparent); }
.slug-prefix { padding-left: 14px; color: var(--text-2); white-space: nowrap; }
.slug-field .field { background: none; padding-left: 0; box-shadow: none; }
.create-form .btn { margin-top: 4px; }

.result { display: flex; gap: 20px; align-items: center; margin-top: 20px; padding-top: 20px; border-top: .5px solid var(--separator); }
.result-main { flex: 1; min-width: 0; }
.result-url { display: block; font-size: 24px; font-weight: 700; letter-spacing: -.02em; color: var(--accent); text-decoration: none; overflow-wrap: anywhere; }
.result-dest { margin: 4px 0 14px; font-size: 15px; color: var(--text-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.result-actions { display: flex; gap: 8px; flex-wrap: wrap; }

.list-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; margin: 28px 0 8px; }
.list-head .section-title { margin: 0 16px; }
.search { display: flex; align-items: center; gap: 6px; height: 34px; padding: 0 10px; border-radius: 10px; background: var(--fill); color: var(--text-2); width: 200px; }
.search svg { width: 16px; height: 16px; flex: none; }
.search input { flex: 1; min-width: 0; border: 0; background: none; outline: none; font-size: 15px; }

.link-row { align-items: flex-start; padding-top: 12px; padding-bottom: 12px; }
.link-short { font-weight: 600; color: var(--accent); text-decoration: none; overflow-wrap: anywhere; }
.list-title { font-size: 15px; margin-top: 2px; }
.dest { color: inherit; text-decoration: none; }
.dest:hover { text-decoration: underline; }
.dest svg { width: 11px; height: 11px; margin-left: 3px; vertical-align: -1px; }
.meta { display: flex; gap: 12px; margin-top: 2px; }
.clicks { display: inline-flex; align-items: center; gap: 3px; }
.clicks svg { width: 13px; height: 13px; }
.row-actions { display: flex; flex: none; }

.edit-short { margin: 0 0 16px; font-weight: 600; color: var(--accent); overflow-wrap: anywhere; }
.qr-modal { display: flex; flex-direction: column; align-items: center; padding: 8px 0; }
.qr-modal :deep(.qr-img) { width: 240px; height: 240px; }
.qr-caption { margin: 12px 0 0; font-weight: 600; }

@media (max-width: 560px) {
  .card { padding: 16px; }
  .result { flex-direction: column; align-items: stretch; }
  .search { width: 140px; }
  .link-row { flex-direction: column; gap: 4px; }
  .row-actions { align-self: flex-end; margin: -6px -6px -6px 0; }
}
</style>
