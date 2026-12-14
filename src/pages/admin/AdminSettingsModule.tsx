import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AdminImagePicker } from '../../components/admin/AdminImagePicker';
import { getSiteSettings, saveSiteSettings } from '../../lib/firestoreApi';
import type { SiteSettings } from '../../types';

interface AdminSettingsModuleProps {
  onSettingsUpdated?: () => void;
}

export function AdminSettingsModule({ onSettingsUpdated }: AdminSettingsModuleProps) {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getSiteSettings().then(setSettings);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setSaved(false);
    setError('');
    try {
      const updated = await saveSiteSettings(settings);
      setSettings(updated);
      setSaved(true);
      onSettingsUpdated?.();
    } catch (err: any) {
      setError(err.message || 'Erro ao guardar configurações.');
    } finally {
      setSaving(false);
    }
  };

  if (!settings) {
    return <div className="rounded-xl border border-white/10 bg-[#111114] p-8 text-sm text-[#999999]">A carregar...</div>;
  }

  const updateField = (key: keyof SiteSettings, value: string) => {
    setSettings((prev) => (prev ? { ...prev, [key]: value } : prev));
    setSaved(false);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Configurações Gerais do Site</h2>
          <p className="text-xs text-[#999999]">
            Todas as alterações aqui aplicadas refletem imediatamente no site público sem editar código.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[#E50920] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#FF263F] disabled:opacity-50"
        >
          {saving ? 'A guardar...' : 'Guardar Configurações'}
        </button>
      </div>

      {saved && (
        <div className="flex items-center gap-2 rounded-lg border border-[#00C875]/40 bg-[#00C875]/10 px-4 py-3 text-xs text-white">
          <CheckCircle2 className="h-4 w-4 text-[#00C875]" />
          <span>Configurações atualizadas e publicadas no site oficial.</span>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-[#E50920]/40 bg-[#E50920]/10 px-4 py-3 text-xs text-white">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#111114] p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-white">Identidade & Banner Principal</h3>
          <div>
            <label className="block text-xs text-[#CCCCCC]">Nome da Plataforma</label>
            <input
              type="text"
              value={settings.platform_name || ''}
              onChange={(e) => updateField('platform_name', e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-[#CCCCCC]">Slogan</label>
            <input
              type="text"
              value={settings.slogan || ''}
              onChange={(e) => updateField('slogan', e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-[#CCCCCC]">Descrição Institucional</label>
            <textarea
              rows={3}
              value={settings.description || ''}
              onChange={(e) => updateField('description', e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#080808] p-3 text-sm text-white"
            />
          </div>
          <AdminImagePicker
            label="Banner Principal (Página Inicial)"
            value={settings.hero_banner_url || ''}
            onChange={(url) => updateField('hero_banner_url', url)}
          />
          <AdminImagePicker
            label="Logo da Plataforma (opcional)"
            value={settings.logo_url || ''}
            onChange={(url) => updateField('logo_url', url)}
            hint="Se vazio, exibe o logótipo tipográfico oficial efRon TV+."
          />
          <AdminImagePicker
            label="Favicon (Ícone do Separador)"
            value={settings.favicon_url || ''}
            onChange={(url) => updateField('favicon_url', url)}
          />
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111114] p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-white">Contactos, Grupos Oficiais & Redes</h3>
          <div>
            <label className="block text-xs text-[#CCCCCC]">Email Oficial</label>
            <input
              type="email"
              value={settings.official_email || ''}
              onChange={(e) => updateField('official_email', e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-[#CCCCCC]">Link WhatsApp Oficial</label>
            <input
              type="url"
              value={settings.official_whatsapp || ''}
              onChange={(e) => updateField('official_whatsapp', e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-[#CCCCCC]">Link Telegram Oficial</label>
            <input
              type="url"
              value={settings.official_telegram || ''}
              onChange={(e) => updateField('official_telegram', e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs text-[#CCCCCC]">Instagram</label>
              <input
                type="url"
                value={settings.social_instagram || ''}
                onChange={(e) => updateField('social_instagram', e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#CCCCCC]">YouTube</label>
              <input
                type="url"
                value={settings.social_youtube || ''}
                onChange={(e) => updateField('social_youtube', e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#CCCCCC]">Facebook</label>
              <input
                type="url"
                value={settings.social_facebook || ''}
                onChange={(e) => updateField('social_facebook', e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-xs text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#CCCCCC]">Espelho Oficial de Downloads</label>
            <input
              type="url"
              value={settings.direct_download_mirror || ''}
              onChange={(e) => updateField('direct_download_mirror', e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
            />
          </div>
        </div>

        <div className="lg:col-span-2 rounded-xl border border-white/10 bg-[#111114] p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-white">SEO & Página Sobre</h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs text-[#CCCCCC]">Título SEO (&lt;title&gt;)</label>
              <input
                type="text"
                value={settings.seo_title || ''}
                onChange={(e) => updateField('seo_title', e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#CCCCCC]">Headline da Página Sobre</label>
              <input
                type="text"
                value={settings.about_headline || ''}
                onChange={(e) => updateField('about_headline', e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#CCCCCC]">Meta Descrição SEO</label>
            <input
              type="text"
              value={settings.seo_description || ''}
              onChange={(e) => updateField('seo_description', e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-[#CCCCCC]">Texto Institucional (Sobre)</label>
            <textarea
              rows={3}
              value={settings.about_body || ''}
              onChange={(e) => updateField('about_body', e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#080808] p-3 text-sm text-white"
            />
          </div>
        </div>
      </div>
    </form>
  );
}
