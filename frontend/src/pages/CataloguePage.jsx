import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import api from '../services/api';
import ProductCard, { CardSkeleton } from '../components/ProductCard';
import { Crumbs, Empty } from '../components/ui';
import { FAMILLES, FAMILLE_TEXT, minPrice } from '../config';

const SORTS = [
  { v: '', l: 'Nouveautés' },
  { v: 'price_asc', l: 'Prix croissant' },
  { v: 'price_desc', l: 'Prix décroissant' },
  { v: 'name', l: 'Nom, de A à Z' },
];

export default function CataloguePage() {
  const [params, setParams] = useSearchParams();
  const famille = params.get('famille') || '';
  const search = params.get('search') || '';
  const sort = params.get('sort') || '';
  const page = Number(params.get('page') || 1);

  const [query, setQuery] = useState(search);
  const [data, setData] = useState({ products: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);

  const update = (changes) => {
    const p = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    if (!('page' in changes)) p.delete('page');
    setParams(p);
  };

  useEffect(() => { setQuery(search); }, [search]);

  useEffect(() => {
    const t = setTimeout(() => { if (query !== search) update({ search: query.trim() }); }, 400);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    setLoading(true);
    api.get('/api/products', { params: { famille: famille || undefined, search: search || undefined, page, limit: 12 } })
      .then((r) => setData({ products: r.data.products || [], total: r.data.total || 0, pages: r.data.pages || 1 }))
      .catch(() => setData({ products: [], total: 0, pages: 1 }))
      .finally(() => setLoading(false));
  }, [famille, search, page]);

  const products = useMemo(() => {
    const list = [...data.products];
    if (sort === 'price_asc') list.sort((a, b) => minPrice(a) - minPrice(b));
    if (sort === 'price_desc') list.sort((a, b) => minPrice(b) - minPrice(a));
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    return list;
  }, [data.products, sort]);

  return (
    <>
    <div className="page-band">
      <div className="container">
      <div className="page-head">
        <Crumbs items={[{ to: '/', label: 'Accueil' }, ...(famille ? [{ to: '/catalogue', label: 'Boutique' }, { label: famille }] : [{ label: 'Boutique' }])]} />
        <h1 className="display h1">{famille ? <>Famille <em>{famille.toLowerCase()}</em></> : <>La <em>collection</em></>}</h1>
        <p className="lead" style={{ marginTop: 18 }}>
          {famille ? FAMILLE_TEXT[famille] : 'Eaux de parfum pour elle et pour lui, sélectionnées pour leur tenue et leur sillage.'}
        </p>
      </div>
      </div>
    </div>
    <div className="container">
      <div className="toolbar">
        <div className="filters">
          <button className={`filter${!famille ? ' active' : ''}`} onClick={() => update({ famille: '' })}>Tout</button>
          {FAMILLES.map((f) => (
            <button key={f} className={`filter${famille === f ? ' active' : ''}`} onClick={() => update({ famille: f })}>{f}</button>
          ))}
        </div>
        <div className="toolbar-right">
          <label className="search">
            <Search />
            <input className="input" placeholder="Rechercher un parfum" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <select className="select" value={sort} onChange={(e) => update({ sort: e.target.value })} aria-label="Trier">
            {SORTS.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}
          </select>
        </div>
      </div>

      {!loading && <p className="result-count">{data.total} {data.total > 1 ? 'fragrances' : 'fragrance'}</p>}

      {loading ? (
        <div className="grid-products">{Array.from({ length: 8 }).map((_, i) => <CardSkeleton key={i} />)}</div>
      ) : products.length === 0 ? (
        <Empty title="Aucune fragrance trouvée" text="Essayez une autre famille ou un autre mot-clé.">
          <button className="btn btn-outline" onClick={() => setParams({})}>Réinitialiser</button>
        </Empty>
      ) : (
        <div className="grid-products">{products.map((p) => <ProductCard key={p._id} product={p} />)}</div>
      )}

      {data.pages > 1 && (
        <div className="pagination" style={{ marginBottom: 120 }}>
          <button disabled={page <= 1} onClick={() => update({ page: String(page - 1) })} aria-label="Page précédente">Précédente</button>
          {Array.from({ length: data.pages }).map((_, i) => (
            <button key={i} className={page === i + 1 ? 'active' : ''} onClick={() => update({ page: String(i + 1) })}>{i + 1}</button>
          ))}
          <button disabled={page >= data.pages} onClick={() => update({ page: String(page + 1) })} aria-label="Page suivante">Suivante</button>
        </div>
      )}
      {data.pages <= 1 && <div style={{ height: 40 }} />}
    </div>
    </>
  );
}
