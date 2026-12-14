export interface SiteSettings {
  platform_name: string;
  slogan: string;
  description: string;
  logo_url: string;
  favicon_url: string;
  hero_banner_url: string;
  official_email: string;
  official_whatsapp: string;
  official_telegram: string;
  social_instagram: string;
  social_youtube: string;
  social_facebook: string;
  direct_download_mirror: string;
  seo_title: string;
  seo_description: string;
  about_headline: string;
  about_body: string;
  [key: string]: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  message: string;
  type: 'maintenance' | 'new_version' | 'new_features' | 'outage' | 'official' | 'promotion';
  priority: 'low' | 'normal' | 'high' | 'critical';
  valid_from: string;
  valid_until: string;
  status: 'published' | 'scheduled' | 'archived';
  is_pinned: boolean;
  created_at: string;
}

export interface NewsItem {
  id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  image_url: string;
  category: string;
  published_at: string;
  status: 'published' | 'draft';
  is_pinned: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface UpdateItem {
  id: string;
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
  is_active: boolean;
  download_available?: boolean;
  download_count: number;
}

export interface GiveawayItem {
  id: string;
  title: string;
  slug: string;
  banner_url: string;
  description: string;
  prize_name: string;
  winner_count: number;
  start_date: string;
  end_date: string;
  status: 'active' | 'closed' | 'completed';
  rules: string;
  drawn_at: string;
  draw_seed_hash?: string;
  entries_count: number;
}

export interface GiveawayEntryItem {
  id: string;
  giveaway_id: string;
  display_name: string;
  contact_masked: string;
  created_at: string;
}

export interface WinnerItem {
  id: string;
  giveaway_id: string;
  giveaway_title: string;
  entry_id?: string;
  display_name: string;
  prize_name: string;
  won_at: string;
  delivery_status: 'pending' | 'assigned' | 'delivered';
  published: boolean;
  draw_seed_hash?: string;
}

export interface RewardTokenItem {
  id: string;
  code_value?: string;
  code_masked: string;
  tier: string;
  status: 'available' | 'assigned' | 'delivered' | 'revoked';
  winner_id: string;
  winner_name: string;
  giveaway_id: string;
  giveaway_title: string;
  expires_at: string;
  notes: string;
  assigned_at: string;
  delivered_at: string;
  created_at: string;
}

export interface SupportMessageItem {
  id: string;
  name: string;
  contact: string;
  category: string;
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved';
  admin_reply: string;
  created_at: string;
}

export interface ActivityLogItem {
  id: string;
  admin_uid: string;
  admin_email: string;
  action: string;
  target_type: string;
  target_id: string;
  details: string;
  created_at: string;
}

export interface BootstrapData {
  settings: SiteSettings;
  announcements: AnnouncementItem[];
  currentUpdate: UpdateItem | null;
  latestNews: NewsItem[];
  activeGiveaways: GiveawayItem[];
  recentWinners: WinnerItem[];
}
