import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { X, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../../services/api';
import AdminLayout from './AdminLayout';
import { ProductImage } from '../../components/ui';
import { FAMILLES, formatPrice, minPrice } from '../../config';

const BADGES = ['', 'Bestseller', 'Nouveau', 'Exclusif', 'Édition limitée'];
const EMPTY = {
  name: '', shortDescription: '', description: '', famille: 'Oriental', badge: '', isFeatured: false,
  tete: '', coeur: '', fond: '', variants: [{ size: 100, price: '', stock: '' }],
};
const toList = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);

export default function AdminProducts() {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null);
  const [editing, setEditing] = useState(null);
  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    api.get('/api/products', { params: { limit: 500 } })
      .then((r) => setProducts(r.data.products || []))
      .catch((e) => toast.error(errorMessage(e)))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);
  useEffect(() => {
    if (params.get('nouveau')) { openNew(); setParams({}, { replace: true }); }
  }, []);

  const openNew = () => { setForm(EMPTY); setEditing(null); setFiles([]); };
  const openEdit = (p) => {
    setForm({
      name: p.name, shortDescription: p.shortDescription || '', description: p.description || '',
      famille: p.famille, badge: p.badge || '', isFeatured: !!p.isFeatured,
      tete: (p.notes?.tete || []).join(', '), coeur: (p.notes?.coeur || []).join(', '), fond: (p.notes?.fond || []).join(', '),
      variants: p.variants?.length ? p.variants.map((v) => ({ size: v.size, price: v.price, stock: v.stock, sku: v.sku })) : EMPTY.variants,
      images: p.images || [],
    });
    setEditing(p._id); setFiles([]);
  };
  const close = () => { setForm(null); setEditing(null); setFiles([]); };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const setVariant = (i, k, v) => setForm((f) => ({ ...f, variants: f.variants.map((x, idx) => (idx === i ? { ...x, [k]: v } : x)) }));

  const save = async (e) => {
    e.preventDefault();
    const variants = form.variants
      .filter((v) => v.size && v.price !== '')
      .map((v) => ({ ...v, size: Number(v.size), price: Number(v.price), stock: Number(v.stock || 0) }));
    if (!variants.length) return toast.error('Ajoutez au moins un format avec un prix.');

    const data = {
      name: form.name.trim(), shortDescription: form.shortDescription.trim(), description: form.description.trim(),
      famille: form.famille, badge: form.badge || null, isFeatured: form.isFeatured,
      notes: { tete: toList(form.tete), coeur: toList(form.coeur), fond: toList(form.fond) },
      variants,
    };
    const fd = new FormData();
    fd.append('data', JSON.stringify(data));
    files.forEach((f) => fd.append('images', f));

    setSaving(true);
    try {
      if (editing) await api.put(`/api/products/${editing}`, fd);
      else await api.post('/api/products', fd);
      toast.success(editing ? 'Produit mis à jour' : 'Produit ajouté');
      close(); load();
    } catch (err) { toast.error(errorMessage(err)); } finally { setSaving(false); }
  };

  const remove = async (p) => {
    if (!window.confirm(`Retirer « ${p.name} » de la boutique ?`)) return;
    try {
      await api.delete(`/api/products/${p._id}`);
      toast.success('Produit retiré de la boutique');
      load();
    } catch (err) { toast.error(errorMessage(err)); }
  };

  const list = products.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <AdminLayout
      title="Produits"
      subtitle={`${products.length} produit${products.length > 1 ? 's' : ''} en ligne`}
      actions={<button className="btn btn-dark btn-sm" onClick={openNew}>Nouveau produit</button>}
    >
      <div className="box" style={{ padding: 0 }}>
        <div style={{ padding: 20, borderBottom: '1px solid var(--line)' }}>
          <label className="search" style={{ display: 'block', maxWidth: 320 }}>
            <Search />
            <input className="input" style={{ width: '100%' }} placeholder="Rechercher" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th /><th>Nom</th><th>Famille</th><th>Formats</th><th>Prix</th><th>Stock</th><th /></tr></thead>
            <tbody>
              {loading && <tr><td colSpan={7} className="muted">Chargement</td></tr>}
              {!loading && list.length === 0 && <tr><td colSpan={7} className="muted">Aucun produit.</td></tr>}
              {!loading && list.map((p) => {
                const stock = (p.variants || []).reduce((s, v) => s + (v.stock || 0), 0);
                return (
                  <tr key={p._id}>
                    <td style={{ width: 70 }}><div className="thumb"><ProductImage src={p.images?.[0]} alt="" /></div></td>
                    <td>
                      <div style={{ color: 'var(--ink)' }}>{p.name}</div>
                      <div className="muted" style={{ fontSize: 12 }}>{[p.badge, p.isFeatured && 'Mis en avant'].filter(Boolean).join(', ')}</div>
                    </td>
                    <td>{p.famille}</td>
                    <td className="muted">{(p.variants || []).map((v) => `${v.size} ml`).join(', ')}</td>
                    <td>{formatPrice(minPrice(p))}</td>
                    <td style={{ color: stock < 5 ? 'var(--danger)' : undefined }}>{stock}</td>
                    <td>
                      <div className="row-actions">
                        <button className="text-btn" onClick={() => openEdit(p)}>Modifier</button>
                        <button className="text-btn danger" onClick={() => remove(p)}>Retirer</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {form && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && close()}>
          <form className="modal" onSubmit={save}>
            <div className="modal-head">
              <h2>{editing ? 'Modifier le produit' : 'Nouveau produit'}</h2>
              <button type="button" className="icon-btn" onClick={close} aria-label="Fermer"><X /></button>
            </div>

            <div style={{ display: 'grid', gap: 18 }}>
              <div className="field"><label>Nom</label><input className="input" required value={form.name} onChange={set('name')} /></div>
              <div className="form-grid">
                <div className="field">
                  <label>Famille</label>
                  <select className="select" value={form.famille} onChange={set('famille')}>{FAMILLES.map((f) => <option key={f}>{f}</option>)}</select>
                </div>
                <div className="field">
                  <label>Mention</label>
                  <select className="select" value={form.badge} onChange={set('badge')}>{BADGES.map((b) => <option key={b} value={b}>{b || 'Aucune'}</option>)}</select>
                </div>
              </div>
              <div className="field"><label>Accroche courte</label><input className="input" value={form.shortDescription} onChange={set('shortDescription')} placeholder="Une phrase qui résume le parfum" /></div>
              <div className="field"><label>Description</label><textarea className="textarea" required value={form.description} onChange={set('description')} /></div>

              <div className="field"><label>Notes de tête (séparées par des virgules)</label><input className="input" value={form.tete} onChange={set('tete')} placeholder="Bergamote, Poivre rose" /></div>
              <div className="field"><label>Notes de cœur</label><input className="input" value={form.coeur} onChange={set('coeur')} placeholder="Rose, Jasmin" /></div>
              <div className="field"><label>Notes de fond</label><input className="input" value={form.fond} onChange={set('fond')} placeholder="Oud, Ambre, Musc" /></div>

              <div className="field">
                <label>Formats (ml, prix en FCFA, stock)</label>
                {form.variants.map((v, i) => (
                  <div className="variant-row" key={i}>
                    <input className="input" type="number" min="1" placeholder="ml" value={v.size} onChange={(e) => setVariant(i, 'size', e.target.value)} />
                    <input className="input" type="number" min="0" placeholder="Prix" value={v.price} onChange={(e) => setVariant(i, 'price', e.target.value)} />
                    <input className="input" type="number" min="0" placeholder="Stock" value={v.stock} onChange={(e) => setVariant(i, 'stock', e.target.value)} />
                    <button type="button" className="text-btn danger" disabled={form.variants.length < 2}
                      onClick={() => setForm((f) => ({ ...f, variants: f.variants.filter((_, idx) => idx !== i) }))}>Supprimer</button>
                  </div>
                ))}
                <button type="button" className="pill-link" style={{ alignSelf: 'flex-start', marginTop: 6 }}
                  onClick={() => setForm((f) => ({ ...f, variants: [...f.variants, { size: '', price: '', stock: '' }] }))}>
                  Ajouter un format
                </button>
              </div>

              <div className="field">
                <label>Photos {editing && '(en ajouter remplace les photos actuelles)'}</label>
                <label className="upload">
                  <strong>{files.length ? `${files.length} photo${files.length > 1 ? 's' : ''} sélectionnée${files.length > 1 ? 's' : ''}` : 'Choisir des photos'}</strong>
                  <span>Jusqu'à 5 photos, JPG, PNG ou WEBP, 5 Mo maximum</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => setFiles(Array.from(e.target.files).slice(0, 5))} />
                </label>
                <div className="previews">
                  {files.length
                    ? files.map((f, i) => <img key={i} src={URL.createObjectURL(f)} alt="" />)
                    : (form.images || []).map((src, i) => <div key={i}><ProductImage src={src} alt="" /></div>)}
                </div>
              </div>

              <label className="check"><input type="checkbox" checked={form.isFeatured} onChange={set('isFeatured')} />Mettre en avant sur la page d'accueil</label>

              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <button className="btn btn-dark" style={{ flex: 1 }} disabled={saving}>{saving ? 'Enregistrement' : 'Enregistrer'}</button>
                <button type="button" className="btn btn-outline" onClick={close}>Annuler</button>
              </div>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}
