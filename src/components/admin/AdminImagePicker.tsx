import { useEffect, useRef, useState } from 'react';
import { Check, FolderOpen, Image as ImageIcon, Link2, Trash2, Upload, X } from 'lucide-react';
import { apiRequest, formatBytes } from '../../lib/api';
import { getAdminIdToken } from '../../lib/firebase';

interface GalleryItem {
  filename: string;
  url: string;
  sizeBytes: number;
  createdAt: string;
}

interface AdminImagePickerProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  hint?: string;
}

const MAX_DIMENSION = 1920;

async function normalizeImageFile(file: File): Promise<File> {
  const lowerName = file.name.toLowerCase();
  if (
    file.type === 'image/gif' ||
    lowerName.endsWith('.gif') ||
    file.type === 'image/x-icon' ||
    file.type === 'image/vnd.microsoft.icon' ||
    lowerName.endsWith('.ico')
  ) {
    return file;
  }

  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('decode failed'));
        el.src = objectUrl;
      });

      const srcWidth = img.naturalWidth || img.width;
      const srcHeight = img.naturalHeight || img.height;
      if (!srcWidth || !srcHeight) return file;

      const scale = Math.min(1, MAX_DIMENSION / Math.max(srcWidth, srcHeight));
      const targetWidth = Math.max(1, Math.round(srcWidth * scale));
      const targetHeight = Math.max(1, Math.round(srcHeight * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;

      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      const keepAlpha = file.type === 'image/png' || file.type === 'image/webp' || lowerName.endsWith('.png') || lowerName.endsWith('.webp');
      const targetMime = keepAlpha ? 'image/png' : 'image/jpeg';
      const targetExt = keepAlpha ? '.png' : '.jpg';

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, targetMime, keepAlpha ? undefined : 0.88)
      );
      if (!blob) return file;

      const base = (file.name.replace(/\.[^.]+$/, '') || 'imagem').slice(0, 60);
      return new File([blob], `${base}${targetExt}`, { type: targetMime });
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return file;
  }
}

export function AdminImagePicker({ label, value, onChange, hint }: AdminImagePickerProps) {
  const [uploading, setUploading] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [loadingGallery, setLoadingGallery] = useState(false);
  const [localPreviewUrl, setLocalPreviewUrl] = useState('');
  const [previewErrored, setPreviewErrored] = useState(false);
  const [error, setError] = useState('');

  const inlineInputRef = useRef<HTMLInputElement>(null);
  const modalInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setPreviewErrored(false);
  }, [value, localPreviewUrl]);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  const loadGallery = async () => {
    setLoadingGallery(true);
    try {
      const idToken = await getAdminIdToken();
      const res = await apiRequest<{ images: GalleryItem[] }>('/api/admin/gallery', {}, idToken);
      setGalleryItems(res.images);
    } catch (err: any) {
      setError(err?.message || 'Não foi possível carregar a galeria do servidor.');
    } finally {
      setLoadingGallery(false);
    }
  };

  useEffect(() => {
    if (galleryOpen) {
      void loadGallery();
    }
  }, [galleryOpen]);

  const handleFileSelected = async (file: File) => {
    setUploading(true);
    setError('');

    const immediateBlobUrl = URL.createObjectURL(file);
    setLocalPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return immediateBlobUrl;
    });

    try {
      const preparedFile = await normalizeImageFile(file);
      const idToken = await getAdminIdToken();
      if (!idToken) {
        throw new Error('Sessão expirada. Entre novamente no painel.');
      }
      const formData = new FormData();
      formData.append('file', preparedFile);
      const res = await apiRequest<{ url: string }>(
        '/api/admin/upload/image',
        { method: 'POST', body: formData },
        idToken
      );
      onChange(res.url);
      if (galleryOpen) {
        await loadGallery();
      }
    } catch (err: any) {
      setError(err?.message || 'Falha ao carregar imagem.');
      setLocalPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return '';
      });
    } finally {
      setUploading(false);
      if (inlineInputRef.current) inlineInputRef.current.value = '';
      if (modalInputRef.current) modalInputRef.current.value = '';
    }
  };

  const handleDeleteGalleryItem = async (filename: string, url: string) => {
    try {
      const idToken = await getAdminIdToken();
      await apiRequest(`/api/admin/gallery/${encodeURIComponent(filename)}`, { method: 'DELETE' }, idToken);
      if (value === url) {
        onChange('');
        setLocalPreviewUrl('');
      }
      await loadGallery();
    } catch (err: any) {
      setError(err?.message || 'Não foi possível remover a imagem.');
    }
  };

  const clearSelection = () => {
    onChange('');
    setLocalPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return '';
    });
    setPreviewErrored(false);
  };

  const displaySrc = value || localPreviewUrl;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs text-[#CCCCCC]">{label}</label>
        <button
          type="button"
          onClick={() => setShowUrlInput((prev) => !prev)}
          className="inline-flex items-center gap-1 text-[11px] text-[#999999] hover:text-white transition-colors"
        >
          <Link2 className="h-3 w-3" />
          <span>{showUrlInput ? 'Ocultar link' : 'Inserir link externo'}</span>
        </button>
      </div>

      <input
        ref={inlineInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFileSelected(file);
        }}
      />

      <input
        ref={modalInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFileSelected(file);
        }}
      />

      <div className="rounded-xl border border-white/15 bg-[#080808] p-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          {displaySrc && !previewErrored ? (
            <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#111114]">
              <img
                src={displaySrc}
                alt={label}
                referrerPolicy="no-referrer"
                onError={() => {
                  if (localPreviewUrl && displaySrc !== localPreviewUrl) {
                    setPreviewErrored(false);
                  } else {
                    setPreviewErrored(true);
                  }
                }}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={clearSelection}
                aria-label="Remover imagem selecionada"
                className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/75 text-white hover:bg-[#E50920]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex h-20 w-32 shrink-0 flex-col items-center justify-center rounded-lg border border-dashed border-white/15 bg-[#111114] px-2 text-center text-[#999999]">
              <ImageIcon className="h-5 w-5" />
              <span className="mt-1 text-[10px]">
                {previewErrored ? 'Imagem indisponível' : 'Sem imagem'}
              </span>
            </div>
          )}

          <div className="flex flex-1 flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => inlineInputRef.current?.click()}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#E50920] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#FF263F] transition-colors disabled:opacity-60"
            >
              <Upload className="h-3.5 w-3.5 shrink-0" />
              <span>{uploading ? 'A carregar...' : 'Selecionar da Galeria'}</span>
            </button>

            <button
              type="button"
              onClick={() => setGalleryOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/15 bg-[#111114] px-3.5 py-2 text-xs font-medium text-white hover:border-white/35 transition-colors"
            >
              <FolderOpen className="h-3.5 w-3.5 text-[#E50920]" />
              <span>Imagens Guardadas</span>
            </button>

            {(value || localPreviewUrl) && (
              <button
                type="button"
                onClick={clearSelection}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs text-[#999999] hover:text-[#FF263F] transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remover</span>
              </button>
            )}
          </div>
        </div>

        {previewErrored && value && (
          <p className="mt-2 text-[11px] text-[#FF263F]">
            Não foi possível carregar esta imagem ({value}). Selecione uma nova imagem da galeria.
          </p>
        )}

        {hint && <p className="mt-2 text-[11px] text-[#999999]">{hint}</p>}

        {showUrlInput && (
          <input
            type="text"
            value={value}
            onChange={(e) => {
              setLocalPreviewUrl('');
              onChange(e.target.value.trim());
            }}
            placeholder="https://... (opcional)"
            className="mt-3 h-9 w-full rounded-lg border border-white/15 bg-[#111114] px-3 text-xs text-white focus:border-[#E50920] focus:outline-none"
          />
        )}
      </div>

      {error && (
        <p className="rounded-lg border border-[#E50920]/40 bg-[#E50920]/10 px-3 py-2 text-xs text-white">
          {error}
        </p>
      )}

      {galleryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-xl border border-white/15 bg-[#111114] p-6 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-white">Galeria de Imagens do Painel</h3>
                <p className="text-xs text-[#999999]">Escolha uma imagem guardada ou carregue uma nova da sua galeria.</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => modalInputRef.current?.click()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#E50920] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#FF263F] disabled:opacity-60"
                >
                  <Upload className="h-3.5 w-3.5 shrink-0" />
                  <span>{uploading ? 'A enviar...' : 'Nova Foto'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGalleryOpen(false)}
                  aria-label="Fechar galeria"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#080808] text-[#999999] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {error && (
              <p className="mt-3 rounded-lg border border-[#E50920]/40 bg-[#E50920]/10 px-3 py-2 text-xs text-white">
                {error}
              </p>
            )}

            <div className="mt-5 max-h-[60vh] overflow-y-auto">
              {loadingGallery ? (
                <p className="py-10 text-center text-sm text-[#999999]">A carregar galeria...</p>
              ) : galleryItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/15 bg-[#080808] py-12 px-4 text-center">
                  <ImageIcon className="mx-auto h-8 w-8 text-[#999999]" />
                  <p className="mt-3 text-sm font-medium text-white">A galeria do painel ainda está vazia</p>
                  <p className="mt-1 text-xs text-[#999999]">
                    Clique em &ldquo;Nova Foto&rdquo; acima para escolher uma imagem do seu telemóvel ou computador.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {galleryItems.map((img) => {
                    const selected = value === img.url;
                    return (
                      <div
                        key={img.filename}
                        className={`group relative overflow-hidden rounded-xl border bg-[#080808] transition-colors ${
                          selected ? 'border-[#00C875]' : 'border-white/10 hover:border-white/30'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setLocalPreviewUrl('');
                            onChange(img.url);
                            setGalleryOpen(false);
                          }}
                          className="block w-full text-left"
                        >
                          <div className="aspect-video w-full overflow-hidden bg-[#111114]">
                            <img
                              src={img.url}
                              alt={img.filename}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="p-2.5">
                            <p className="truncate text-[11px] font-medium text-white">{img.filename}</p>
                            <p className="text-[10px] text-[#999999]">{formatBytes(img.sizeBytes)}</p>
                          </div>
                        </button>

                        {selected && (
                          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-[#00C875] px-2 py-0.5 text-[10px] font-bold text-[#080808]">
                            <Check className="h-3 w-3" /> Selecionada
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => void handleDeleteGalleryItem(img.filename, img.url)}
                          aria-label={`Eliminar ${img.filename}`}
                          className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/75 text-white opacity-90 hover:bg-[#E50920]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
