import { useEffect, useState } from 'react';
import { Archive, Edit3, Pin, Plus, Trash2 } from 'lucide-react';
import { formatDatePT } from '../../lib/api';
import { deleteAnnouncement, listAdminAnnouncements, saveAnnouncement } from '../../lib/firestoreApi';
import type { AnnouncementItem } from '../../types';

const TYPES = [
  { value: 'official', label: 'Comunicado Oficial' },
  { value: 'maintenance', label: 'Manutenção' },
  { value: 'new_version', label: 'Nova Versão' },
  { value: 'new_features', label: 'Novos Recursos' },
  { value: 'outage', label: 'Interrupção' },
  { value: 'promotion', label: 'Promoção / Campanha' },
];

export function AdminAnnouncementsModule() {
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<AnnouncementItem> | null>(null);

  const load = () => {
    setLoading(true);
    listAdminAnnouncements()
      .then(setItems)
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await saveAnnouncement(editing);
    setEditing(null);
    load();
  };

  const handleDelete = async (id: string) => {
    await deleteAnnouncement(id);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Gestão de Comunicados</h2>
          <p className="text-xs text-[#999999]">
            Publique avisos de manutenção, novas versões ou campanhas e fixe no topo do site público.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              title: '',
              message: '',
              type: 'official',
              priority: 'normal',
              valid_from: new Date().toISOString().slice(0, 10),
              valid_until: '',
              status: 'published',
              is_pinned: false,
            })
          }
          className="inline-flex items-center gap-2 rounded-lg bg-[#E50920] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#FF263F]"
        >
          <Plus className="h-4 w-4" />
          <span>Novo Comunicado</span>
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="rounded-xl border border-white/15 bg-[#111114] p-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="md:col-span-2">
              <label className="block text-xs text-[#CCCCCC]">Título</label>
              <input
                type="text"
                required
                value={editing.title || ''}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#CCCCCC]">Tipo</label>
              <select
                value={editing.type || 'official'}
                onChange={(e) => setEditing({ ...editing, type: e.target.value as any })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
              >
                {TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#CCCCCC]">Mensagem</label>
            <textarea
              rows={2}
              required
              value={editing.message || ''}
              onChange={(e) => setEditing({ ...editing, message: e.target.value })}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#080808] p-3 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-4 items-center">
            <div>
              <label className="block text-xs text-[#CCCCCC]">Prioridade</label>
              <select
                value={editing.priority || 'normal'}
                onChange={(e) => setEditing({ ...editing, priority: e.target.value as any })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
              >
                <option value="low">Baixa</option>
                <option value="normal">Normal</option>
                <option value="high">Alta</option>
                <option value="critical">Crítica</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#CCCCCC]">Validade até</label>
              <input
                type="date"
                value={editing.valid_until || ''}
                onChange={(e) => setEditing({ ...editing, valid_until: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#CCCCCC]">Estado</label>
              <select
                value={editing.status || 'published'}
                onChange={(e) => setEditing({ ...editing, status: e.target.value as any })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
              >
                <option value="published">Publicado</option>
                <option value="scheduled">Agendado</option>
                <option value="archived">Arquivado</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs text-white cursor-pointer pt-5">
              <input
                type="checkbox"
                checked={Boolean(editing.is_pinned)}
                onChange={(e) => setEditing({ ...editing, is_pinned: e.target.checked })}
                className="h-4 w-4 accent-[#E50920]"
              />
              <span>Fixar no topo do site</span>
            </label>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-white/15 px-4 py-2 text-xs text-[#999999]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#E50920] px-5 py-2 text-xs font-semibold text-white"
            >
              Guardar Comunicado
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {loading ? (
          <div className="rounded-xl border border-white/10 bg-[#111114] p-8 text-sm text-[#999999]">
            A carregar comunicados...
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#111114] p-8 text-sm text-[#999999]">
            Nenhum comunicado publicado.
          </div>
        ) : (
          items.map((a) => (
            <div
              key={a.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-[#111114] p-5 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#999999]">
                  {a.is_pinned && (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#FF263F]">
                      <Pin className="h-3 w-3" /> Fixado
                    </span>
                  )}
                  <span>{TYPES.find((t) => t.value === a.type)?.label || a.type}</span>
                  <span>·</span>
                  <span>Prioridade: {a.priority}</span>
                  <span>·</span>
                  <span>{a.status}</span>
                  {a.valid_until && (
                    <>
                      <span>·</span>
                      <span>Até {formatDatePT(a.valid_until)}</span>
                    </>
                  )}
                </div>
                <h3 className="mt-1 font-display text-base font-bold text-white">{a.title}</h3>
                <p className="mt-0.5 text-xs text-[#999999]">{a.message}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditing(a)}
                  className="inline-flex items-center gap-1 rounded border border-white/15 px-2.5 py-1.5 text-xs text-white"
                >
                  <Edit3 className="h-3 w-3" /> Editar
                </button>
                {a.status !== 'archived' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await saveAnnouncement({ ...a, status: 'archived', is_pinned: false });
                      load();
                    }}
                    className="inline-flex items-center gap-1 rounded border border-white/15 px-2.5 py-1.5 text-xs text-[#999999]"
                  >
                    <Archive className="h-3 w-3" /> Arquivar
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleDelete(a.id)}
                  className="inline-flex items-center gap-1 rounded border border-[#E50920]/40 px-2.5 py-1.5 text-xs text-[#FF263F]"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
