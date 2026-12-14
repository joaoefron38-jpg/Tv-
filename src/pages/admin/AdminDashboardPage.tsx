import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { isAuthorizedAdminUser, signOutAdmin } from '../../lib/firebase';
import { ensureAdminProfile, logAdminAction } from '../../lib/firestoreApi';
import { AdminAnnouncementsModule } from './AdminAnnouncementsModule';
import { AdminAuthGate, type AdminUser } from './AdminAuthGate';
import { AdminGiveawaysModule } from './AdminGiveawaysModule';
import { AdminLayout, type AdminSection } from './AdminLayout';
import { AdminNewsModule } from './AdminNewsModule';
import { AdminOverview } from './AdminOverview';
import { AdminSettingsModule } from './AdminSettingsModule';
import { AdminLogsModule, AdminSupportModule } from './AdminSupportAndLogs';
import { AdminTokensModule } from './AdminTokensModule';
import { AdminUpdatesModule } from './AdminUpdatesModule';
import { AdminWinnersModule } from './AdminWinnersModule';

interface AdminDashboardPageProps {
  authReady: boolean;
  user: User | null;
  onSettingsUpdated?: () => void;
}

export function AdminDashboardPage({
  authReady,
  user,
  onSettingsUpdated,
}: AdminDashboardPageProps) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [profileReady, setProfileReady] = useState(false);
  const [profileError, setProfileError] = useState('');

  const isAdmin = isAuthorizedAdminUser(user);
  const userUid = user?.uid || '';

  useEffect(() => {
    document.title = 'Administração | efRon TV+';
  }, []);

  useEffect(() => {
    if (!authReady || !user || !userUid || !isAdmin) {
      setProfileReady(false);
      setProfileError('');
      return;
    }
    let active = true;
    setProfileError('');
    ensureAdminProfile(user)
      .then(() => {
        if (active) setProfileReady(true);
      })
      .catch((err) => {
        if (active) {
          setProfileError(err instanceof Error ? err.message : 'Erro ao inicializar perfil administrativo.');
          setProfileReady(true);
        }
      });
    return () => {
      active = false;
    };
  }, [authReady, userUid, isAdmin]);

  const handleLogout = async () => {
    await logAdminAction('ADMIN_LOGOUT', 'session', user?.uid || '', 'Sessão administrativa encerrada');
    await signOutAdmin();
  };

  if (!authReady || (isAdmin && !profileReady)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#080808] text-sm text-[#999999]">
        A verificar sessão administrativa...
      </div>
    );
  }

  if (isAdmin && profileError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#080808] px-4">
        <div className="w-full max-w-md rounded-xl border border-[#E50920]/40 bg-[#111114] p-6 text-center space-y-4">
          <p className="text-sm font-semibold text-white">Não foi possível validar o perfil administrativo.</p>
          <p className="text-xs text-[#CCCCCC] break-words">{profileError}</p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-[#E50920] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF263F]"
            >
              Tentar Novamente
            </button>
            <button
              type="button"
              onClick={() => void signOutAdmin()}
              className="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-white hover:border-white/35"
            >
              Terminar Sessão
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <AdminAuthGate
        currentUser={user}
        onAuthenticated={() => {
          onSettingsUpdated?.();
        }}
      />
    );
  }

  const adminInfo: AdminUser = {
    uid: user.uid,
    email: user.email || '',
    displayName: user.displayName || 'Administrador',
    role: 'super_admin',
  };

  return (
    <AdminLayout
      admin={adminInfo}
      activeSection={section}
      onSelectSection={setSection}
      onLogout={handleLogout}
    >
      {section === 'overview' && <AdminOverview />}
      {section === 'news' && <AdminNewsModule />}
      {section === 'updates' && <AdminUpdatesModule />}
      {section === 'giveaways' && <AdminGiveawaysModule />}
      {section === 'winners' && <AdminWinnersModule />}
      {section === 'tokens' && <AdminTokensModule />}
      {section === 'announcements' && <AdminAnnouncementsModule />}
      {section === 'support' && <AdminSupportModule />}
      {section === 'settings' && <AdminSettingsModule onSettingsUpdated={onSettingsUpdated} />}
      {section === 'logs' && <AdminLogsModule />}
    </AdminLayout>
  );
}
