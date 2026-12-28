import { postJSON, request } from './api';
import { toast } from './toast';

export interface ShortLink {
  slug: string;
  url: string;
  title: string;
  clicks: number;
  createdAt: number;
  lastClickedAt: number | null;
  shortUrl: string;
}

export const fetchLinks = () => request<{ links: ShortLink[] }>('/admin/api/links').then((r) => r.links);
export const createLink = (url: string, slug: string) => postJSON<ShortLink>('/admin/api/links', { url, slug });
export const updateLink = (slug: string, url: string) => postJSON<ShortLink>('/admin/api/links/update', { slug, url });
export const deleteLink = (slug: string) => postJSON<{ ok: true }>('/admin/api/links/delete', { slug });

export async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast('已複製');
  } catch {
    toast('複製失敗');
  }
}

export const displayUrl = (u: string) => u.replace(/^https?:\/\//, '').replace(/\/$/, '');

const dateFmt = new Intl.DateTimeFormat('zh-TW', { year: 'numeric', month: 'numeric', day: 'numeric' });
export const fmtDate = (t: number) => dateFmt.format(t);
