'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  Search,
  Package,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  Edit3,
  Trash2,
  SlidersHorizontal,
  History,
  X,
} from 'lucide-react';
import {
  formatINR,
  productInputSchema,
  type Product,
  type ProductCategory,
  type InventoryMovement,
} from '@kirana/shared';
import { createClient } from '@/lib/supabase/client';
import { useShop } from '@/lib/shop-context';
import { AppShell } from '@/components/AppShell';

export default function InventoryPage() {
  const { shop, t } = useShop();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Add / Edit Product modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formName, setFormName] = useState('');
  const [formCategoryId, setFormCategoryId] = useState('');
  const [formBarcode, setFormBarcode] = useState('');
  const [formSku, setFormSku] = useState('');
  const [formUnit, setFormUnit] = useState('pcs');
  const [formPurchasePrice, setFormPurchasePrice] = useState('');
  const [formSellingPrice, setFormSellingPrice] = useState('');
  const [formStock, setFormStock] = useState('');
  const [formThreshold, setFormThreshold] = useState('5');
  const [saving, setSaving] = useState(false);

  // Stock adjustment modal
  const [adjustProduct, setAdjustProduct] = useState<Product | null>(null);
  const [adjustDelta, setAdjustDelta] = useState('');
  const [adjustNote, setAdjustNote] = useState('');

  // History drawer
  const [historyProduct, setHistoryProduct] = useState<Product | null>(null);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const loadData = useCallback(async () => {
    if (!shop?.id) return;
    setLoading(true);
    const supabase = createClient();
    const [{ data: prodRows }, { data: catRows }] = await Promise.all([
      supabase
        .from('products')
        .select('*')
        .eq('shop_id', shop.id)
        .eq('is_active', true)
        .order('name'),
      supabase.from('product_categories').select('*').eq('shop_id', shop.id).order('name'),
    ]);
    setProducts((prodRows ?? []) as Product[]);
    setCategories((catRows ?? []) as ProductCategory[]);
    setLoading(false);
  }, [shop?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openAddModal() {
    setEditingProduct(null);
    setFormName('');
    setFormCategoryId(categories[0]?.id ?? '');
    setFormBarcode('');
    setFormSku('');
    setFormUnit('pcs');
    setFormPurchasePrice('');
    setFormSellingPrice('');
    setFormStock('0');
    setFormThreshold('5');
    setError(null);
    setModalOpen(true);
  }

  function openEditModal(p: Product) {
    setEditingProduct(p);
    setFormName(p.name);
    setFormCategoryId(p.category_id ?? '');
    setFormBarcode(p.barcode ?? '');
    setFormSku(p.sku ?? '');
    setFormUnit(p.unit);
    setFormPurchasePrice(String(p.purchase_price));
    setFormSellingPrice(String(p.selling_price));
    setFormStock(String(p.stock_quantity));
    setFormThreshold(String(p.low_stock_threshold));
    setError(null);
    setModalOpen(true);
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!shop?.id) return;
    setError(null);

    const parsed = productInputSchema.safeParse({
      name: formName,
      categoryId: formCategoryId || null,
      sku: formSku,
      barcode: formBarcode,
      unit: formUnit,
      purchasePrice: formPurchasePrice,
      sellingPrice: formSellingPrice,
      stockQuantity: formStock,
      lowStockThreshold: formThreshold,
    });

    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message ?? 'Invalid product details');
      return;
    }

    setSaving(true);
    const supabase = createClient();
    const payload = {
      shop_id: shop.id,
      category_id: parsed.data.categoryId ?? null,
      name: parsed.data.name,
      sku: parsed.data.sku || null,
      barcode: parsed.data.barcode || null,
      unit: parsed.data.unit,
      purchase_price: parsed.data.purchasePrice,
      selling_price: parsed.data.sellingPrice,
      stock_quantity: parsed.data.stockQuantity,
      low_stock_threshold: parsed.data.lowStockThreshold,
    };

    if (editingProduct) {
      const { error: updErr } = await supabase
        .from('products')
        .update({ ...payload, updated_at: new Date().toISOString() })
        .eq('id', editingProduct.id)
        .eq('shop_id', shop.id);
      if (updErr) {
        setError(updErr.message);
        setSaving(false);
        return;
      }
      setNotice(`Updated ${parsed.data.name}`);
    } else {
      const { error: insErr } = await supabase.from('products').insert(payload);
      if (insErr) {
        setError(insErr.message);
        setSaving(false);
        return;
      }
      setNotice(`Added ${parsed.data.name}`);
    }

    setSaving(false);
    setModalOpen(false);
    loadData();
  }

  async function handleAdjustStock(e: React.FormEvent) {
    e.preventDefault();
    if (!shop?.id || !adjustProduct) return;
    const delta = Number(adjustDelta);
    if (Number.isNaN(delta) || delta === 0) {
      setError('Enter a non-zero stock quantity change');
      return;
    }
    const supabase = createClient();
    const { error: rpcErr } = await supabase.rpc('adjust_product_stock', {
      p_shop_id: shop.id,
      p_product_id: adjustProduct.id,
      p_quantity_delta: delta,
      p_movement_type: delta > 0 ? 'purchase' : 'adjustment',
      p_note: adjustNote || 'Manual stock adjustment',
    });
    if (rpcErr) {
      setError(rpcErr.message);
      return;
    }
    setNotice(`Stock updated for ${adjustProduct.name}`);
    setAdjustProduct(null);
    setAdjustDelta('');
    setAdjustNote('');
    loadData();
  }

  async function handleDeleteProduct() {
    if (!shop?.id || !deleteTarget) return;
    const supabase = createClient();
    await supabase
      .from('products')
      .update({ is_active: false })
      .eq('id', deleteTarget.id)
      .eq('shop_id', shop.id);
    setNotice(`Removed ${deleteTarget.name}`);
    setDeleteTarget(null);
    loadData();
  }

  async function openHistory(p: Product) {
    if (!shop?.id) return;
    setHistoryProduct(p);
    const supabase = createClient();
    const { data } = await supabase
      .from('inventory_movements')
      .select('*')
      .eq('shop_id', shop.id)
      .eq('product_id', p.id)
      .order('created_at', { ascending: false })
      .limit(20);
    setMovements((data ?? []) as InventoryMovement[]);
  }

  const filtered = products.filter((p) => {
    const q = search.toLowerCase().trim();
    const matchQ =
      !q ||
      p.name.toLowerCase().includes(q) ||
      (p.barcode ?? '').toLowerCase().includes(q) ||
      (p.sku ?? '').toLowerCase().includes(q);
    const matchCat = categoryFilter === 'all' || p.category_id === categoryFilter;
    return matchQ && matchCat;
  });

  const inStockCount = products.filter((p) => Number(p.stock_quantity) > Number(p.low_stock_threshold)).length;
  const lowStockCount = products.filter(
    (p) => Number(p.stock_quantity) > 0 && Number(p.stock_quantity) <= Number(p.low_stock_threshold)
  ).length;
  const outOfStockCount = products.filter((p) => Number(p.stock_quantity) === 0).length;

  return (
    <AppShell title={t.nav.inventory} onGlobalSearch={setSearch}>
      {notice && (
        <div className="p-md rounded-md bg-success-container text-on-success-container flex items-center justify-between font-body text-body-sm">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 4 Summary Cards */}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-lg">
        <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-lg shadow-sm flex items-center justify-between">
          <div>
            <p className="font-title text-title-md text-on-surface-variant">Total Products</p>
            <p className="font-headline text-headline-lg text-on-surface tabular-nums mt-xs">{products.length}</p>
          </div>
          <Package className="w-6 h-6 text-primary" />
        </div>
        <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-lg shadow-sm flex items-center justify-between">
          <div>
            <p className="font-title text-title-md text-on-surface-variant">In Stock</p>
            <p className="font-headline text-headline-lg text-success tabular-nums mt-xs">{inStockCount}</p>
          </div>
          <CheckCircle2 className="w-6 h-6 text-success" />
        </div>
        <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-lg shadow-sm flex items-center justify-between">
          <div>
            <p className="font-title text-title-md text-on-surface-variant">Low Stock</p>
            <p className="font-headline text-headline-lg text-warning tabular-nums mt-xs">{lowStockCount}</p>
          </div>
          <AlertTriangle className="w-6 h-6 text-warning" />
        </div>
        <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-lg shadow-sm flex items-center justify-between">
          <div>
            <p className="font-title text-title-md text-on-surface-variant">Out of Stock</p>
            <p className="font-headline text-headline-lg text-error tabular-nums mt-xs">{outOfStockCount}</p>
          </div>
          <XCircle className="w-6 h-6 text-error" />
        </div>
      </section>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-md">
        <div className="flex flex-wrap items-center gap-sm flex-1">
          <div className="relative flex items-center w-full sm:w-72">
            <Search className="w-4 h-4 text-on-surface-variant absolute left-md pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, SKU, or barcode..."
              className="w-full pl-10 pr-md py-sm rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface font-body text-body-md focus:border-primary outline-none"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-md py-sm rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-label-md"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-xs px-lg py-sm rounded-md bg-primary text-on-primary hover:bg-secondary font-label text-label-lg shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>{t.actions.addProduct}</span>
        </button>
      </div>

      {/* Product Table */}
      <section className="bg-surface-container-lowest rounded-lg border border-outline-variant shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low">
                <th className="px-lg py-md font-label text-label-md text-on-surface-variant">Product</th>
                <th className="px-lg py-md font-label text-label-md text-on-surface-variant">Barcode / SKU</th>
                <th className="px-lg py-md font-label text-label-md text-on-surface-variant text-right">Purchase</th>
                <th className="px-lg py-md font-label text-label-md text-on-surface-variant text-right">Selling</th>
                <th className="px-lg py-md font-label text-label-md text-on-surface-variant">Stock</th>
                <th className="px-lg py-md font-label text-label-md text-on-surface-variant">Status</th>
                <th className="px-lg py-md font-label text-label-md text-on-surface-variant text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-lg py-xl text-center text-on-surface-variant">
                    Loading inventory...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-lg py-xl text-center text-on-surface-variant">
                    No products found. Click &quot;Add Product&quot; to add items to your shop.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const qty = Number(p.stock_quantity);
                  const thr = Number(p.low_stock_threshold);
                  const status =
                    qty === 0
                      ? { label: 'Out of Stock', cls: 'bg-error-container text-on-error-container' }
                      : qty <= thr
                        ? { label: 'Low Stock', cls: 'bg-warning-container text-on-warning-container' }
                        : { label: 'In Stock', cls: 'bg-success-container text-on-success-container' };

                  return (
                    <tr key={p.id} className="hover:bg-surface-container-low/50">
                      <td className="px-lg py-md font-title text-title-md text-on-surface">{p.name}</td>
                      <td className="px-lg py-md font-mono text-mono-sm text-on-surface-variant">
                        {p.barcode || p.sku || '—'}
                      </td>
                      <td className="px-lg py-md font-body text-body-md text-on-surface-variant text-right tabular-nums">
                        {formatINR(Number(p.purchase_price))}
                      </td>
                      <td className="px-lg py-md font-title text-title-md text-on-surface text-right tabular-nums">
                        {formatINR(Number(p.selling_price))}
                      </td>
                      <td className="px-lg py-md font-body text-body-md text-on-surface tabular-nums">
                        {qty} {p.unit}
                      </td>
                      <td className="px-lg py-md">
                        <span className={`px-sm py-xs rounded-full font-label text-label-sm ${status.cls}`}>
                          {status.label}
                        </span>
                      </td>
                      <td className="px-lg py-md text-right">
                        <div className="inline-flex items-center gap-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setError(null);
                              setAdjustProduct(p);
                            }}
                            title="Adjust stock"
                            className="p-xs rounded-md hover:bg-surface-container text-primary"
                          >
                            <SlidersHorizontal className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openHistory(p)}
                            title="Stock history"
                            className="p-xs rounded-md hover:bg-surface-container text-on-surface-variant"
                          >
                            <History className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            title="Edit product"
                            className="p-xs rounded-md hover:bg-surface-container text-royal-blue"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            title="Delete product"
                            className="p-xs rounded-md hover:bg-error-container text-error"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center p-lg">
          <div className="w-full max-w-lg bg-surface-container-lowest rounded-xl border border-outline-variant p-xl shadow-xl">
            <div className="flex items-center justify-between mb-md">
              <h2 className="font-headline text-headline-sm text-on-surface">
                {editingProduct ? 'Edit Product' : 'Add Product'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5 text-on-surface-variant" />
              </button>
            </div>
            {error && (
              <p className="mb-md p-sm rounded-md bg-error-container text-on-error-container text-body-sm">
                {error}
              </p>
            )}
            <form onSubmit={handleSaveProduct} className="grid grid-cols-1 sm:grid-cols-2 gap-md">
              <div className="sm:col-span-2">
                <label className="block font-label text-label-md mb-xs">Product Name</label>
                <input
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Aashirvaad Atta 5kg"
                  className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
                />
              </div>
              <div>
                <label className="block font-label text-label-md mb-xs">Category</label>
                <select
                  value={formCategoryId}
                  onChange={(e) => setFormCategoryId(e.target.value)}
                  className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
                >
                  <option value="">Uncategorized</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-label text-label-md mb-xs">Unit</label>
                <input
                  required
                  value={formUnit}
                  onChange={(e) => setFormUnit(e.target.value)}
                  placeholder="pcs / kg / L"
                  className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
                />
              </div>
              <div>
                <label className="block font-label text-label-md mb-xs">Barcode</label>
                <input
                  value={formBarcode}
                  onChange={(e) => setFormBarcode(e.target.value)}
                  placeholder="8901234567890"
                  className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant font-mono"
                />
              </div>
              <div>
                <label className="block font-label text-label-md mb-xs">SKU</label>
                <input
                  value={formSku}
                  onChange={(e) => setFormSku(e.target.value)}
                  placeholder="ATT-5KG"
                  className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant font-mono"
                />
              </div>
              <div>
                <label className="block font-label text-label-md mb-xs">Purchase Price (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={formPurchasePrice}
                  onChange={(e) => setFormPurchasePrice(e.target.value)}
                  className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
                />
              </div>
              <div>
                <label className="block font-label text-label-md mb-xs">Selling Price (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={formSellingPrice}
                  onChange={(e) => setFormSellingPrice(e.target.value)}
                  className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
                />
              </div>
              <div>
                <label className="block font-label text-label-md mb-xs">Available Stock</label>
                <input
                  type="number"
                  step="0.001"
                  min="0"
                  required
                  value={formStock}
                  onChange={(e) => setFormStock(e.target.value)}
                  className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
                />
              </div>
              <div>
                <label className="block font-label text-label-md mb-xs">Low-Stock Alert At</label>
                <input
                  type="number"
                  step="0.001"
                  min="0"
                  required
                  value={formThreshold}
                  onChange={(e) => setFormThreshold(e.target.value)}
                  className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-sm pt-sm">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-md py-sm rounded-md bg-surface-container-low text-on-surface font-label text-label-md"
                >
                  {t.actions.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-lg py-sm rounded-md bg-primary text-on-primary font-label text-label-md"
                >
                  {saving ? 'Saving...' : t.actions.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {adjustProduct && (
        <div className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center p-lg">
          <div className="w-full max-w-md bg-surface-container-lowest rounded-xl border border-outline-variant p-xl shadow-xl">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Adjust Stock — {adjustProduct.name}
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant mt-xs">
              Current stock: {adjustProduct.stock_quantity} {adjustProduct.unit}
            </p>
            {error && (
              <p className="mt-sm p-sm rounded-md bg-error-container text-on-error-container text-body-sm">
                {error}
              </p>
            )}
            <form onSubmit={handleAdjustStock} className="mt-md flex flex-col gap-md">
              <div>
                <label className="block font-label text-label-md mb-xs">
                  Quantity Change (+ to add, - to deduct)
                </label>
                <input
                  type="number"
                  step="0.001"
                  required
                  value={adjustDelta}
                  onChange={(e) => setAdjustDelta(e.target.value)}
                  placeholder="e.g. 10 or -2"
                  className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
                />
              </div>
              <div>
                <label className="block font-label text-label-md mb-xs">Reason / Note</label>
                <input
                  value={adjustNote}
                  onChange={(e) => setAdjustNote(e.target.value)}
                  placeholder="New supplier delivery / damaged items"
                  className="w-full px-md py-sm rounded-md bg-surface-container-low border border-outline-variant"
                />
              </div>
              <div className="flex justify-end gap-sm">
                <button
                  type="button"
                  onClick={() => setAdjustProduct(null)}
                  className="px-md py-sm rounded-md bg-surface-container-low font-label text-label-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-lg py-sm rounded-md bg-primary text-on-primary font-label text-label-md"
                >
                  Update Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Movement History Modal */}
      {historyProduct && (
        <div className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center p-lg">
          <div className="w-full max-w-lg bg-surface-container-lowest rounded-xl border border-outline-variant p-xl shadow-xl">
            <div className="flex items-center justify-between mb-md">
              <h2 className="font-headline text-headline-sm text-on-surface">
                Stock History — {historyProduct.name}
              </h2>
              <button type="button" onClick={() => setHistoryProduct(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-outline-variant">
              {movements.length === 0 ? (
                <p className="py-lg text-center text-on-surface-variant text-body-sm">
                  No stock movements recorded yet.
                </p>
              ) : (
                movements.map((m) => (
                  <div key={m.id} className="py-sm flex items-center justify-between">
                    <div>
                      <p className="font-title text-title-md capitalize">{m.movement_type}</p>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        {m.note || '—'} • {new Date(m.created_at).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className={m.quantity_delta >= 0 ? 'text-success font-title' : 'text-error font-title'}>
                        {m.quantity_delta >= 0 ? `+${m.quantity_delta}` : m.quantity_delta}
                      </p>
                      <p className="text-body-sm text-on-surface-variant">Bal: {m.stock_after}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center p-lg">
          <div className="w-full max-w-sm bg-surface-container-lowest rounded-xl border border-outline-variant p-xl shadow-xl">
            <h2 className="font-headline text-headline-sm text-on-surface">Delete Product?</h2>
            <p className="font-body text-body-md text-on-surface-variant mt-xs">
              Are you sure you want to remove <strong>{deleteTarget.name}</strong> from active inventory?
            </p>
            <div className="mt-lg flex justify-end gap-sm">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-md py-sm rounded-md bg-surface-container-low font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteProduct}
                className="px-lg py-sm rounded-md bg-error text-on-error font-label text-label-md"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
