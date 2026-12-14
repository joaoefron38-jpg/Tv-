import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  Download,
  Gift,
  KeyRound,
  LogOut,
  Menu,
  MessageSquare,
  Newspaper,
  Settings,
  Shield,
  Trophy,
  X,
} from 'lucide-react';
import type { AdminUser } from './AdminAuthGate';

export type AdminSection =
  | 'overview'
  | 'news'
  | 'updates'
  | 'giveaways'
  | 'winners'
  | 'tokens'
  | 'announcements'
  | 'support'
  | 'settings'
  | 'logs';

interface AdminLayoutProps {
  admin: AdminUser;
  activeSection: AdminSection;
  onSelectSection: (section: AdminSection) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const MENU_ITEMS: Array<{ id: AdminSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Dashboard', icon: BarChart3 },
  { id: 'news', label: 'Novidades', icon: Newspaper },
  { id: 'updates', label: 'Atualizações & APK', icon: Download },
  { id: 'giveaways', label: 'Sorteios', icon: Gift },
  { id: 'winners', label: 'Vencedores', icon: Trophy },
  { id: 'tokens', label: 'Tokens de Prémio', icon: KeyRound },
  { id: 'announcements', label: 'Comunicados', icon: Bell },
  { id: 'support', label: 'Mensagens de Suporte', icon: MessageSquare },
  { id: 'settings', label: 'Configurações Gerais', icon: Settings },
  { id: 'logs', label: 'Registo de Atividades', icon: Shield },
];

export function AdminLayout({
  admin,
  activeSection,
  onSelectSection,
  onLogout,
  children,
}: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentLabel = MENU_ITEMS.find((m) => m.id === activeSection)?.label || 'Dashboard';

  const SidebarBody = () => (
    <div className="flex h-full flex-col justify-between bg-[#111114] border-r border-white/10">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <span className="font-display text-lg font-bold tracking-tight text-white">
            efRon <span className="text-[#E50920]">TV+</span>
          </span>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded p-1 text-[#999999] hover:text-white lg:hidden"
            aria-label="Fechar barra lateral"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="p-3 space-y-1" aria-label="Navegação administrativa">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#E50920] text-white'
                    : 'text-[#999999] hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3 px-1">
          <p className="text-xs font-semibold text-white truncate">{admin.displayName}</p>
          <p className="text-[11px] text-[#999999] truncate">{admin.email}</p>
        </div>
        <div className="space-y-2">
          <Link
            to="/"
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#E50920] px-3 py-2 text-xs font-semibold text-white hover:bg-[#FF263F] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Voltar ao Site</span>
          </Link>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#080808] px-3 py-2 text-xs font-semibold text-white hover:border-[#E50920] transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Terminar Sessão</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#080808] text-white">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarBody />
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 h-full">
            <SidebarBody />
          </div>
          <div className="flex-1 bg-black/70" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/10 bg-[#080808]/95 px-4 sm:px-6 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir menu administrativo"
              className="rounded-lg border border-white/10 bg-[#111114] p-2 text-white lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-[#999999] hidden sm:inline">Administração</span>
              <span className="text-[#999999] hidden sm:inline">/</span>
              <h1 className="font-display font-bold text-white truncate">{currentLabel}</h1>
            </div>
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111114] px-3.5 py-2 text-xs font-semibold text-white hover:border-white/35 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#E50920]" />
            <span>Voltar ao Site</span>
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
