import { useEffect, useState } from 'react';
import { formatDatePT } from '../../lib/api';
import { fetchAdminDashboardData, type AdminDashboardData } from '../../lib/firestoreApi';

export function AdminOverview() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminDashboardData()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl border border-white/10 bg-[#111114]" />
        ))}
      </div>
    );
  }

  const statCards = [
    { label: 'Total de Visitas', value: data.stats.totalVisits },
    { label: 'Publicações', value: data.stats.totalNews },
    { label: 'Atualizações Publicadas', value: data.stats.publishedUpdates },
    { label: 'Sorteios Ativos', value: data.stats.activeGiveaways, highlight: 'text-[#00C875]' },
    { label: 'Participantes em Sorteios', value: data.stats.totalParticipants },
    { label: 'Tokens Atribuídos / Entregues', value: data.stats.assignedTokens, highlight: 'text-[#FF263F]' },
  ];

  const maxVisits = Math.max(1, ...data.charts.daily.map((d) => d.visits));
  const maxDownloads = Math.max(1, ...data.charts.daily.map((d) => d.downloads + d.entries));
  const maxNewsMonth = Math.max(1, ...data.charts.newsByMonth.map((m) => m.count));

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
        {statCards.map((card) => (
          <div key={card.label} className="rounded-xl border border-white/10 bg-[#111114] p-5">
            <p className="text-xs text-[#999999]">{card.label}</p>
            <p className={`mt-2 font-mono text-2xl font-bold tabular-nums ${card.highlight || 'text-white'}`}>
              {card.value.toLocaleString('pt-PT')}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#111114] p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-white">Visitas por Período (14 dias)</h2>
            <span className="font-mono text-xs text-[#999999] tabular-nums">
              {data.stats.totalVisits} total
            </span>
          </div>
          <div className="mt-6 flex h-44 items-end gap-1.5">
            {data.charts.daily.map((d) => {
              const pct = Math.max(6, Math.round((d.visits / maxVisits) * 100));
              return (
                <div key={d.day} className="group flex flex-1 flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[10px] font-mono text-[#999999] opacity-0 group-hover:opacity-100 tabular-nums">
                    {d.visits}
                  </span>
                  <div
                    className="w-full rounded-t bg-[#E50920]/80 group-hover:bg-[#FF263F] transition-colors"
                    style={{ height: `${pct}%` }}
                    title={`${d.day}: ${d.visits} visitas`}
                  />
                  <span className="text-[10px] font-mono text-[#999999] tabular-nums">
                    {d.day.slice(8)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-xl border border-white/10 bg-[#111114] p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-white">Downloads & Participações</h2>
            <span className="font-mono text-xs text-[#00C875] tabular-nums">
              {data.stats.totalDownloads} downloads
            </span>
          </div>
          <div className="mt-6 flex h-44 items-end gap-1.5">
            {data.charts.daily.map((d) => {
              const combined = d.downloads + d.entries;
              const pct = Math.max(6, Math.round((combined / maxDownloads) * 100));
              return (
                <div key={d.day} className="group flex flex-1 flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[10px] font-mono text-[#999999] opacity-0 group-hover:opacity-100 tabular-nums">
                    {combined}
                  </span>
                  <div
                    className="w-full rounded-t bg-[#00C875]/75 group-hover:bg-[#00C875] transition-colors"
                    style={{ height: `${pct}%` }}
                    title={`${d.day}: ${d.downloads} downloads, ${d.entries} participações`}
                  />
                  <span className="text-[10px] font-mono text-[#999999] tabular-nums">
                    {d.day.slice(8)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-3 rounded-xl border border-white/10 bg-[#111114] p-5">
          <h2 className="font-display text-base font-bold text-white">Publicações por Mês</h2>
          <div className="mt-5 space-y-3">
            {data.charts.newsByMonth.length === 0 ? (
              <p className="text-xs text-[#999999]">Sem publicações registadas ainda.</p>
            ) : (
              data.charts.newsByMonth.map((m) => (
                <div key={m.period} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-[#CCCCCC] tabular-nums">{m.period}</span>
                    <span className="font-mono text-white tabular-nums">{m.count}</span>
                  </div>
                  <div className="h-2 w-full rounded bg-[#080808]">
                    <div
                      className="h-2 rounded bg-[#E50920]"
                      style={{ width: `${Math.round((m.count / maxNewsMonth) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#111114] p-5">
          <h2 className="font-display text-base font-bold text-white">Últimas Publicações & Atualizações</h2>
          <div className="mt-4 divide-y divide-white/10 text-sm">
            {data.recent.updates.length === 0 && data.recent.news.length === 0 && (
              <p className="py-4 text-xs text-[#999999]">Sem publicações ou atualizações ainda.</p>
            )}
            {data.recent.updates.slice(0, 2).map((u) => (
              <div key={`u-${u.id}`} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-medium text-white truncate">
                    Versão {u.version} — {u.title}
                  </p>
                  <p className="text-xs text-[#999999] tabular-nums">
                    {formatDatePT(u.release_date)} · {u.download_count} downloads
                  </p>
                </div>
                <span className="text-xs font-mono text-[#00C875] shrink-0">
                  {u.is_current ? 'Atual' : 'Arquivo'}
                </span>
              </div>
            ))}
            {data.recent.news.slice(0, 3).map((n) => (
              <div key={`n-${n.id}`} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-medium text-white truncate">{n.title}</p>
                  <p className="text-xs text-[#999999]">
                    {n.category} · {formatDatePT(n.published_at)}
                  </p>
                </div>
                <span className="text-xs text-[#999999] shrink-0">
                  {n.status === 'published' ? 'Publicado' : 'Rascunho'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111114] p-5">
          <h2 className="font-display text-base font-bold text-white">Operações Administrativas Recentes</h2>
          <div className="mt-4 divide-y divide-white/10 text-sm">
            {data.recent.logs.length === 0 ? (
              <p className="py-4 text-xs text-[#999999]">Sem operações registadas ainda.</p>
            ) : (
              data.recent.logs.slice(0, 6).map((log) => (
                <div key={log.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-white truncate">{log.action}</p>
                    <p className="mt-0.5 text-xs text-[#999999] truncate">
                      {log.admin_email} · {log.details}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-[#999999] shrink-0 tabular-nums">
                    {log.created_at.slice(0, 16)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
