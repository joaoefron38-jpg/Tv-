import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_APK_DIR = path.resolve(process.cwd(), 'uploads', 'apk');
const UPLOADS_IMG_DIR = path.resolve(process.cwd(), 'uploads', 'images');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_APK_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_IMG_DIR, { recursive: true });

export const DB_PATH = path.join(DATA_DIR, 'efrontv.db');
export const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS administrators (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      recovery_code_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'super_admin',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_login_at TEXT
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_id INTEGER,
      token_hash TEXT NOT NULL UNIQUE,
      ip_address TEXT,
      user_agent TEXT,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (admin_id) REFERENCES administrators(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS login_attempts (
      ip_address TEXT PRIMARY KEY,
      attempts INTEGER NOT NULL DEFAULT 0,
      locked_until TEXT,
      last_attempt_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS news (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      summary TEXT NOT NULL,
      content TEXT NOT NULL,
      image_url TEXT DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Novidades',
      published_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('published', 'draft')),
      is_pinned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS updates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      version TEXT NOT NULL UNIQUE,
      release_date TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      features_json TEXT NOT NULL DEFAULT '[]',
      improvements_json TEXT NOT NULL DEFAULT '[]',
      fixes_json TEXT NOT NULL DEFAULT '[]',
      banner_url TEXT DEFAULT '',
      download_url TEXT DEFAULT '',
      apk_filename TEXT DEFAULT '',
      apk_size_bytes INTEGER DEFAULT 0,
      release_notes TEXT DEFAULT '',
      urgency TEXT NOT NULL DEFAULT 'recommended' CHECK(urgency IN ('recommended', 'mandatory', 'optional')),
      is_current INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      download_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS giveaways (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      banner_url TEXT DEFAULT '',
      description TEXT NOT NULL,
      prize_name TEXT NOT NULL,
      winner_count INTEGER NOT NULL DEFAULT 1,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'closed', 'completed')),
      rules TEXT NOT NULL,
      drawn_at TEXT,
      draw_seed_hash TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS giveaway_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      giveaway_id INTEGER NOT NULL,
      display_name TEXT NOT NULL,
      contact_masked TEXT NOT NULL,
      contact_hash TEXT NOT NULL,
      ip_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (giveaway_id) REFERENCES giveaways(id) ON DELETE CASCADE,
      UNIQUE(giveaway_id, contact_hash)
    );

    CREATE TABLE IF NOT EXISTS giveaway_winners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      giveaway_id INTEGER NOT NULL,
      entry_id INTEGER,
      display_name TEXT NOT NULL,
      prize_name TEXT NOT NULL,
      won_at TEXT NOT NULL DEFAULT (datetime('now')),
      delivery_status TEXT NOT NULL DEFAULT 'pending' CHECK(delivery_status IN ('pending', 'assigned', 'delivered')),
      published INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (giveaway_id) REFERENCES giveaways(id) ON DELETE CASCADE,
      FOREIGN KEY (entry_id) REFERENCES giveaway_entries(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS reward_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code_encrypted TEXT NOT NULL,
      code_masked TEXT NOT NULL,
      tier TEXT NOT NULL DEFAULT 'VIP',
      status TEXT NOT NULL DEFAULT 'available' CHECK(status IN ('available', 'assigned', 'delivered', 'revoked')),
      winner_id INTEGER,
      giveaway_id INTEGER,
      expires_at TEXT,
      notes TEXT DEFAULT '',
      assigned_at TEXT,
      delivered_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (winner_id) REFERENCES giveaway_winners(id) ON DELETE SET NULL,
      FOREIGN KEY (giveaway_id) REFERENCES giveaways(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'official' CHECK(type IN ('maintenance', 'new_version', 'new_features', 'outage', 'official', 'promotion')),
      priority TEXT NOT NULL DEFAULT 'normal' CHECK(priority IN ('low', 'normal', 'high', 'critical')),
      valid_from TEXT,
      valid_until TEXT,
      status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('published', 'scheduled', 'archived')),
      is_pinned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS support_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      contact TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Geral',
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'in_progress', 'resolved')),
      admin_reply TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_id INTEGER,
      admin_username TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT DEFAULT '',
      details TEXT DEFAULT '',
      ip_address TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS analytics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL CHECK(event_type IN ('page_view', 'download', 'giveaway_entry', 'support_ticket')),
      path TEXT NOT NULL DEFAULT '/',
      reference_id TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  seedInitialData();
}

function seedInitialData(): void {
  const settingsCount = (db.prepare('SELECT COUNT(*) as c FROM site_settings').get() as { c: number }).c;
  if (settingsCount === 0) {
    const defaults: Record<string, string> = {
      platform_name: 'efRon TV+',
      slogan: 'Sua diversão, em um só lugar.',
      description: 'Site oficial do aplicativo efRon TV+.',
      logo_url: '',
      favicon_url: '/favicon.svg',
      hero_banner_url: '',
      official_email: '',
      official_whatsapp: '',
      official_telegram: '',
      social_instagram: '',
      social_youtube: '',
      social_facebook: '',
      direct_download_mirror: '',
      seo_title: 'efRon TV+ | Site Oficial',
      seo_description: 'Site oficial do efRon TV+. Sua diversão, em um só lugar.',
      about_headline: '',
      about_body: '',
    };
    const insertSetting = db.prepare('INSERT INTO site_settings (key, value) VALUES (?, ?)');
    const tx = db.transaction(() => {
      for (const [k, v] of Object.entries(defaults)) {
        insertSetting.run(k, v);
      }
    });
    tx();
  }
}
