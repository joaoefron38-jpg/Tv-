import { useEffect, useState } from 'react';
import { Edit3, Plus, Power, ShieldAlert, Star, Trash2, Upload } from 'lucide-react';
import { AdminImagePicker } from '../../components/admin/AdminImagePicker';
import { apiRequest, formatBytes, formatDatePT } from '../../lib/api';
import { getAdminIdToken } from '../../lib/firebase';
import { deleteUpdate, listAdminUpdates, saveUpdate, setCurrentUpdate, toggleUpdateActive } from '../../lib/firestoreApi';
import type { UpdateItem } from '../../types';

interface UpdateFormState {
  id?: string;
  version: string;
  release_date: string;
  title: string;
  description: string;
  featuresText: string;
  improvementsText: string;
  fixesText: string;
  banner_url: string;
  download_url: string;
  apk_filename: string;
  apk_size_bytes: number;
  release_notes: string;
  urgency: 'recommended' | 'mandatory' | 'optional';
  is_current: boolean;
  is_active?: boolean;
  download_count?: number;
}

export function AdminUpdatesModule() {
  const [items, setItems] = useState<UpdateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<UpdateFormState | null>(null);
  const [uploadingApk, setUploadingApk] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [confirmTarget, setConfirmTarget] = useState<{ type: 'create' | 'promote'; id?: string; message: string } | null>(
    null
  );

  const load = () => {
    setLoading(true);
    listAdminUpdates()
      .then(setItems)
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleApkUpload = async (file: File) => {
    setError('');
    if (!file.name.toLowerCase().endsWith('.apk')) {
      setError('Apenas ficheiros com extensão .apk são aceites.');
      return;
    }
    if (file.size > 150 * 1024 * 1024) {
      setError('O ficheiro APK excede o limite máximo de 150 MB.');
      return;
    }
    setUploadingApk(true);
    try {
      const idToken = await getAdminIdToken();
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiRequest<{ filename: string; sizeBytes: number }>(
        '/api/admin/upload/apk',
        { method: 'POST', body: formData },
        idToken
      );
      setEditing((prev) =>
        prev ? { ...prev, apk_filename: res.filename, apk_size_bytes: res.sizeBytes } : prev
      );
    } catch (err: any) {
      setError(err.message || 'Falha ao carregar APK.');
    } finally {
      setUploadingApk(false);
    }
  };

  const submitSave = async (confirmReplace = false) => {
    if (!editing) return;
    setError('');
    try {
      await saveUpdate({
        id: editing.id,
        version: editing.version,
        release_date: editing.release_date,
        title: editing.title,
        description: editing.description,
        features: editing.featuresText.split('\n').map((s) => s.trim()).filter(Boolean),
        improvements: editing.improvementsText.split('\n').map((s) => s.trim()).filter(Boolean),
        fixes: editing.fixesText.split('\n').map((s) => s.trim()).filter(Boolean),
        banner_url: editing.banner_url,
        download_url: editing.download_url,
        apk_filename: editing.apk_filename,
        apk_size_bytes: editing.apk_size_bytes,
        release_notes: editing.release_notes,
        urgency: editing.urgency,
        is_current: editing.is_current,
        is_active: editing.is_active,
        download_count: editing.download_count,
        confirmReplace,
      });
      setEditing(null);
      setConfirmTarget(null);
      load();
    } catch (err: any) {
      if (err.requiresConfirmation) {
        setConfirmTarget({ type: 'create', message: err.message });
      } else {
        setError(err.message || 'Erro ao guardar versão.');
      }
    }
  };

  const handleSetCurrent = async (id: string, confirmReplace = false) => {
    setError('');
    try {
      await setCurrentUpdate(id, confirmReplace);
      setConfirmTarget(null);
      load();
    } catch (err: any) {
      if (err.requiresConfirmation) {
        setConfirmTarget({ type: 'promote', id, message: err.message });
      } else {
        setError(err.message || 'Erro ao definir versão atual.');
      }
    }
  };

  const handleToggleActive = async (u: UpdateItem) => {
    setError('');
    try {
      await toggleUpdateActive(u);
      load();
    } catch (err: any) {
      setError(err.message || 'Erro ao alterar estado do link.');
    }
  };

  const handleDelete = async (u: UpdateItem) => {
    setError('');
    try {
      await deleteUpdate(u.id, u.version);
      setConfirmDeleteId(null);
      if (editing?.id === u.id) setEditing(null);
      load();
    } catch (err: any) {
      setError(err.message || 'Erro ao apagar versão.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Central de Atualizações & APK</h2>
          <p className="text-xs text-[#999999]">
            Publique novas versões, carregue ficheiros .apk validados e controle versões ativas.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              version: '',
              release_date: new Date().toISOString().slice(0, 10),
              title: '',
              description: '',
              featuresText: '',
              improvementsText: '',
              fixesText: '',
              banner_url: '',
              download_url: '',
              apk_filename: '',
              apk_size_bytes: 0,
              release_notes: '',
              urgency: 'recommended',
              is_current: false,
            })
          }
          className="inline-flex items-center gap-2 rounded-lg bg-[#E50920] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#FF263F]"
        >
          <Plus className="h-4 w-4" />
          <span>Nova Versão</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-[#E50920]/40 bg-[#E50920]/10 px-4 py-3 text-xs text-white">
          {error}
        </div>
      )}

      {confirmTarget && (
        <div className="rounded-xl border border-[#FF263F]/50 bg-[#1A1012] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 text-[#FF263F] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white">Confirmação Obrigatória</p>
              <p className="text-xs text-[#CCCCCC] mt-0.5">{confirmTarget.message}</p>
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmTarget(null)}
              className="rounded-lg border border-white/15 px-3.5 py-2 text-xs text-white"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() =>
                confirmTarget.type === 'create'
                  ? void submitSave(true)
                  : confirmTarget.id && void handleSetCurrent(confirmTarget.id, true)
              }
              className="rounded-lg bg-[#E50920] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF263F]"
            >
              Confirmar Substituição
            </button>
          </div>
        </div>
      )}

      {editing && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitSave(false);
          }}
          className="rounded-xl border border-white/15 bg-[#111114] p-6 space-y-4"
        >
          <h3 className="font-display text-base font-bold text-white">
            {editing.id ? `Editar Versão v${editing.version}` : 'Criar Nova Versão'}
          </h3>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="block text-xs text-[#CCCCCC]">Versão (ex: 4.3.0)</label>
              <input
                type="text"
                required
                value={editing.version}
                onChange={(e) => setEditing({ ...editing, version: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 font-mono text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#CCCCCC]">Data de Lançamento</label>
              <input
                type="date"
                required
                value={editing.release_date}
                onChange={(e) => setEditing({ ...editing, release_date: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#CCCCCC]">Classificação</label>
              <select
                value={editing.urgency}
                onChange={(e) => setEditing({ ...editing, urgency: e.target.value as any })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
              >
                <option value="recommended">Recomendada</option>
                <option value="mandatory">Obrigatória</option>
                <option value="optional">Opcional</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#CCCCCC]">Título da Atualização</label>
            <input
              type="text"
              required
              value={editing.title}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-[#CCCCCC]">Descrição</label>
            <textarea
              rows={2}
              required
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#080808] p-3 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="block text-xs text-[#CCCCCC]">Novas funcionalidades (1 por linha)</label>
              <textarea
                rows={4}
                value={editing.featuresText}
                onChange={(e) => setEditing({ ...editing, featuresText: e.target.value })}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#080808] p-2.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#CCCCCC]">Melhorias (1 por linha)</label>
              <textarea
                rows={4}
                value={editing.improvementsText}
                onChange={(e) => setEditing({ ...editing, improvementsText: e.target.value })}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#080808] p-2.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#CCCCCC]">Correções (1 por linha)</label>
              <textarea
                rows={4}
                value={editing.fixesText}
                onChange={(e) => setEditing({ ...editing, fixesText: e.target.value })}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#080808] p-2.5 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs text-[#CCCCCC]">Carregar Ficheiro APK (.apk até 150 MB)</label>
              <div className="mt-1 flex items-center gap-3">
                <label className="relative overflow-hidden inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-white/15 bg-[#080808] px-3.5 text-xs font-medium text-white hover:border-white/35">
                  <Upload className="h-3.5 w-3.5 text-[#E50920] shrink-0" />
                  <span>{uploadingApk ? 'A validar APK...' : 'Selecionar .apk'}</span>
                  <input
                    type="file"
                    accept=".apk,application/vnd.android.package-archive"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleApkUpload(file);
                      e.target.value = '';
                    }}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </label>
                {editing.apk_filename && (
                  <span className="text-xs font-mono text-[#00C875] truncate">
                    {editing.apk_filename} ({formatBytes(editing.apk_size_bytes)})
                  </span>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#CCCCCC]">Ou Endereço de Download Seguro (HTTPS)</label>
              <input
                type="url"
                value={editing.download_url}
                onChange={(e) => setEditing({ ...editing, download_url: e.target.value })}
                placeholder="https://..."
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 items-start">
            <AdminImagePicker
              label="Imagem / Banner da Atualização (opcional)"
              value={editing.banner_url}
              onChange={(url) => setEditing((prev) => (prev ? { ...prev, banner_url: url } : prev))}
            />

            <div>
              <label className="block text-xs text-[#CCCCCC]">Notas de Lançamento</label>
              <input
                type="text"
                value={editing.release_notes}
                onChange={(e) => setEditing({ ...editing, release_notes: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
              />
            </div>
          </div>

          {!editing.id && (
            <label className="flex items-center gap-2 text-xs text-white cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={editing.is_current}
                onChange={(e) => setEditing({ ...editing, is_current: e.target.checked })}
                className="h-4 w-4 accent-[#E50920]"
              />
              <span>Definir como versão atual (exige confirmação se já existir outra)</span>
            </label>
          )}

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
              Guardar Versão
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111114]">
        {loading ? (
          <div className="p-8 text-sm text-[#999999]">A carregar versões...</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-sm text-[#999999]">Nenhuma versão registada.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase text-[#999999]">
                  <th className="py-3 px-4">Versão</th>
                  <th className="py-3 px-4">Título</th>
                  <th className="py-3 px-4">Lançamento</th>
                  <th className="py-3 px-4">Downloads</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {items.map((u) => (
                  <tr key={u.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-4 font-mono font-semibold text-white tabular-nums">
                      v{u.version}
                      {u.is_current && (
                        <span className="ml-2 text-[11px] font-sans font-semibold text-[#00C875]">(Atual)</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-white">
                      <div className="flex items-center gap-3">
                        {u.banner_url && (
                          <img
                            src={u.banner_url}
                            alt={u.title}
                            referrerPolicy="no-referrer"
                            className="h-9 w-14 shrink-0 rounded border border-white/10 bg-[#080808] object-cover"
                          />
                        )}
                        <span>{u.title}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#999999] tabular-nums">
                      {formatDatePT(u.release_date)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-white tabular-nums">{u.download_count}</td>
                    <td className="py-3.5 px-4 text-xs">
                      <span className={u.is_active ? 'text-[#00C875]' : 'text-[#999999]'}>
                        {u.is_active ? 'Link Ativo' : 'Desativado'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                      {!u.is_current && (
                        <button
                          type="button"
                          onClick={() => void handleSetCurrent(u.id, false)}
                          className="inline-flex items-center gap-1 rounded border border-[#00C875]/40 px-2.5 py-1 text-xs text-[#00C875] hover:bg-[#00C875]/10"
                        >
                          <Star className="h-3 w-3" /> Definir Atual
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({
                            id: u.id,
                            version: u.version,
                            release_date: u.release_date,
                            title: u.title,
                            description: u.description,
                            featuresText: u.features.join('\n'),
                            improvementsText: u.improvements.join('\n'),
                            fixesText: u.fixes.join('\n'),
                            banner_url: u.banner_url || '',
                            download_url: u.download_url || '',
                            apk_filename: u.apk_filename || '',
                            apk_size_bytes: u.apk_size_bytes || 0,
                            release_notes: u.release_notes || '',
                            urgency: u.urgency,
                            is_current: u.is_current,
                            is_active: u.is_active,
                            download_count: u.download_count,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded border border-white/15 px-2.5 py-1 text-xs text-white hover:border-white/35"
                      >
                        <Edit3 className="h-3 w-3" /> Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleActive(u)}
                        className="inline-flex items-center gap-1 rounded border border-white/15 px-2.5 py-1 text-xs text-[#999999] hover:text-white"
                      >
                        <Power className="h-3 w-3" /> {u.is_active ? 'Desativar' : 'Ativar'}
                      </button>
                      {confirmDeleteId === u.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleDelete(u)}
                            className="inline-flex items-center rounded bg-[#E50920] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#FF263F]"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="inline-flex items-center rounded border border-white/15 px-2 py-1 text-xs text-[#999999] hover:text-white"
                          >
                            Cancelar
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(u.id)}
                          className="inline-flex items-center gap-1 rounded border border-[#E50920]/40 px-2.5 py-1 text-xs text-[#FF263F] hover:bg-[#E50920]/15"
                        >
                          <Trash2 className="h-3 w-3" /> Apagar
                        </button>
                      )}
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
