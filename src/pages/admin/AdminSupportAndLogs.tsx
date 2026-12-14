import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { deleteSupportMessage, listActivityLogs, listSupportMessages, updateSupportTicket } from '../../lib/firestoreApi';
import type { ActivityLogItem, SupportMessageItem } from '../../types';

export function AdminSupportModule() {
  const [messages, setMessages] = useState<SupportMessageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    listSupportMessages()
      .then((res) => {
        setMessages(res);
        const drafts: Record<string, string> = {};
        for (const m of res) drafts[m.id] = m.admin_reply || '';
        setReplyDrafts(drafts);
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleUpdate = async (m: SupportMessageItem, status: SupportMessageItem['status']) => {
    await updateSupportTicket(m, status, replyDrafts[m.id] || '');
    load();
  };

  const handleDelete = async (m: SupportMessageItem) => {
    await deleteSupportMessage(m.id, m.subject);
    setConfirmDeleteId(null);
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-white">Mensagens de Suporte</h2>
        <p className="text-xs text-[#999999]">Pedidos submetidos pelos utilizadores através da página Ajuda.</p>
      </div>

      {loading ? (
        <div className="rounded-xl border border-white/10 bg-[#111114] p-8 text-sm text-[#999999]">
          A carregar mensagens...
        </div>
      ) : messages.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#111114] p-8 text-sm text-[#999999]">
          Nenhuma mensagem de suporte recebida até ao momento.
        </div>
      ) : (
        <div className="space-y-4">
          {messages.map((m) => (
            <div key={m.id} className="rounded-xl border border-white/10 bg-[#111114] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-[#FF263F]">{m.category}</span>
                  <span className="mx-2 text-[#999999]">·</span>
                  <span className="text-sm font-bold text-white">{m.subject}</span>
                </div>
                <span className="font-mono text-xs text-[#999999] tabular-nums">{m.created_at.slice(0, 16)}</span>
              </div>
              <p className="text-xs text-[#CCCCCC]">
                De: <strong className="text-white">{m.name}</strong> ({m.contact})
              </p>
              <p className="rounded-lg bg-[#080808] p-3 text-sm text-white/90 border border-white/10">{m.message}</p>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  type="text"
                  value={replyDrafts[m.id] || ''}
                  onChange={(e) => setReplyDrafts((p) => ({ ...p, [m.id]: e.target.value }))}
                  placeholder="Nota interna ou resposta enviada..."
                  className="h-9 flex-1 rounded-lg border border-white/15 bg-[#080808] px-3 text-xs text-white"
                />
                <div className="flex items-center gap-2">
                  <select
                    value={m.status}
                    onChange={(e) => void handleUpdate(m, e.target.value as SupportMessageItem['status'])}
                    className="h-9 rounded-lg border border-white/15 bg-[#080808] px-2.5 text-xs text-white"
                  >
                    <option value="open">Aberto</option>
                    <option value="in_progress">Em análise</option>
                    <option value="resolved">Resolvido</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => void handleUpdate(m, m.status)}
                    className="h-9 rounded-lg bg-[#E50920] px-3.5 text-xs font-semibold text-white hover:bg-[#FF263F]"
                  >
                    Guardar Nota
                  </button>
                  {confirmDeleteId === m.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleDelete(m)}
                        className="h-9 rounded-lg bg-[#E50920] px-3 text-xs font-semibold text-white hover:bg-[#FF263F]"
                      >
                        Confirmar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="h-9 rounded-lg border border-white/15 px-2.5 text-xs text-[#999999] hover:text-white"
                      >
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(m.id)}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E50920]/40 px-3 text-xs text-[#FF263F] hover:bg-[#E50920]/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Apagar
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminLogsModule() {
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listActivityLogs()
      .then(setLogs)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-white">Registo de Atividades Administrativas</h2>
        <p className="text-xs text-[#999999]">
          Auditoria completa de autenticações, publicações, atualizações, sorteios e atribuição de tokens.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111114]">
        {loading ? (
          <div className="p-8 text-sm text-[#999999]">A carregar auditoria...</div>
        ) : logs.length === 0 ? (
          <div className="p-8 text-sm text-[#999999]">Sem registos de auditoria.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 uppercase text-[#999999]">
                  <th className="py-3 px-4">Data / Hora</th>
                  <th className="py-3 px-4">Admin</th>
                  <th className="py-3 px-4">Ação</th>
                  <th className="py-3 px-4">Detalhes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-4 font-mono text-[#999999] tabular-nums whitespace-nowrap">
                      {log.created_at.slice(0, 19)}
                    </td>
                    <td className="py-3 px-4 font-semibold text-white">{log.admin_email}</td>
                    <td className="py-3 px-4 font-mono text-[#FF263F]">{log.action}</td>
                    <td className="py-3 px-4 text-[#CCCCCC]">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
