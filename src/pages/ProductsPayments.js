import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Card, Button, Input, Modal, TableWrap } from '../components/ui';
import { can } from '../lib/roles';
import { explainError } from '../lib/errors';
import { toast } from '../components/Toast';

const EMPTY_PRODUCT = {
  level: 'a2',
  name: '',
  duration_months: 6,
  price_usd: 20,
  is_active: true,
};

const EMPTY_METHOD = {
  provider_name: '',
  account_name: '',
  account_number: '',
  instructions: '',
  is_active: true,
  sort_order: 0,
};

export default function ProductsPaymentsPage({ effectiveRole }) {
  const [section, setSection] = useState('products');

  // Products
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState(null);
  const [productModal, setProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [productSaving, setProductSaving] = useState(false);

  // Payment methods
  const [methods, setMethods] = useState([]);
  const [methodsLoading, setMethodsLoading] = useState(true);
  const [methodsError, setMethodsError] = useState(null);
  const [methodModal, setMethodModal] = useState(false);
  const [editingMethod, setEditingMethod] = useState(null);
  const [methodForm, setMethodForm] = useState(EMPTY_METHOD);
  const [methodSaving, setMethodSaving] = useState(false);

  const canEditProducts = can(effectiveRole, 'edit_products');
  const canEditMethods = can(effectiveRole, 'edit_payment_methods');

  useEffect(() => {
    loadProducts();
    loadMethods();
  }, []);

  async function loadProducts() {
    setProductsLoading(true);
    setProductsError(null);
    const { data, error: err } = await supabase
      .from('products')
      .select('*')
      .order('level', { ascending: true })
      .order('created_at', { ascending: false });
    if (err) { setProductsError(explainError(err)); setProducts([]); }
    else setProducts(data || []);
    setProductsLoading(false);
  }

  async function loadMethods() {
    setMethodsLoading(true);
    setMethodsError(null);
    const { data, error: err } = await supabase
      .from('payment_methods')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });
    if (err) { setMethodsError(explainError(err)); setMethods([]); }
    else setMethods(data || []);
    setMethodsLoading(false);
  }

  // ---------- PRODUCT HANDLERS ----------
  function openNewProduct() {
    setEditingProduct(null);
    setProductForm(EMPTY_PRODUCT);
    setProductModal(true);
  }

  function openEditProduct(row) {
    setEditingProduct(row);
    setProductForm({
      level: row.level || 'a2',
      name: row.name || '',
      duration_months: row.duration_months ?? 6,
      price_usd: row.price_usd ?? 20,
      is_active: row.is_active ?? true,
    });
    setProductModal(true);
  }

  async function saveProduct() {
    if (!productForm.name.trim()) { toast('Product name is required.', 'error'); return; }
    setProductSaving(true);
    const payload = {
      level: productForm.level,
      name: productForm.name.trim(),
      duration_months: parseInt(productForm.duration_months, 10) || 6,
      price_usd: Number(productForm.price_usd) || 0,
      is_active: !!productForm.is_active,
    };
    const res = editingProduct
      ? await supabase.from('products').update(payload).eq('id', editingProduct.id)
      : await supabase.from('products').insert(payload);
    setProductSaving(false);
    if (res.error) { toast(explainError(res.error), 'error'); return; }
    toast(editingProduct ? 'Product updated.' : 'Product created.', 'success');
    setProductModal(false);
    loadProducts();
  }

  async function toggleProduct(row) {
    const { error: err } = await supabase.from('products').update({ is_active: !row.is_active }).eq('id', row.id);
    if (err) { toast(explainError(err), 'error'); return; }
    loadProducts();
  }

  async function removeProduct(row) {
    if (!window.confirm(`Delete product "${row.name}"?`)) return;
    const { error: err } = await supabase.from('products').delete().eq('id', row.id);
    if (err) { toast(explainError(err), 'error'); return; }
    toast('Product deleted.', 'success');
    loadProducts();
  }

  // ---------- PAYMENT METHOD HANDLERS ----------
  function openNewMethod() {
    setEditingMethod(null);
    setMethodForm(EMPTY_METHOD);
    setMethodModal(true);
  }

  function openEditMethod(row) {
    setEditingMethod(row);
    setMethodForm({
      provider_name: row.provider_name || '',
      account_name: row.account_name || '',
      account_number: row.account_number || '',
      instructions: row.instructions || '',
      is_active: row.is_active ?? true,
      sort_order: row.sort_order ?? 0,
    });
    setMethodModal(true);
  }

  async function saveMethod() {
    if (!methodForm.provider_name.trim() || !methodForm.account_number.trim()) {
      toast('Provider name and account number are required.', 'error');
      return;
    }
    setMethodSaving(true);
    const payload = {
      provider_name: methodForm.provider_name.trim(),
      account_name: methodForm.account_name.trim() || null,
      account_number: methodForm.account_number.trim(),
      instructions: methodForm.instructions.trim() || null,
      is_active: !!methodForm.is_active,
      sort_order: parseInt(methodForm.sort_order, 10) || 0,
      updated_at: new Date().toISOString(),
    };
    const res = editingMethod
      ? await supabase.from('payment_methods').update(payload).eq('id', editingMethod.id)
      : await supabase.from('payment_methods').insert(payload);
    setMethodSaving(false);
    if (res.error) { toast(explainError(res.error), 'error'); return; }
    toast(editingMethod ? 'Payment method updated.' : 'Payment method created.', 'success');
    setMethodModal(false);
    loadMethods();
  }

  async function toggleMethod(row) {
    const { error: err } = await supabase.from('payment_methods').update({ is_active: !row.is_active, updated_at: new Date().toISOString() }).eq('id', row.id);
    if (err) { toast(explainError(err), 'error'); return; }
    loadMethods();
  }

  async function removeMethod(row) {
    if (!window.confirm(`Delete payment method "${row.provider_name}"?`)) return;
    const { error: err } = await supabase.from('payment_methods').delete().eq('id', row.id);
    if (err) { toast(explainError(err), 'error'); return; }
    toast('Payment method deleted.', 'success');
    loadMethods();
  }

  return (
    <div style={{ maxWidth: '1300px', margin: '0 auto' }}>
      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ margin: 0, fontSize: '24px', color: '#0F172A' }}>Products & Payment Methods</h2>
        <p style={{ margin: '5px 0 0', color: '#64748B', fontSize: '14px' }}>
          Dashboard-only configuration. Never shown as prices inside the mobile app.
        </p>
      </div>

      <div style={{ display: 'flex', gap: '6px', background: '#F1F5F9', padding: '6px', borderRadius: '12px', width: 'fit-content', marginBottom: '20px' }}>
        {[
          { key: 'products', label: 'Products' },
          { key: 'methods', label: 'Payment Methods' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setSection(t.key)}
            style={{
              padding: '8px 16px', borderRadius: '8px', border: 'none', fontWeight: 'bold', cursor: 'pointer',
              backgroundColor: section === t.key ? '#FFF' : 'transparent',
              boxShadow: section === t.key ? '0 2px 10px rgba(0,0,0,0.05)' : 'none',
              color: section === t.key ? '#0F172A' : '#64748B', fontSize: '14px',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {section === 'products' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <h3 style={{ margin: 0, fontSize: '18px', color: '#0F172A' }}>Products</h3>
            {canEditProducts && <Button onClick={openNewProduct}>+ Create Product</Button>}
          </div>

          {productsError && <Card style={{ backgroundColor: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', marginBottom: '20px' }}>{productsError}</Card>}

          <Card>
            {productsLoading ? (
              <p style={{ textAlign: 'center', color: '#64748B', padding: '40px' }}>Loading…</p>
            ) : products.length === 0 ? (
              <p style={{ textAlign: 'center', color: '#94A3B8', padding: '40px' }}>No products yet.</p>
            ) : (
              <TableWrap>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '760px' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #F1F5F9', textAlign: 'left' }}>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Level</th>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Name</th>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Duration</th>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Reference Price</th>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Status</th>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((r) => (
                      <tr key={r.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                        <td style={{ padding: '12px' }}>
                          <span style={{ backgroundColor: '#E0F2FE', color: '#0284C7', padding: '3px 9px', borderRadius: '12px', fontSize: '11px', fontWeight: '800' }}>
                            {String(r.level).toUpperCase()}
                          </span>
                        </td>
                        <td style={{ padding: '12px', fontSize: '13px', fontWeight: '700', color: '#1E293B' }}>{r.name}</td>
                        <td style={{ padding: '12px', fontSize: '13px', color: '#475569' }}>{r.duration_months} months</td>
                        <td style={{ padding: '12px', fontSize: '13px', color: '#475569' }}>${Number(r.price_usd).toFixed(2)}</td>
                        <td style={{ padding: '12px' }}>
                          <span style={{ backgroundColor: r.is_active ? '#DCFCE7' : '#F1F5F9', color: r.is_active ? '#16A34A' : '#64748B', padding: '3px 9px', borderRadius: '12px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase' }}>
                            {r.is_active ? 'active' : 'inactive'}
                          </span>
                        </td>
                        <td style={{ padding: '12px', textAlign: 'right' }}>
                          {canEditProducts && (
                            <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                              <Button variant="secondary" onClick={() => toggleProduct(r)} style={{ padding: '6px 10px', fontSize: '12px' }}>
                                {r.is_active ? 'Deactivate' : 'Activate'}
                              </Button>
                              <Button variant="secondary" onClick={() => openEditProduct(r)} style={{ padding: '6px 10px', fontSize: '12px' }}>Edit</Button>
                              <Button variant="danger" onClick={() => removeProduct(r)} style={{ padding: '6px 10px', fontSize: '12px' }}>Delete</Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
            )}
          </Card>
        </>
      )}

      {section === 'methods' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <h3 style={{ margin: 0, fontSize: '18px', color: '#0F172A' }}>Payment Methods</h3>
            {canEditMethods && <Button onClick={openNewMethod}>+ Create Method</Button>}
          </div>

          {methodsError && <Card style={{ backgroundColor: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', marginBottom: '20px' }}>{methodsError}</Card>}

          <Card>
            {methodsLoading ? (
              <p style={{ textAlign: 'center', color: '#64748B', padding: '40px' }}>Loading…</p>
            ) : methods.length === 0 ? (
              <p style={{ textAlign: 'center', color: '#94A3B8', padding: '40px' }}>No payment methods yet.</p>
            ) : (
              <TableWrap>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '900px' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #F1F5F9', textAlign: 'left' }}>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Order</th>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Provider</th>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Account</th>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Instructions</th>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Status</th>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {methods.map((r) => (
                      <tr key={r.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                        <td style={{ padding: '12px', fontSize: '13px', fontWeight: '700', color: '#6366F1' }}>{r.sort_order}</td>
                        <td style={{ padding: '12px', fontSize: '13px', fontWeight: '700', color: '#1E293B' }}>{r.provider_name}</td>
                        <td style={{ padding: '12px', fontSize: '13px', color: '#475569' }}>
                          <div>{r.account_name || '—'}</div>
                          <div style={{ fontSize: '12px', color: '#94A3B8', wordBreak: 'break-all' }}>{r.account_number}</div>
                        </td>
                        <td style={{ padding: '12px', fontSize: '12px', color: '#64748B', maxWidth: '260px', wordBreak: 'break-word' }}>
                          {r.instructions || '—'}
                        </td>
                        <td style={{ padding: '12px' }}>
                          <span style={{ backgroundColor: r.is_active ? '#DCFCE7' : '#F1F5F9', color: r.is_active ? '#16A34A' : '#64748B', padding: '3px 9px', borderRadius: '12px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase' }}>
                            {r.is_active ? 'active' : 'inactive'}
                          </span>
                        </td>
                        <td style={{ padding: '12px', textAlign: 'right' }}>
                          {canEditMethods && (
                            <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                              <Button variant="secondary" onClick={() => toggleMethod(r)} style={{ padding: '6px 10px', fontSize: '12px' }}>
                                {r.is_active ? 'Deactivate' : 'Activate'}
                              </Button>
                              <Button variant="secondary" onClick={() => openEditMethod(r)} style={{ padding: '6px 10px', fontSize: '12px' }}>Edit</Button>
                              <Button variant="danger" onClick={() => removeMethod(r)} style={{ padding: '6px 10px', fontSize: '12px' }}>Delete</Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
            )}
          </Card>
        </>
      )}

      {/* PRODUCT MODAL */}
      <Modal isOpen={productModal} onClose={() => setProductModal(false)} title={editingProduct ? 'Edit Product' : 'Create Product'} maxWidth="500px">
        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>Level</label>
          <select
            value={productForm.level}
            onChange={(e) => setProductForm({ ...productForm, level: e.target.value })}
            style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', marginBottom: '10px', boxSizing: 'border-box' }}
          >
            <option value="a2">A2</option>
            <option value="b1">B1</option>
          </select>

          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>Name *</label>
          <Input
            value={productForm.name}
            onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
            placeholder="e.g. A2 — 6 months access"
          />

          <div style={{ display: 'flex', gap: '15px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px', marginTop: '10px' }}>Duration (months)</label>
              <Input
                type="number" min={1} max={24}
                value={productForm.duration_months}
                onChange={(e) => setProductForm({ ...productForm, duration_months: e.target.value })}
              />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px', marginTop: '10px' }}>Reference price (USD)</label>
              <Input
                type="number" min={0} step="0.01"
                value={productForm.price_usd}
                onChange={(e) => setProductForm({ ...productForm, price_usd: e.target.value })}
              />
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '15px', marginBottom: '15px', fontSize: '14px', fontWeight: '600', color: '#334155' }}>
            <input type="checkbox" checked={productForm.is_active} onChange={(e) => setProductForm({ ...productForm, is_active: e.target.checked })} />
            Active
          </label>

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setProductModal(false)} disabled={productSaving}>Cancel</Button>
            <Button variant="success" onClick={saveProduct} disabled={productSaving}>
              {productSaving ? 'Saving…' : (editingProduct ? 'Save Changes' : 'Create Product')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* PAYMENT METHOD MODAL */}
      <Modal isOpen={methodModal} onClose={() => setMethodModal(false)} title={editingMethod ? 'Edit Payment Method' : 'Create Payment Method'} maxWidth="500px">
        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>Provider name *</label>
          <Input
            value={methodForm.provider_name}
            onChange={(e) => setMethodForm({ ...methodForm, provider_name: e.target.value })}
            placeholder="e.g. EVC Plus / Zaad / eDahab"
          />

          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>Account name</label>
          <Input
            value={methodForm.account_name}
            onChange={(e) => setMethodForm({ ...methodForm, account_name: e.target.value })}
            placeholder="Account holder name"
          />

          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>Account number *</label>
          <Input
            value={methodForm.account_number}
            onChange={(e) => setMethodForm({ ...methodForm, account_number: e.target.value })}
            placeholder="Phone / account number"
          />

          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px', marginTop: '10px' }}>Instructions</label>
          <textarea
            value={methodForm.instructions}
            onChange={(e) => setMethodForm({ ...methodForm, instructions: e.target.value })}
            placeholder="Steps the user should follow in the payment app"
            style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', minHeight: '80px', fontFamily: 'inherit', fontSize: '14px', boxSizing: 'border-box', marginBottom: '10px' }}
          />

          <div style={{ display: 'flex', gap: '15px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>Sort order</label>
              <Input
                type="number"
                value={methodForm.sort_order}
                onChange={(e) => setMethodForm({ ...methodForm, sort_order: e.target.value })}
              />
            </div>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: '600', color: '#334155' }}>
                <input type="checkbox" checked={methodForm.is_active} onChange={(e) => setMethodForm({ ...methodForm, is_active: e.target.checked })} />
                Active
              </label>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '15px' }}>
            <Button variant="secondary" onClick={() => setMethodModal(false)} disabled={methodSaving}>Cancel</Button>
            <Button variant="success" onClick={saveMethod} disabled={methodSaving}>
              {methodSaving ? 'Saving…' : (editingMethod ? 'Save Changes' : 'Create Method')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}