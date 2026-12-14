import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { formatDatePT } from '../lib/api';
import { listPublicNews } from '../lib/firestoreApi';
import type { NewsItem } from '../types';

const CATEGORIES = ['Todas', 'Novidades', 'Comunicados', 'Melhorias', 'Manutenção', 'Anúncios especiais'];

export function NewsPage() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [category, setCategory] = useState('Todas');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);

    listPublicNews(category, search)
      .then((res) => {
        if (active) setItems(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [category, search]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Novidades e Comunicados
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#999999]">
          Acompanhe lançamentos de funcionalidades, melhorias técnicas, notas de manutenção e anúncios oficiais do efRon TV+.
        </p>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="mt-8 flex flex-col gap-4 border-b border-white/10 pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-[#111114] p-1 border border-white/10">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-[#E50920] text-white'
                  : 'text-[#999999] hover:text-white hover:bg-white/5'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#999999]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar publicações..."
            aria-label="Pesquisar publicações"
            className="h-10 w-full rounded-lg border border-white/10 bg-[#111114] pl-9 pr-3 text-sm text-white placeholder-[#999999] focus:border-[#E50920] focus:outline-none"
          />
        </div>
      </div>

      {/* Articles Grid */}
      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-80 animate-pulse rounded-xl border border-white/10 bg-[#111114]" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-xl border border-white/10 bg-[#111114] p-12 text-center">
          <p className="text-base font-medium text-white">Nenhuma publicação encontrada</p>
          <p className="mt-1 text-sm text-[#999999]">Experimente selecionar outra categoria ou limpar o filtro de pesquisa.</p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Link
              key={item.id}
              to={`/novidades/${item.slug}`}
              className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#111114] transition-colors duration-150 hover:border-white/25"
            >
              {item.image_url && (
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#080808]">
                  <SafeImage
                    src={item.image_url}
                    alt={item.title}
                    fallbackTitle={item.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
              )}
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#999999]">
                    <span className="font-medium text-[#FF263F]">{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatDatePT(item.published_at)}</span>
                    {item.is_pinned && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-white">Destaque</span>
                      </>
                    )}
                  </div>
                  <h2 className="mt-2 font-display text-lg font-bold text-white group-hover:text-[#FF263F] transition-colors line-clamp-2">
                    {item.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#999999] line-clamp-3">
                    {item.summary}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                  Ler publicação
                  <ArrowRight className="h-3.5 w-3.5 text-[#E50920]" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
