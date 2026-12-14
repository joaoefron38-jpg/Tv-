import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ArrowDownToLine, Lock, Menu, X } from 'lucide-react';
import type { AnnouncementItem, SiteSettings } from '../types';

interface PublicLayoutProps {
  settings: SiteSettings | null;
  announcements: AnnouncementItem[];
  showAdminButton?: boolean;
  children: React.ReactNode;
}

const NAV_LINKS = [
  { to: '/', label: 'Início', end: true },
  { to: '/novidades', label: 'Novidades', end: false },
  { to: '/atualizacoes', label: 'Atualizações', end: false },
  { to: '/sorteios', label: 'Sorteios', end: false },
  { to: '/vencedores', label: 'Vencedores', end: false },
  { to: '/sobre', label: 'Sobre', end: false },
  { to: '/ajuda', label: 'Ajuda', end: false },
];

export function PublicLayout({ settings, announcements, showAdminButton = false, children }: PublicLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dismissedBannerId, setDismissedBannerId] = useState<string | null>(null);
  const [logoErrored, setLogoErrored] = useState(false);
  const tapCounterRef = useRef<{ count: number; lastAt: number }>({ count: 0, lastAt: 0 });
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setLogoErrored(false);
  }, [settings?.logo_url]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        navigate('/admin');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  const handleBrandCopyrightTap = () => {
    const now = Date.now();
    if (now - tapCounterRef.current.lastAt > 2500) {
      tapCounterRef.current = { count: 1, lastAt: now };
      return;
    }
    const nextCount = tapCounterRef.current.count + 1;
    tapCounterRef.current = { count: nextCount, lastAt: now };
    if (nextCount >= 5) {
      tapCounterRef.current = { count: 0, lastAt: 0 };
      navigate('/admin');
    }
  };

  useEffect(() => {
    if (!settings) return;
    if (settings.seo_title) {
      document.title = settings.seo_title;
    }
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && settings.seo_description) {
      metaDesc.setAttribute('content', settings.seo_description);
    }
    if (settings.favicon_url) {
      const iconLink = document.querySelector('link[rel="icon"]');
      if (iconLink) {
        iconLink.setAttribute('href', settings.favicon_url);
      }
    }
  }, [settings]);

  const pinnedAnnouncement = announcements.find((a) => a.is_pinned && a.id !== dismissedBannerId);
  const brandName = settings?.platform_name || 'efRon TV+';

  return (
    <div className="min-h-screen flex flex-col bg-[#080808] text-white">
      {/* Top Navigation Bar — adheres to 3-zone single-row contract */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080808]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Wordmark */}
          <Link
            to="/"
            className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50920] rounded"
          >
            {settings?.logo_url && !logoErrored ? (
              <img
                src={settings.logo_url}
                alt={brandName}
                referrerPolicy="no-referrer"
                onError={() => setLogoErrored(true)}
                className="h-7 w-auto object-contain"
              />
            ) : (
              <span className="font-display tracking-tight">
                efRon <span className="text-[#E50920]">TV+</span>
              </span>
            )}
          </Link>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="hidden lg:flex items-center gap-6" aria-label="Navegação principal">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    isActive
                      ? 'text-white after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#E50920]'
                      : 'text-[#999999] hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Admin Link (owner-only) + Primary CTA + Mobile Toggle */}
          <div className="flex items-center gap-3 shrink-0">
            {showAdminButton && (
              <Link
                to="/admin"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111114] px-3.5 py-2 text-xs font-medium text-[#CCCCCC] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-white/35 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Lock className="h-3.5 w-3.5 text-[#E50920]" aria-hidden="true" />
                <span>Painel Admin</span>
              </Link>
            )}

            <Link
              to="/atualizacoes"
              className="hidden sm:inline-flex items-center gap-2 rounded-lg bg-[#E50920] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#FF263F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Baixar App</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-[#111114] text-white lg:hidden hover:border-white/25"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Responsive Menu */}
        {mobileOpen && (
          <div className="border-t border-white/10 bg-[#111114] px-4 py-4 lg:hidden">
            <nav className="flex flex-col gap-1" aria-label="Menu móvel">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium transition-colors ${
                      isActive ? 'bg-[#E50920]/15 text-white' : 'text-[#999999] hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <Link
                to="/atualizacoes"
                className="mt-2 flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#E50920] px-4 text-sm font-semibold text-white hover:bg-[#FF263F]"
              >
                <ArrowDownToLine className="h-4 w-4" />
                <span>Baixar Última Versão</span>
              </Link>
              {showAdminButton && (
                <Link
                  to="/admin"
                  className="mt-2 flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#080808] px-4 text-sm font-medium text-white hover:border-white/35"
                >
                  <Lock className="h-4 w-4 text-[#E50920]" />
                  <span>Painel Admin</span>
                </Link>
              )}
            </nav>
          </div>
        )}
      </header>

      {/* Non-sticky Pinned Official Announcement Bar (respects 15% mobile sticky cap) */}
      {pinnedAnnouncement && (
        <div className="border-b border-white/10 bg-[#111114]">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 text-xs sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2.5 text-[#999999]">
              <span
                className={`font-semibold uppercase tracking-wider shrink-0 ${
                  pinnedAnnouncement.priority === 'critical' || pinnedAnnouncement.type === 'outage'
                    ? 'text-[#FF263F]'
                    : pinnedAnnouncement.type === 'new_version'
                      ? 'text-[#00C875]'
                      : 'text-white'
                }`}
              >
                Comunicado Oficial
              </span>
              <span aria-hidden="true">·</span>
              <p className="truncate text-white/90">
                <strong className="font-semibold text-white">{pinnedAnnouncement.title}</strong>
                <span className="hidden md:inline text-[#999999]"> — {pinnedAnnouncement.message}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDismissedBannerId(pinnedAnnouncement.id)}
              aria-label="Dispensar comunicado"
              className="shrink-0 p-1 text-[#999999] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Quiet Editorial Footer — zero fake telemetry tickers */}
      <footer className="border-t border-white/10 bg-[#080808] pt-14 pb-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
            <div className="md:col-span-2">
              <Link to="/" className="font-display text-xl font-bold tracking-tight text-white">
                efRon <span className="text-[#E50920]">TV+</span>
              </Link>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#999999]">
                {settings?.slogan || 'Sua diversão, em um só lugar.'} {settings?.description}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">Plataforma</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#999999]">
                <li>
                  <Link to="/novidades" className="hover:text-white transition-colors">
                    Novidades
                  </Link>
                </li>
                <li>
                  <Link to="/atualizacoes" className="hover:text-white transition-colors">
                    Central de Atualizações
                  </Link>
                </li>
                <li>
                  <Link to="/sorteios" className="hover:text-white transition-colors">
                    Sorteios de Tokens
                  </Link>
                </li>
                <li>
                  <Link to="/vencedores" className="hover:text-white transition-colors">
                    Vencedores
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">Institucional & Suporte</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#999999]">
                <li>
                  <Link to="/sobre" className="hover:text-white transition-colors">
                    Sobre o efRon TV+
                  </Link>
                </li>
                <li>
                  <Link to="/ajuda" className="hover:text-white transition-colors">
                    Centro de Ajuda
                  </Link>
                </li>
                {showAdminButton && (
                  <li>
                    <Link to="/admin" className="inline-flex items-center gap-1.5 hover:text-white transition-colors">
                      <Lock className="h-3.5 w-3.5 text-[#E50920]" aria-hidden="true" />
                      <span>Painel Administrativo</span>
                    </Link>
                  </li>
                )}
                {settings?.official_email && (
                  <li>
                    <a href={`mailto:${settings.official_email}`} className="hover:text-white transition-colors">
                      {settings.official_email}
                    </a>
                  </li>
                )}
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#999999] sm:flex-row sm:items-center">
            <p onClick={handleBrandCopyrightTap} className="select-none">
              © {new Date().getFullYear()} {brandName}. Todos os direitos reservados.
            </p>
            <div className="flex flex-wrap items-center gap-5">
              {settings?.official_telegram && (
                <a href={settings.official_telegram} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                  Telegram Oficial
                </a>
              )}
              {settings?.official_whatsapp && (
                <a href={settings.official_whatsapp} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                  WhatsApp Oficial
                </a>
              )}
              {settings?.social_instagram && (
                <a href={settings.social_instagram} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                  Instagram
                </a>
              )}
              {settings?.social_youtube && (
                <a href={settings.social_youtube} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                  YouTube
                </a>
              )}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
