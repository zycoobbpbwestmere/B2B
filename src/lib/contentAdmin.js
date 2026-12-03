import { supabase } from './supabaseClient';
import { slugify } from './productAdmin';

const nid = (prefix) => `${prefix}-${Date.now()}`;

function localKey(key) { return `zycoon_local_${key}`; }

function readLocal(key) {
  try { return JSON.parse(localStorage.getItem(localKey(key)) || '[]'); } catch { return []; }
}
function writeLocal(key, rows) {
  localStorage.setItem(localKey(key), JSON.stringify(rows));
}

async function loadStatic(key) {
  if (key === 'page_media') return [];
  const mod = await import(`../data/${key}.js`);
  if (key === 'categories') return mod.categories;
  if (key === 'testimonials') return mod.testimonials;
  if (key === 'gallery') return mod.galleryItems;
  if (key === 'reels') return mod.reels;
  return [];
}

async function crud(key, { get = true, row = null, id = null } = {}) {
  const tableMap = { products: 'products', categories: 'categories', testimonials: 'testimonials', gallery: 'gallery', reviews: 'product_reviews', reels: 'reels', page_media: 'page_media' };
  const table = tableMap[key];

  if (supabase) {
    if (get) {
      const { data, error } = await supabase.from(table).select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
    if (row) {
      const { error } = await supabase.from(table).upsert(row, { onConflict: 'id' });
      if (error) throw error;
      return;
    }
    if (id) {
      const { error } = await supabase.from(table).delete().eq('id', id);
      if (error) throw error;
      return;
    }
  }

  let rows = readLocal(key);
  if (!rows.length && key !== 'reviews') rows = await loadStatic(key);

  if (get) return rows;
  if (row) {
    const idx = rows.findIndex((r) => r.id === row.id);
    row.created_at = idx >= 0 ? rows[idx].created_at : new Date().toISOString();
    if (idx >= 0) rows[idx] = row; else rows.push(row);
    writeLocal(key, rows);
    return;
  }
  if (id) {
    writeLocal(key, rows.filter((r) => r.id !== id));
  }
}

export async function getAllContent(key) { return crud(key, { get: true }); }

export async function upsertContent(key, row) { await crud(key, { row }); }

export async function deleteContent(key, id) { await crud(key, { id }); }

export async function toggleContent(key, id, list) {
  const target = (await getAllContent(key)).find((r) => r.id === id) || list.find((r) => r.id === id);
  const current = target ? target.active !== false : true;
  return crud(key, {
    row: { ...(target || { id }), active: !current, id },
  });
}

export async function reorderContent(key, orderedIds) {
  if (supabase) {
    const updates = orderedIds.map((id, i) => ({ id, sort_order: i + 1 }));
    const { error } = await supabase.from(tableFor(key)).upsert(updates, { onConflict: 'id' });
    if (error) throw error;
    return;
  }
  let rows = readLocal(key);
  if (!rows.length) rows = await loadStatic(key);
  const byId = new Map(rows.map((r) => [r.id, r]));
  const next = orderedIds.map((id, i) => ({ ...(byId.get(id) || { id }), sort_order: i + 1 })).filter((r) => byId.has(r.id));
  writeLocal(key, next);
}

function tableFor(key) {
  return { products: 'products', categories: 'categories', testimonials: 'testimonials', gallery: 'gallery', reviews: 'product_reviews', reels: 'reels', page_media: 'page_media' }[key] || key;
}

// ── page-specific galleries (import / custom / lookbook) ──────
export const PAGE_MEDIA_PAGES = [
  { value: 'import', label: 'Import & Sourcing' },
  { value: 'custom', label: 'Custom Manufacturing' },
  { value: 'lookbook', label: 'Lookbook' },
];

export function pageMediaLabel(page) {
  return PAGE_MEDIA_PAGES.find((p) => p.value === page)?.label || page;
}

export async function getAllPageMedia(page = '') {
  if (supabase) {
    let query = supabase.from('page_media').select('*').order('sort_order', { ascending: true });
    if (page) query = query.eq('page', page);
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }
  const rows = readLocal('page_media');
  const filtered = page ? rows.filter((r) => r.page === page) : rows;
  return [...filtered].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
}

export async function getPageMedia(page) {
  const rows = await getAllPageMedia(page);
  return rows.filter((r) => r.active !== false);
}

// ── shape helpers ─────────────────────────────────────────────
export function newCategory(name = '') {
  const slug = slugify(name);
  return { id: slug, name, slug, description: '', image_color: '#291A13', active: true };
}

export function newTestimonial() {
  return { id: nid('t'), client_name: '', company_name: '', country: '', quote: '', rating: 0, active: true };
}

export function newReview(productId = '', productName = '') {
  return { id: nid('r'), product_id: productId, product_name: productName, author: '', rating: 5, comment: '', active: true };
}

export function newGalleryItem() {
  return { id: nid('g'), title: '', description: '', image: '', category_id: '', sort_order: 0, active: true };
}

export function newReel() {
  return { id: nid('rl'), video_url: '', caption: '', sort_order: 0, active: true };
}

export function newPageMedia(page = 'import') {
  return { id: nid('pm'), page, image: '', title: '', sort_order: 0, active: true };
}

export { slugify };