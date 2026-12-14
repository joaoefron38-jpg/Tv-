import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { apiRequest } from './api';
import { auth, db, getAdminIdToken, handleFirestoreError, OperationType } from './firebase';
import type {
  ActivityLogItem,
  AnnouncementItem,
  BootstrapData,
  GiveawayEntryItem,
  GiveawayItem,
  NewsItem,
  RewardTokenItem,
  SiteSettings,
  SupportMessageItem,
  UpdateItem,
  WinnerItem,
} from '../types';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  platform_name: 'efRon TV+',
  slogan: 'Sua diversão, em um só lugar.',
  description: '',
  logo_url: '',
  favicon_url: '',
  hero_banner_url: '',
  official_email: '',
  official_whatsapp: '',
  official_telegram: '',
  social_instagram: '',
  social_youtube: '',
  social_facebook: '',
  direct_download_mirror: '',
  seo_title: 'efRon TV+ | Site Oficial',
  seo_description: 'Plataforma oficial efRon TV+. Sua diversão, em um só lugar.',
  about_headline: 'efRon TV+ — Sua diversão, em um só lugar.',
  about_body: '',
};

const SITE_SETTINGS_ALLOWED_KEYS = [
  'platform_name',
  'slogan',
  'description',
  'logo_url',
  'favicon_url',
  'hero_banner_url',
  'official_email',
  'official_whatsapp',
  'official_telegram',
  'social_instagram',
  'social_youtube',
  'social_facebook',
  'direct_download_mirror',
  'seo_title',
  'seo_description',
  'about_headline',
  'about_body',
] as const;

function tsToIso(val: unknown): string {
  if (!val) return '';
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as any).toDate === 'function') {
    return (val as any).toDate().toISOString();
  }
  return String(val);
}

export function slugifyText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function isSafeOptionalUrlClient(input: string): boolean {
  const trimmed = input.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  return /^https?:\/\/.+/i.test(trimmed);
}

export function maskContactClient(contact: string): string {
  const trimmed = contact.trim();
  if (trimmed.includes('@')) {
    const [user, domain] = trimmed.split('@');
    const safeUser = user.length <= 2 ? `${user[0] ?? '*'}*` : `${user.slice(0, 2)}***`;
    return `${safeUser}@${domain}`;
  }
  if (trimmed.length <= 4) return '••••';
  return `${trimmed.slice(0, 3)} ••• ${trimmed.slice(-2)}`;
}

export function maskTokenCodeClient(code: string): string {
  const clean = code.trim();
  if (clean.length <= 4) return '••••';
  return `••••-••••-${clean.slice(-4)}`;
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function logAdminAction(
  action: string,
  targetType: string,
  targetId: string,
  details: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await addDoc(collection(db, 'admin_activity_logs'), {
      admin_uid: user.uid,
      admin_email: (user.email || 'admin').slice(0, 160),
      action: action.slice(0, 80),
      target_type: targetType.slice(0, 60),
      target_id: String(targetId).slice(0, 128),
      details: details.slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Activity log write skipped:', err);
  }
}

export async function recordAnalyticsEvent(
  eventType: 'page_view' | 'download' | 'giveaway_entry' | 'support_ticket',
  pagePath = '/',
  referenceId = ''
): Promise<void> {
  try {
    await addDoc(collection(db, 'analytics'), {
      event_type: eventType,
      path: (pagePath || '/').slice(0, 120),
      reference_id: String(referenceId || '').slice(0, 64),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Analytics must never interrupt UX
  }
}

// ============================================================================
// ADMIN PROFILE BOOTSTRAP
// ============================================================================

const adminEnsureInFlight = new Map<string, Promise<void>>();
const adminEnsureDone = new Set<string>();

export async function ensureAdminProfile(user: User): Promise<void> {
  if (adminEnsureDone.has(user.uid)) {
    return;
  }
  const existingPromise = adminEnsureInFlight.get(user.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const run = (async () => {
    const ref = doc(db, 'admins', user.uid);
    const safeEmail = (user.email || '').trim().slice(0, 160);
    const safeName = (user.displayName || 'Administrador').trim().slice(0, 120) || 'Administrador';

    let snap;
    try {
      snap = await getDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `admins/${user.uid}`);
    }

    if (!snap.exists()) {
      try {
        await setDoc(ref, {
          uid: user.uid,
          email: safeEmail,
          displayName: safeName,
          role: 'super_admin',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await logAdminAction('ADMIN_INITIAL_SETUP', 'administrator', user.uid, 'Primeiro administrador autenticado via Google');
      } catch (createError) {
        // Handle rare cross-tab race where another tab just created the admin doc
        let retrySnap;
        try {
          retrySnap = await getDoc(ref);
        } catch {
          handleFirestoreError(createError, OperationType.CREATE, `admins/${user.uid}`);
        }
        if (!retrySnap.exists()) {
          handleFirestoreError(createError, OperationType.CREATE, `admins/${user.uid}`);
        }
        try {
          await updateDoc(ref, {
            email: safeEmail,
            displayName: safeName,
            role: 'super_admin',
            updatedAt: serverTimestamp(),
          });
        } catch (updateError) {
          handleFirestoreError(updateError, OperationType.UPDATE, `admins/${user.uid}`);
        }
      }
    } else {
      const data = snap.data();
      if (data.email !== safeEmail || data.displayName !== safeName || data.role !== 'super_admin') {
        try {
          await updateDoc(ref, {
            email: safeEmail,
            displayName: safeName,
            role: 'super_admin',
            updatedAt: serverTimestamp(),
          });
        } catch (updateError) {
          handleFirestoreError(updateError, OperationType.UPDATE, `admins/${user.uid}`);
        }
      }
    }

    adminEnsureDone.add(user.uid);
  })();

  adminEnsureInFlight.set(user.uid, run);
  try {
    await run;
  } finally {
    adminEnsureInFlight.delete(user.uid);
  }
}

// ============================================================================
// SITE SETTINGS
// ============================================================================

export async function getSiteSettings(): Promise<SiteSettings> {
  const ref = doc(db, 'site_settings', 'global');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return { ...DEFAULT_SITE_SETTINGS };
    }
    const data = snap.data();
    return {
      ...DEFAULT_SITE_SETTINGS,
      ...Object.fromEntries(
        SITE_SETTINGS_ALLOWED_KEYS.map((k) => [k, typeof data[k] === 'string' ? data[k] : DEFAULT_SITE_SETTINGS[k]])
      ),
    } as SiteSettings;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'site_settings/global');
  }
}

export async function saveSiteSettings(settings: SiteSettings): Promise<SiteSettings> {
  const urlKeys = [
    'logo_url',
    'favicon_url',
    'hero_banner_url',
    'official_whatsapp',
    'official_telegram',
    'social_instagram',
    'social_youtube',
    'social_facebook',
    'direct_download_mirror',
  ];
  for (const key of urlKeys) {
    if (settings[key] && !isSafeOptionalUrlClient(settings[key])) {
      throw new Error(`Endereço inválido no campo ${key}. Use https://, http:// ou caminho interno.`);
    }
  }

  const payload: Record<string, unknown> = {
    platform_name: (settings.platform_name || 'efRon TV+').trim().slice(0, 80) || 'efRon TV+',
    slogan: (settings.slogan || '').trim().slice(0, 180),
    description: (settings.description || '').trim().slice(0, 1000),
    logo_url: (settings.logo_url || '').trim().slice(0, 2000),
    favicon_url: (settings.favicon_url || '').trim().slice(0, 2000),
    hero_banner_url: (settings.hero_banner_url || '').trim().slice(0, 2000),
    official_email: (settings.official_email || '').trim().slice(0, 160),
    official_whatsapp: (settings.official_whatsapp || '').trim().slice(0, 2000),
    official_telegram: (settings.official_telegram || '').trim().slice(0, 2000),
    social_instagram: (settings.social_instagram || '').trim().slice(0, 2000),
    social_youtube: (settings.social_youtube || '').trim().slice(0, 2000),
    social_facebook: (settings.social_facebook || '').trim().slice(0, 2000),
    direct_download_mirror: (settings.direct_download_mirror || '').trim().slice(0, 2000),
    seo_title: (settings.seo_title || '').trim().slice(0, 140),
    seo_description: (settings.seo_description || '').trim().slice(0, 320),
    about_headline: (settings.about_headline || '').trim().slice(0, 200),
    about_body: (settings.about_body || '').trim().slice(0, 4000),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'site_settings', 'global'), payload);
    await logAdminAction('UPDATE_SETTINGS', 'site_settings', 'global', 'Configurações gerais atualizadas');
    return getSiteSettings();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_settings/global');
  }
}

// ============================================================================
// ANNOUNCEMENTS
// ============================================================================

function mapAnnouncement(id: string, d: Record<string, any>): AnnouncementItem {
  return {
    id,
    title: String(d.title || ''),
    message: String(d.message || ''),
    type: d.type || 'official',
    priority: d.priority || 'normal',
    valid_from: String(d.valid_from || ''),
    valid_until: String(d.valid_until || ''),
    status: d.status || 'published',
    is_pinned: Boolean(d.is_pinned),
    created_at: tsToIso(d.createdAt),
  };
}

export async function listPublicAnnouncements(): Promise<AnnouncementItem[]> {
  try {
    const q = query(collection(db, 'announcements'), where('status', '==', 'published'), limit(50));
    const snap = await getDocs(q);
    const today = new Date().toISOString().slice(0, 10);
    const priorityRank: Record<string, number> = { critical: 4, high: 3, normal: 2, low: 1 };

    return snap.docs
      .map((docSnap) => mapAnnouncement(docSnap.id, docSnap.data()))
      .filter((a) => !a.valid_until || a.valid_until >= today)
      .sort((a, b) => {
        if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
        const pDiff = (priorityRank[b.priority] || 0) - (priorityRank[a.priority] || 0);
        if (pDiff !== 0) return pDiff;
        return b.created_at.localeCompare(a.created_at);
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'announcements');
  }
}

export async function listAdminAnnouncements(): Promise<AnnouncementItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'announcements'), limit(200)));
    return snap.docs
      .map((docSnap) => mapAnnouncement(docSnap.id, docSnap.data()))
      .sort((a, b) => {
        if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
        return b.created_at.localeCompare(a.created_at);
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'announcements');
  }
}

export async function saveAnnouncement(item: Partial<AnnouncementItem>): Promise<void> {
  const title = (item.title || '').trim().slice(0, 160);
  const message = (item.message || '').trim().slice(0, 1200);
  if (!title || !message) {
    throw new Error('Título e mensagem do comunicado são obrigatórios.');
  }

  const payload = {
    title,
    message,
    type: item.type || 'official',
    priority: item.priority || 'normal',
    valid_from: (item.valid_from || '').slice(0, 40),
    valid_until: (item.valid_until || '').slice(0, 40),
    status: item.status || 'published',
    is_pinned: Boolean(item.is_pinned),
    updatedAt: serverTimestamp(),
  };

  try {
    if (item.id) {
      await updateDoc(doc(db, 'announcements', item.id), payload);
      await logAdminAction('UPDATE_ANNOUNCEMENT', 'announcement', item.id, title);
    } else {
      const ref = await addDoc(collection(db, 'announcements'), {
        ...payload,
        createdAt: serverTimestamp(),
      });
      await logAdminAction('CREATE_ANNOUNCEMENT', 'announcement', ref.id, title);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'announcements');
  }
}

export async function deleteAnnouncement(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'announcements', id));
    await logAdminAction('DELETE_ANNOUNCEMENT', 'announcement', id, 'Comunicado removido');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `announcements/${id}`);
  }
}

// ============================================================================
// NEWS
// ============================================================================

function mapNews(id: string, d: Record<string, any>): NewsItem {
  return {
    id,
    title: String(d.title || ''),
    slug: String(d.slug || ''),
    summary: String(d.summary || ''),
    content: String(d.content || ''),
    image_url: String(d.image_url || ''),
    category: String(d.category || 'Novidades'),
    published_at: String(d.published_at || ''),
    status: d.status === 'draft' ? 'draft' : 'published',
    is_pinned: Boolean(d.is_pinned),
    created_at: tsToIso(d.createdAt),
    updated_at: tsToIso(d.updatedAt),
  };
}

export async function listPublicNews(category = 'Todas', search = ''): Promise<NewsItem[]> {
  try {
    const q = query(collection(db, 'news'), where('status', '==', 'published'), limit(150));
    const snap = await getDocs(q);
    let items = snap.docs
      .map((docSnap) => mapNews(docSnap.id, docSnap.data()))
      .sort((a, b) => {
        if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
        return b.published_at.localeCompare(a.published_at);
      });

    if (category && category !== 'Todas') {
      items = items.filter((n) => n.category === category);
    }
    const qText = search.trim().toLowerCase();
    if (qText) {
      items = items.filter(
        (n) =>
          n.title.toLowerCase().includes(qText) ||
          n.summary.toLowerCase().includes(qText) ||
          n.content.toLowerCase().includes(qText)
      );
    }
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'news');
  }
}

export async function getPublicNewsBySlug(slug: string): Promise<{ item: NewsItem; related: NewsItem[] }> {
  const all = await listPublicNews();
  const item = all.find((n) => n.slug === slug);
  if (!item) {
    throw new Error('Publicação não encontrada.');
  }
  const related = all.filter((n) => n.slug !== slug).slice(0, 3);
  return { item, related };
}

export async function listAdminNews(): Promise<NewsItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'news'), limit(200)));
    return snap.docs
      .map((docSnap) => mapNews(docSnap.id, docSnap.data()))
      .sort((a, b) => {
        if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
        return b.published_at.localeCompare(a.published_at);
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'news');
  }
}

export async function saveNews(item: Partial<NewsItem>): Promise<void> {
  const title = (item.title || '').trim().slice(0, 200);
  const summary = (item.summary || '').trim().slice(0, 500);
  const content = (item.content || '').trim().slice(0, 20000);
  const imageUrl = (item.image_url || '').trim().slice(0, 2000);

  if (!title || !summary || !content) {
    throw new Error('Título, resumo e conteúdo são obrigatórios.');
  }
  if (imageUrl && !isSafeOptionalUrlClient(imageUrl)) {
    throw new Error('URL da imagem inválido.');
  }

  let slug = item.slug && /^[a-z0-9-]+$/.test(item.slug) ? item.slug : slugifyText(title) || `noticia-${Date.now()}`;
  if (!item.id) {
    const existing = await getDocs(query(collection(db, 'news'), where('slug', '==', slug), limit(1)));
    if (!existing.empty) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`.slice(0, 120);
    }
  }

  const payload = {
    title,
    slug,
    summary,
    content,
    image_url: imageUrl,
    category: (item.category || 'Novidades').trim(),
    published_at: (item.published_at || new Date().toISOString().slice(0, 10)).slice(0, 40),
    status: item.status === 'draft' ? 'draft' : 'published',
    is_pinned: Boolean(item.is_pinned),
    updatedAt: serverTimestamp(),
  };

  try {
    if (item.id) {
      await updateDoc(doc(db, 'news', item.id), payload);
      await logAdminAction('UPDATE_NEWS', 'news', item.id, title);
    } else {
      const ref = await addDoc(collection(db, 'news'), {
        ...payload,
        createdAt: serverTimestamp(),
      });
      await logAdminAction('CREATE_NEWS', 'news', ref.id, title);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'news');
  }
}

export async function deleteNews(id: string, title: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'news', id));
    await logAdminAction('DELETE_NEWS', 'news', id, title);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `news/${id}`);
  }
}

// ============================================================================
// APP UPDATES & APK
// ============================================================================

function mapUpdate(id: string, d: Record<string, any>): UpdateItem {
  return {
    id,
    version: String(d.version || ''),
    release_date: String(d.release_date || ''),
    title: String(d.title || ''),
    description: String(d.description || ''),
    features: Array.isArray(d.features) ? d.features.map(String) : [],
    improvements: Array.isArray(d.improvements) ? d.improvements.map(String) : [],
    fixes: Array.isArray(d.fixes) ? d.fixes.map(String) : [],
    banner_url: String(d.banner_url || ''),
    download_url: String(d.download_url || ''),
    apk_filename: String(d.apk_filename || ''),
    apk_size_bytes: Number(d.apk_size_bytes || 0),
    release_notes: String(d.release_notes || ''),
    urgency: d.urgency || 'recommended',
    is_current: Boolean(d.is_current),
    is_active: d.is_active !== false,
    download_count: Number(d.download_count || 0),
  };
}

export async function listPublicUpdates(): Promise<UpdateItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'updates'), limit(100)));
    return snap.docs
      .map((docSnap) => mapUpdate(docSnap.id, docSnap.data()))
      .sort((a, b) => {
        if (a.is_current !== b.is_current) return a.is_current ? -1 : 1;
        return b.release_date.localeCompare(a.release_date);
      })
      .map((u) => ({
        ...u,
        download_available: Boolean(u.is_active && (u.apk_filename || u.download_url)),
        download_url: u.is_active ? u.download_url : '',
        apk_filename: u.is_active ? u.apk_filename : '',
      }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'updates');
  }
}

export async function listAdminUpdates(): Promise<UpdateItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'updates'), limit(100)));
    return snap.docs
      .map((docSnap) => mapUpdate(docSnap.id, docSnap.data()))
      .sort((a, b) => {
        if (a.is_current !== b.is_current) return a.is_current ? -1 : 1;
        return b.release_date.localeCompare(a.release_date);
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'updates');
  }
}

export interface SaveUpdatePayload {
  id?: string;
  version: string;
  release_date: string;
  title: string;
  description: string;
  features: string[];
  improvements: string[];
  fixes: string[];
  banner_url: string;
  download_url: string;
  apk_filename: string;
  apk_size_bytes: number;
  release_notes: string;
  urgency: 'recommended' | 'mandatory' | 'optional';
  is_current: boolean;
  is_active?: boolean;
  download_count?: number;
  confirmReplace?: boolean;
}

export async function saveUpdate(payload: SaveUpdatePayload): Promise<void> {
  const version = payload.version.trim().slice(0, 40);
  const title = payload.title.trim().slice(0, 180);
  const description = payload.description.trim().slice(0, 2000);
  if (!version || !title || !description) {
    throw new Error('Versão, título e descrição são obrigatórios.');
  }
  if (payload.download_url && !isSafeOptionalUrlClient(payload.download_url)) {
    throw new Error('URL de download inválido. Use https:// ou http://.');
  }
  if (payload.banner_url && !isSafeOptionalUrlClient(payload.banner_url)) {
    throw new Error('URL do banner inválido.');
  }

  const all = await listAdminUpdates();
  const currentOther = all.find((u) => u.is_current && u.id !== payload.id);

  if (payload.is_current && currentOther && !payload.confirmReplace) {
    const err = new Error(
      `A versão v${currentOther.version} é atualmente a versão principal. Confirme a substituição antes de publicar como atual.`
    ) as Error & { requiresConfirmation?: boolean };
    err.requiresConfirmation = true;
    throw err;
  }

  const cleanList = (arr: string[]) => arr.map((s) => s.trim().slice(0, 300)).filter(Boolean).slice(0, 30);

  const docData = {
    version,
    release_date: (payload.release_date || new Date().toISOString().slice(0, 10)).slice(0, 40),
    title,
    description,
    features: cleanList(payload.features),
    improvements: cleanList(payload.improvements),
    fixes: cleanList(payload.fixes),
    banner_url: payload.banner_url.trim().slice(0, 2000),
    download_url: payload.download_url.trim().slice(0, 2000),
    apk_filename: payload.apk_filename.trim().slice(0, 200),
    apk_size_bytes: Math.max(0, Number(payload.apk_size_bytes || 0)),
    release_notes: payload.release_notes.trim().slice(0, 2000),
    urgency: payload.urgency,
    is_current: Boolean(payload.is_current),
    is_active: payload.is_active !== false,
    download_count: Number(payload.download_count || 0),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    if (payload.is_current && currentOther) {
      batch.update(doc(db, 'updates', currentOther.id), {
        is_current: false,
        updatedAt: serverTimestamp(),
      });
    }

    if (payload.id) {
      batch.update(doc(db, 'updates', payload.id), docData);
      await batch.commit();
      await logAdminAction('UPDATE_VERSION', 'update', payload.id, `v${version}`);
    } else {
      const newRef = doc(collection(db, 'updates'));
      batch.set(newRef, {
        ...docData,
        download_count: 0,
        is_active: true,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
      await logAdminAction('CREATE_VERSION', 'update', newRef.id, `v${version} (${payload.is_current ? 'Atual' : 'Arquivo'})`);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'updates');
  }
}

export async function setCurrentUpdate(id: string, confirmReplace: boolean): Promise<void> {
  const all = await listAdminUpdates();
  const target = all.find((u) => u.id === id);
  if (!target) throw new Error('Versão não encontrada.');
  const currentOther = all.find((u) => u.is_current && u.id !== id);
  if (currentOther && !confirmReplace) {
    const err = new Error(
      `Substituir a versão atual v${currentOther.version} pela versão v${target.version}?`
    ) as Error & { requiresConfirmation?: boolean };
    err.requiresConfirmation = true;
    throw err;
  }

  try {
    const batch = writeBatch(db);
    if (currentOther) {
      batch.update(doc(db, 'updates', currentOther.id), {
        is_current: false,
        updatedAt: serverTimestamp(),
      });
    }
    batch.update(doc(db, 'updates', id), {
      is_current: true,
      is_active: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await logAdminAction('SET_CURRENT_VERSION', 'update', id, `Versão v${target.version} definida como atual`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `updates/${id}`);
  }
}

export async function toggleUpdateActive(u: UpdateItem): Promise<void> {
  try {
    const nextState = !u.is_active;
    await updateDoc(doc(db, 'updates', u.id), {
      is_active: nextState,
      updatedAt: serverTimestamp(),
    });
    await logAdminAction(
      nextState ? 'ACTIVATE_UPDATE_LINK' : 'DISABLE_UPDATE_LINK',
      'update',
      u.id,
      `v${u.version}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `updates/${u.id}`);
  }
}

export async function deleteUpdate(id: string, version: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'updates', id));
    await logAdminAction('DELETE_VERSION', 'update', id, `v${version}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `updates/${id}`);
  }
}

export async function recordUpdateDownload(update: UpdateItem): Promise<void> {
  try {
    await updateDoc(doc(db, 'updates', update.id), {
      download_count: increment(1),
      updatedAt: serverTimestamp(),
    });
    await recordAnalyticsEvent('download', '/atualizacoes', update.version);
  } catch (error) {
    console.warn('Could not increment download count:', error);
  }
}

// ============================================================================
// GIVEAWAYS & ENTRIES & WINNERS
// ============================================================================

function mapGiveaway(id: string, d: Record<string, any>): GiveawayItem {
  return {
    id,
    title: String(d.title || ''),
    slug: String(d.slug || ''),
    banner_url: String(d.banner_url || ''),
    description: String(d.description || ''),
    prize_name: String(d.prize_name || ''),
    winner_count: Number(d.winner_count || 1),
    start_date: String(d.start_date || ''),
    end_date: String(d.end_date || ''),
    status: d.status || 'active',
    rules: String(d.rules || ''),
    drawn_at: String(d.drawn_at || ''),
    draw_seed_hash: String(d.draw_seed_hash || ''),
    entries_count: Number(d.entries_count || 0),
  };
}

export async function listGiveaways(): Promise<GiveawayItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'giveaways'), limit(100)));
    const orderRank: Record<string, number> = { active: 1, closed: 2, completed: 3 };
    return snap.docs
      .map((docSnap) => mapGiveaway(docSnap.id, docSnap.data()))
      .sort((a, b) => {
        const diff = (orderRank[a.status] || 9) - (orderRank[b.status] || 9);
        if (diff !== 0) return diff;
        return b.end_date.localeCompare(a.end_date);
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'giveaways');
  }
}

export async function saveGiveaway(item: Partial<GiveawayItem>): Promise<void> {
  const title = (item.title || '').trim().slice(0, 180);
  const description = (item.description || '').trim().slice(0, 2000);
  const prizeName = (item.prize_name || '').trim().slice(0, 160);
  const rules = (item.rules || '').trim().slice(0, 4000);
  const bannerUrl = (item.banner_url || '').trim().slice(0, 2000);

  if (!title || !description || !prizeName || !rules) {
    throw new Error('Nome do sorteio, descrição, prémio e regulamento são obrigatórios.');
  }
  if (bannerUrl && !isSafeOptionalUrlClient(bannerUrl)) {
    throw new Error('URL do banner inválido.');
  }

  const slug = (item.slug && item.slug.trim()) || slugifyText(title) || `sorteio-${Date.now()}`;

  const payload = {
    title,
    slug: slug.slice(0, 120),
    banner_url: bannerUrl,
    description,
    prize_name: prizeName,
    winner_count: Math.max(1, Math.min(100, Number(item.winner_count || 1))),
    start_date: (item.start_date || new Date().toISOString().slice(0, 10)).slice(0, 40),
    end_date: (item.end_date || new Date(Date.now() + 7 * 86400_000).toISOString()).slice(0, 40),
    status: item.status === 'closed' ? 'closed' : 'active',
    rules,
    updatedAt: serverTimestamp(),
  };

  try {
    if (item.id) {
      await updateDoc(doc(db, 'giveaways', item.id), payload);
      await logAdminAction('UPDATE_GIVEAWAY', 'giveaway', item.id, title);
    } else {
      const ref = await addDoc(collection(db, 'giveaways'), {
        ...payload,
        drawn_at: '',
        draw_seed_hash: '',
        entries_count: 0,
        createdAt: serverTimestamp(),
      });
      await logAdminAction('CREATE_GIVEAWAY', 'giveaway', ref.id, title);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'giveaways');
  }
}

export async function deleteGiveaway(id: string, title: string): Promise<void> {
  try {
    const entriesSnap = await getDocs(query(collection(db, 'giveaways', id, 'entries'), limit(500)));
    if (!entriesSnap.empty) {
      for (let i = 0; i < entriesSnap.docs.length; i += 400) {
        const batch = writeBatch(db);
        for (const entryDoc of entriesSnap.docs.slice(i, i + 400)) {
          batch.delete(entryDoc.ref);
        }
        await batch.commit();
      }
    }
    await deleteDoc(doc(db, 'giveaways', id));
    await logAdminAction('DELETE_GIVEAWAY', 'giveaway', id, title);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `giveaways/${id}`);
  }
}

export async function enterGiveaway(
  giveawayId: string,
  displayName: string,
  contact: string,
  acceptedRules: boolean
): Promise<string> {
  if (!acceptedRules) {
    throw new Error('É necessário aceitar o regulamento do sorteio para participar.');
  }
  const cleanName = displayName.trim();
  const cleanContact = contact.trim();
  if (cleanName.length < 2 || cleanName.length > 60) {
    throw new Error('Indique um nome de exibição válido (2 a 60 caracteres).');
  }
  if (cleanContact.length < 6 || cleanContact.length > 100) {
    throw new Error('Indique um contacto válido (email ou telefone).');
  }

  const giveawayRef = doc(db, 'giveaways', giveawayId);
  const gSnap = await getDoc(giveawayRef);
  if (!gSnap.exists()) {
    throw new Error('Sorteio não encontrado.');
  }
  const gData = gSnap.data();
  if (gData.status !== 'active') {
    throw new Error('Este sorteio não está aberto para novas participações.');
  }
  if (gData.end_date && Date.parse(String(gData.end_date)) < Date.now()) {
    throw new Error('O prazo deste sorteio já encerrou.');
  }

  const normalized = cleanContact.toLowerCase().replace(/\s+/g, '');
  const entryId = await sha256Hex(`${giveawayId}:${normalized}`);
  const entryRef = doc(db, 'giveaways', giveawayId, 'entries', entryId);

  try {
    const batch = writeBatch(db);
    batch.set(entryRef, {
      giveaway_id: giveawayId,
      display_name: cleanName,
      contact_masked: maskContactClient(cleanContact),
      createdAt: serverTimestamp(),
    });
    batch.update(giveawayRef, {
      entries_count: Number(gData.entries_count || 0) + 1,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await recordAnalyticsEvent('giveaway_entry', '/sorteios', giveawayId);
    return 'Participação registada com sucesso! Boa sorte.';
  } catch (error: any) {
    if (error?.code === 'permission-denied' || String(error?.message || '').includes('permission-denied')) {
      throw new Error('Este contacto já está registado neste sorteio.');
    }
    handleFirestoreError(error, OperationType.WRITE, `giveaways/${giveawayId}/entries/${entryId}`);
  }
}

export async function listGiveawayEntries(giveawayId: string): Promise<GiveawayEntryItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'giveaways', giveawayId, 'entries'), limit(500)));
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          giveaway_id: String(d.giveaway_id || giveawayId),
          display_name: String(d.display_name || ''),
          contact_masked: String(d.contact_masked || ''),
          created_at: tsToIso(d.createdAt),
        };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `giveaways/${giveawayId}/entries`);
  }
}

export async function runGiveawayDraw(giveaway: GiveawayItem): Promise<{
  auditSeedHash: string;
  eligibleCount: number;
  winners: Array<{ id: string; display_name: string; prize_name: string }>;
}> {
  if (giveaway.status === 'completed') {
    throw new Error('Este sorteio já foi concluído e os resultados não podem ser alterados.');
  }

  const entries = await listGiveawayEntries(giveaway.id);
  if (entries.length === 0) {
    throw new Error('Não existem participantes elegíveis neste sorteio.');
  }

  const idToken = await getAdminIdToken();
  if (!idToken) {
    throw new Error('Sessão administrativa expirada.');
  }

  const drawResponse = await apiRequest<{
    selectedIndices: number[];
    drawnAt: string;
    auditSeedHash: string;
  }>(
    '/api/admin/draw-random',
    {
      method: 'POST',
      body: JSON.stringify({
        giveawayId: giveaway.id,
        totalEntries: entries.length,
        winnerCount: Math.min(giveaway.winner_count, entries.length),
      }),
    },
    idToken
  );

  const selectedEntries = drawResponse.selectedIndices.map((idx) => entries[idx]).filter(Boolean);
  if (selectedEntries.length === 0) {
    throw new Error('Falha ao selecionar vencedores aleatórios.');
  }

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'giveaways', giveaway.id), {
      status: 'completed',
      drawn_at: drawResponse.drawnAt,
      draw_seed_hash: drawResponse.auditSeedHash,
      updatedAt: serverTimestamp(),
    });

    const createdWinners: Array<{ id: string; display_name: string; prize_name: string }> = [];
    for (const entry of selectedEntries) {
      const winnerRef = doc(collection(db, 'giveaway_winners'));
      batch.set(winnerRef, {
        giveaway_id: giveaway.id,
        giveaway_title: giveaway.title.slice(0, 180),
        entry_id: entry.id,
        display_name: entry.display_name.slice(0, 80),
        prize_name: giveaway.prize_name.slice(0, 160),
        won_at: drawResponse.drawnAt,
        delivery_status: 'pending',
        published: true,
        draw_seed_hash: drawResponse.auditSeedHash,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      createdWinners.push({
        id: winnerRef.id,
        display_name: entry.display_name,
        prize_name: giveaway.prize_name,
      });
    }

    await batch.commit();
    await logAdminAction(
      'RUN_GIVEAWAY_DRAW',
      'giveaway',
      giveaway.id,
      `Sorteio realizado com ${entries.length} elegíveis (${createdWinners.length} vencedores). SeedHash: ${drawResponse.auditSeedHash}`
    );

    return {
      auditSeedHash: drawResponse.auditSeedHash,
      eligibleCount: entries.length,
      winners: createdWinners,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'giveaway_winners');
  }
}

// ============================================================================
// WINNERS
// ============================================================================

function mapWinner(id: string, d: Record<string, any>): WinnerItem {
  return {
    id,
    giveaway_id: String(d.giveaway_id || ''),
    giveaway_title: String(d.giveaway_title || ''),
    entry_id: String(d.entry_id || ''),
    display_name: String(d.display_name || ''),
    prize_name: String(d.prize_name || ''),
    won_at: String(d.won_at || ''),
    delivery_status: d.delivery_status || 'pending',
    published: Boolean(d.published),
    draw_seed_hash: String(d.draw_seed_hash || ''),
  };
}

export async function listPublicWinners(): Promise<WinnerItem[]> {
  try {
    const q = query(collection(db, 'giveaway_winners'), where('published', '==', true), limit(150));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => mapWinner(docSnap.id, docSnap.data()))
      .sort((a, b) => b.won_at.localeCompare(a.won_at));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'giveaway_winners');
  }
}

export async function listAdminWinners(): Promise<WinnerItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'giveaway_winners'), limit(200)));
    return snap.docs
      .map((docSnap) => mapWinner(docSnap.id, docSnap.data()))
      .sort((a, b) => b.won_at.localeCompare(a.won_at));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'giveaway_winners');
  }
}

export async function updateWinnerStatus(
  id: string,
  published: boolean,
  deliveryStatus: WinnerItem['delivery_status']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'giveaway_winners', id), {
      published: Boolean(published),
      delivery_status: deliveryStatus,
      updatedAt: serverTimestamp(),
    });
    await logAdminAction(
      'UPDATE_WINNER_STATUS',
      'giveaway_winner',
      id,
      `Publicado: ${published ? 'sim' : 'não'}, Entrega: ${deliveryStatus}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `giveaway_winners/${id}`);
  }
}

export async function deleteWinner(id: string, displayName: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'giveaway_winners', id));
    await logAdminAction('DELETE_WINNER', 'giveaway_winner', id, displayName);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `giveaway_winners/${id}`);
  }
}

// ============================================================================
// REWARD TOKENS
// ============================================================================

function mapRewardToken(id: string, d: Record<string, any>): RewardTokenItem {
  return {
    id,
    code_value: String(d.code_value || ''),
    code_masked: String(d.code_masked || ''),
    tier: String(d.tier || 'VIP'),
    status: d.status || 'available',
    winner_id: String(d.winner_id || ''),
    winner_name: String(d.winner_name || ''),
    giveaway_id: String(d.giveaway_id || ''),
    giveaway_title: String(d.giveaway_title || ''),
    expires_at: String(d.expires_at || ''),
    notes: String(d.notes || ''),
    assigned_at: String(d.assigned_at || ''),
    delivered_at: String(d.delivered_at || ''),
    created_at: tsToIso(d.createdAt),
  };
}

export async function listRewardTokens(): Promise<RewardTokenItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'reward_tokens'), limit(300)));
    return snap.docs
      .map((docSnap) => mapRewardToken(docSnap.id, docSnap.data()))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reward_tokens');
  }
}

export async function registerRewardTokens(params: {
  codesText: string;
  tier: string;
  expires_at: string;
  notes: string;
}): Promise<number> {
  const rawList = params.codesText
    .split(/[\n,;]+/)
    .map((c) => c.trim())
    .filter((c) => c.length >= 4 && c.length <= 200);

  if (rawList.length === 0) {
    throw new Error('Insira pelo menos um token válido do sistema oficial (mín. 4 caracteres).');
  }

  try {
    const batch = writeBatch(db);
    for (const code of rawList) {
      const ref = doc(collection(db, 'reward_tokens'));
      batch.set(ref, {
        code_value: code,
        code_masked: maskTokenCodeClient(code),
        tier: (params.tier || 'VIP').trim().slice(0, 60),
        status: 'available',
        winner_id: '',
        winner_name: '',
        giveaway_id: '',
        giveaway_title: '',
        expires_at: (params.expires_at || '').slice(0, 40),
        notes: (params.notes || '').trim().slice(0, 500),
        assigned_at: '',
        delivered_at: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    await logAdminAction(
      'REGISTER_TOKENS',
      'reward_token',
      'batch',
      `${rawList.length} tokens registados (${params.tier || 'VIP'})`
    );
    return rawList.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'reward_tokens');
  }
}

export async function assignTokenToWinner(tokenId: string, winner: WinnerItem): Promise<void> {
  try {
    const nowIso = new Date().toISOString();
    const batch = writeBatch(db);
    batch.update(doc(db, 'reward_tokens', tokenId), {
      status: 'assigned',
      winner_id: winner.id,
      winner_name: winner.display_name.slice(0, 80),
      giveaway_id: winner.giveaway_id,
      giveaway_title: winner.giveaway_title.slice(0, 180),
      assigned_at: nowIso,
      updatedAt: serverTimestamp(),
    });
    if (winner.delivery_status === 'pending') {
      batch.update(doc(db, 'giveaway_winners', winner.id), {
        delivery_status: 'assigned',
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    await logAdminAction('ASSIGN_TOKEN', 'reward_token', tokenId, `Atribuído a ${winner.display_name}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `reward_tokens/${tokenId}`);
  }
}

export async function markTokenStatus(
  tokenItem: RewardTokenItem,
  status: 'delivered' | 'revoked'
): Promise<void> {
  try {
    const batch = writeBatch(db);
    if (status === 'delivered') {
      batch.update(doc(db, 'reward_tokens', tokenItem.id), {
        status: 'delivered',
        delivered_at: new Date().toISOString(),
        updatedAt: serverTimestamp(),
      });
      if (tokenItem.winner_id) {
        batch.update(doc(db, 'giveaway_winners', tokenItem.winner_id), {
          delivery_status: 'delivered',
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      await logAdminAction('DELIVER_TOKEN', 'reward_token', tokenItem.id, 'Token marcado como entregue');
    } else {
      batch.update(doc(db, 'reward_tokens', tokenItem.id), {
        status: 'revoked',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      await logAdminAction('REVOKE_TOKEN', 'reward_token', tokenItem.id, 'Token revogado');
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reward_tokens/${tokenItem.id}`);
  }
}

export async function deleteRewardToken(id: string, codeMasked: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reward_tokens', id));
    await logAdminAction('DELETE_TOKEN', 'reward_token', id, codeMasked);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reward_tokens/${id}`);
  }
}

// ============================================================================
// SUPPORT MESSAGES
// ============================================================================

export async function submitSupportMessage(params: {
  name: string;
  contact: string;
  category: string;
  subject: string;
  message: string;
}): Promise<void> {
  const cleanName = params.name.trim().slice(0, 80);
  const cleanContact = params.contact.trim().slice(0, 120);
  const cleanSubject = params.subject.trim().slice(0, 140);
  const cleanMessage = params.message.trim().slice(0, 2000);
  const cleanCategory = (params.category || 'Geral').trim().slice(0, 40);

  if (cleanName.length < 2 || cleanContact.length < 5 || cleanSubject.length < 3 || cleanMessage.length < 10) {
    throw new Error('Preencha todos os campos obrigatórios com informação suficiente.');
  }

  try {
    const ref = await addDoc(collection(db, 'support_messages'), {
      name: cleanName,
      contact: cleanContact,
      category: cleanCategory,
      subject: cleanSubject,
      message: cleanMessage,
      status: 'open',
      admin_reply: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await recordAnalyticsEvent('support_ticket', '/ajuda', ref.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'support_messages');
  }
}

export async function listSupportMessages(): Promise<SupportMessageItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'support_messages'), limit(200)));
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          name: String(d.name || ''),
          contact: String(d.contact || ''),
          category: String(d.category || ''),
          subject: String(d.subject || ''),
          message: String(d.message || ''),
          status: d.status || 'open',
          admin_reply: String(d.admin_reply || ''),
          created_at: tsToIso(d.createdAt),
        } as SupportMessageItem;
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'support_messages');
  }
}

export async function updateSupportTicket(
  msg: SupportMessageItem,
  status: SupportMessageItem['status'],
  adminReply: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'support_messages', msg.id), {
      status,
      admin_reply: adminReply.trim().slice(0, 2000),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction('UPDATE_SUPPORT_TICKET', 'support_message', msg.id, `Estado: ${status}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `support_messages/${msg.id}`);
  }
}

export async function deleteSupportMessage(id: string, subject: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'support_messages', id));
    await logAdminAction('DELETE_SUPPORT_MESSAGE', 'support_message', id, subject);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `support_messages/${id}`);
  }
}

// ============================================================================
// ACTIVITY LOGS & DASHBOARD OVERVIEW & PUBLIC BOOTSTRAP
// ============================================================================

export async function listActivityLogs(): Promise<ActivityLogItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'admin_activity_logs'), limit(150)));
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          admin_uid: String(d.admin_uid || ''),
          admin_email: String(d.admin_email || ''),
          action: String(d.action || ''),
          target_type: String(d.target_type || ''),
          target_id: String(d.target_id || ''),
          details: String(d.details || ''),
          created_at: tsToIso(d.createdAt),
        } as ActivityLogItem;
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_activity_logs');
  }
}

export async function fetchPublicBootstrap(): Promise<BootstrapData> {
  const [settings, announcements, updates, news, giveaways, winners] = await Promise.all([
    getSiteSettings(),
    listPublicAnnouncements(),
    listPublicUpdates(),
    listPublicNews(),
    listGiveaways(),
    listPublicWinners(),
  ]);

  const currentUpdate = updates.find((u) => u.is_current && u.is_active) || null;
  const activeGiveaways = giveaways.filter((g) => g.status === 'active').slice(0, 3);

  return {
    settings,
    announcements: announcements.slice(0, 6),
    currentUpdate,
    latestNews: news.slice(0, 4),
    activeGiveaways,
    recentWinners: winners.slice(0, 6),
  };
}

export interface AdminDashboardData {
  stats: {
    totalVisits: number;
    totalNews: number;
    publishedUpdates: number;
    activeGiveaways: number;
    totalParticipants: number;
    assignedTokens: number;
    totalDownloads: number;
  };
  charts: {
    daily: Array<{ day: string; visits: number; downloads: number; entries: number }>;
    newsByMonth: Array<{ period: string; count: number }>;
  };
  recent: {
    news: NewsItem[];
    updates: UpdateItem[];
    giveaways: GiveawayItem[];
    logs: ActivityLogItem[];
  };
}

export async function fetchAdminDashboardData(): Promise<AdminDashboardData> {
  const [news, updates, giveaways, tokens, logs, analyticsSnap] = await Promise.all([
    listAdminNews(),
    listAdminUpdates(),
    listGiveaways(),
    listRewardTokens(),
    listActivityLogs(),
    getDocs(query(collection(db, 'analytics'), limit(1000))),
  ]);

  const events = analyticsSnap.docs.map((d) => ({
    event_type: String(d.data().event_type || ''),
    created_at: tsToIso(d.data().createdAt),
  }));

  const totalVisits = events.filter((e) => e.event_type === 'page_view').length;
  const publishedUpdates = updates.filter((u) => u.is_active).length;
  const activeGiveaways = giveaways.filter((g) => g.status === 'active').length;
  const totalParticipants = giveaways.reduce((acc, g) => acc + (g.entries_count || 0), 0);
  const assignedTokens = tokens.filter((t) => t.status === 'assigned' || t.status === 'delivered').length;
  const totalDownloads = updates.reduce((acc, u) => acc + (u.download_count || 0), 0);

  const dayMap = new Map<string, { day: string; visits: number; downloads: number; entries: number }>();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10);
    dayMap.set(d, { day: d, visits: 0, downloads: 0, entries: 0 });
  }
  for (const ev of events) {
    const day = ev.created_at.slice(0, 10);
    const bucket = dayMap.get(day);
    if (!bucket) continue;
    if (ev.event_type === 'page_view') bucket.visits++;
    else if (ev.event_type === 'download') bucket.downloads++;
    else if (ev.event_type === 'giveaway_entry') bucket.entries++;
  }

  const monthMap = new Map<string, number>();
  for (const n of news) {
    const p = (n.published_at || '').slice(0, 7);
    if (p) monthMap.set(p, (monthMap.get(p) || 0) + 1);
  }
  const newsByMonth = Array.from(monthMap.entries())
    .map(([period, count]) => ({ period, count }))
    .sort((a, b) => b.period.localeCompare(a.period))
    .slice(0, 6);

  return {
    stats: {
      totalVisits,
      totalNews: news.length,
      publishedUpdates,
      activeGiveaways,
      totalParticipants,
      assignedTokens,
      totalDownloads,
    },
    charts: {
      daily: Array.from(dayMap.values()),
      newsByMonth,
    },
    recent: {
      news: news.slice(0, 4),
      updates: updates.slice(0, 4),
      giveaways: giveaways.slice(0, 4),
      logs: logs.slice(0, 8),
    },
  };
}
