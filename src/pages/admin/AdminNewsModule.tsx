import { useEffect, useState } from 'react';
import { Edit3, Pin, Plus, Trash2 } from 'lucide-react';
import { AdminImagePicker } from '../../components/admin/AdminImagePicker';
import { formatDatePT } from '../../lib/api';
import { deleteNews, listAdminNews, saveNews } from '../../lib/firestoreApi';
import type { NewsItem } from '../../types';

const CATEGORIES = ['Novidades', 'Comunicados', 'Melhorias', 'Manutenção', 'Anúncios especiais'];

export function AdminNewsModule() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<NewsItem> | null>(null);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    listAdminNews()
      .then(setItems)
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setError('');
    try {
      await saveNews(editing);
      setEditing(null);
      load();
    } catch (err: any) {
      setError(err.message || 'Erro ao guardar publicação.');
    }
  };

  const handleDelete = async (item: NewsItem) => {
    await deleteNews(item.id, item.title);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Gestão de Novidades</h2>
          <p className="text-xs text-[#999999]">Crie, edite, fixe em destaque ou guarde publicações como rascunho.</p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              title: '',
              summary: '',
              content: '',
              image_url: '',
              category: 'Novidades',
              published_at: new Date().toISOString().slice(0, 10),
              status: 'published',
              is_pinned: false,
            })
          }
          className="inline-flex items-center gap-2 rounded-lg bg-[#E50920] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#FF263F]"
        >
          <Plus className="h-4 w-4" />
          <span>Nova Publicação</span>
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="rounded-xl border border-white/15 bg-[#111114] p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-white">
            {editing.id ? 'Editar Publicação' : 'Criar Publicação'}
          </h3>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs text-[#CCCCCC]">Título</label>
              <input
                type="text"
                required
                value={editing.title || ''}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white focus:border-[#E50920] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#CCCCCC]">Categoria</label>
                <select
                  value={editing.category || 'Novidades'}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#CCCCCC]">Data</label>
                <input
                  type="date"
                  value={editing.published_at || ''}
                  onChange={(e) => setEditing({ ...editing, published_at: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#CCCCCC]">Resumo curto</label>
            <input
              type="text"
              required
              value={editing.summary || ''}
              onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
              className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white focus:border-[#E50920] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs text-[#CCCCCC]">Conteúdo completo</label>
            <textarea
              rows={5}
              required
              value={editing.content || ''}
              onChange={(e) => setEditing({ ...editing, content: e.target.value })}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#080808] p-3 text-sm text-white focus:border-[#E50920] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 items-start">
            <AdminImagePicker
              label="Imagem da Publicação"
              value={editing.image_url || ''}
              onChange={(url) => setEditing((prev) => (prev ? { ...prev, image_url: url } : prev))}
            />

            <div className="flex flex-wrap items-center gap-5">
              <select
                value={editing.status || 'published'}
                onChange={(e) => setEditing({ ...editing, status: e.target.value as 'published' | 'draft' })}
                className="h-10 rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
              >
                <option value="published">Publicar</option>
                <option value="draft">Guardar como Rascunho</option>
              </select>

              <label className="inline-flex items-center gap-2 text-xs text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editing.is_pinned)}
                  onChange={(e) => setEditing({ ...editing, is_pinned: e.target.checked })}
                  className="h-4 w-4 accent-[#E50920]"
                />
                <span>Fixar em destaque</span>
              </label>
            </div>
          </div>

          {error && <p className="text-xs text-[#FF263F]">{error}</p>}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-[#999999] hover:text-white"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#E50920] px-5 py-2 text-xs font-semibold text-white hover:bg-[#FF263F]"
            >
              Guardar Publicação
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111114]">
        {loading ? (
          <div className="p-8 text-sm text-[#999999]">A carregar publicações...</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-sm text-[#999999]">Nenhuma publicação registada.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase text-[#999999]">
                  <th className="py-3 px-4">Título</th>
                  <th className="py-3 px-4">Categoria</th>
                  <th className="py-3 px-4">Data</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-4 font-medium text-white">
                      <span className="inline-flex items-center gap-2.5">
                        {item.image_url && (
                          <img
                            src={item.image_url}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="h-8 w-12 shrink-0 rounded border border-white/10 bg-[#080808] object-cover"
                          />
                        )}
                        {item.is_pinned && <Pin className="h-3.5 w-3.5 shrink-0 text-[#E50920]" />}
                        <span>{item.title}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#CCCCCC]">{item.category}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#999999] tabular-nums">
                      {formatDatePT(item.published_at)}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <span className={item.status === 'published' ? 'text-[#00C875]' : 'text-[#999999]'}>
                        {item.status === 'published' ? 'Publicado' : 'Rascunho'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setEditing(item)}
                        className="mr-2 inline-flex items-center gap-1 rounded border border-white/15 px-2.5 py-1 text-xs text-white hover:border-white/35"
                      >
                        <Edit3 className="h-3 w-3" /> Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item)}
                        className="inline-flex items-center gap-1 rounded border border-[#E50920]/40 px-2.5 py-1 text-xs text-[#FF263F] hover:bg-[#E50920]/15"
                      >
                        <Trash2 className="h-3 w-3" /> Eliminar
                      </button>
                    </td>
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
