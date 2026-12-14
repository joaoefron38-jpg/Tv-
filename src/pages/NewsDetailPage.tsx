import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { formatDatePT } from '../lib/api';
import { getPublicNewsBySlug } from '../lib/firestoreApi';
import type { NewsItem } from '../types';

export function NewsDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<NewsItem | null>(null);
  const [related, setRelated] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError('');

    getPublicNewsBySlug(slug)
      .then((res) => {
        if (active) {
          setArticle(res.item);
          setRelated(res.related);
          document.title = `${res.item.title} | efRon TV+`;
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Publicação não encontrada.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <div className="h-8 w-48 animate-pulse rounded bg-[#111114]" />
        <div className="mt-6 h-80 animate-pulse rounded-xl bg-[#111114]" />
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-white">Publicação não encontrada</h1>
        <p className="mt-2 text-sm text-[#999999]">{error || 'O artigo solicitado pode ter sido removido.'}</p>
        <Link
          to="/novidades"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#E50920] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#FF263F]"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar às novidades
        </Link>
      </div>
    );
  }

  const paragraphs = article.content.split(/\n+/).filter(Boolean);

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        to="/novidades"
        className="inline-flex items-center gap-2 text-sm font-medium text-[#999999] hover:text-white transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Voltar às novidades</span>
      </Link>

      <header className="mt-6">
        <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#999999]">
          <span className="font-semibold text-[#FF263F]">{article.category}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatDatePT(article.published_at)}</span>
        </div>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl text-balance">
          {article.title}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-[#CCCCCC]">{article.summary}</p>
      </header>

      {article.image_url && (
        <div className="mt-8 aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-[#111114]">
          <SafeImage src={article.image_url} alt={article.title} className="h-full w-full object-cover" />
        </div>
      )}

      <div className="mt-8 space-y-5 text-base leading-relaxed text-white/90 max-w-3xl">
        {paragraphs.map((p, idx) => (
          <p key={idx}>{p}</p>
        ))}
      </div>

      {related.length > 0 && (
        <section className="mt-16 border-t border-white/10 pt-10">
          <h2 className="font-display text-xl font-bold text-white">Outras publicações</h2>
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-3">
            {related.map((item) => (
              <Link
                key={item.id}
                to={`/novidades/${item.slug}`}
                className="group rounded-xl border border-white/10 bg-[#111114] p-4 transition-colors hover:border-white/25"
              >
                <div className="flex items-center gap-2 text-xs text-[#999999]">
                  <span className="text-[#FF263F]">{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatDatePT(item.published_at)}</span>
                </div>
                <h3 className="mt-2 font-display text-sm font-bold text-white group-hover:text-[#FF263F] line-clamp-2">
                  {item.title}
                </h3>
                <span className="mt-3 inline-flex items-center gap-1 text-xs text-[#999999] group-hover:text-white">
                  Ler <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
