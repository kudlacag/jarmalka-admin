import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Card, Button, Input, Modal, TableWrap } from '../components/ui';
import { can } from '../lib/roles';
import { explainError } from '../lib/errors';
import { formatDateTimeMog } from '../lib/format';
import { toast } from '../components/Toast';

const EMPTY_FORM = {
  title: '',
  subtitle: '',
  image_url: '',
  action_type: 'none',
  action_value: '',
  interval_minutes: 10,
  priority: 0,
  starts_at: '',
  ends_at: '',
  is_active: true,
  placement: 'index'
};

function toLocalInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInput(local) {
  if (!local) return null;
  const d = new Date(local);
  if (isNaN(d.getTime())) return null;
  return d.toISOString();
}

export default function BannersPage({ effectiveRole }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const canEdit = can(effectiveRole, 'edit_banners');

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true); setError(null);
    const { data, error: err } = await supabase
      .from('custom_banners')
      .select('*')
      .order('priority', { ascending: false })
      .order('created_at', { ascending: false });
    if (err) { setError(explainError(err)); setRows([]); }
    else setRows(data || []);
    setLoading(false);
  }

  function openNew() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(row) {
    setEditing(row);
    setForm({
      title: row.title || '',
      subtitle: row.subtitle || '',
      image_url: row.image_url || '',
      action_type: row.action_type || 'none',
      action_value: row.action_value || '',
      interval_minutes: row.interval_minutes ?? 10,
      priority: row.priority ?? 0,
      starts_at: toLocalInput(row.starts_at),
      ends_at: toLocalInput(row.ends_at),
      is_active: row.is_active ?? true,
      placement: row.placement || 'index',
    });
    setModalOpen(true);
  }

  async function handleUpload(file) {
    if (!file) return;
    setUploading(true);
    const ext = file.name.split('.').pop() || 'png';
    const path = `banners/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: err } = await supabase.storage.from('custom-banners').upload(path, file, { upsert: false });
    setUploading(false);
    if (err) { toast(explainError(err), 'error'); return; }
    const { data: { publicUrl } } = supabase.storage.from('custom-banners').getPublicUrl(path);
    setForm((f) => ({ ...f, image_url: publicUrl }));
    toast('Image uploaded.', 'success');
  }

  async function submit() {
    if (!form.title.trim()) { toast('Title is required.', 'error'); return; }
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      subtitle: form.subtitle.trim() || null,
      image_url: form.image_url.trim() || null,
      action_type: form.action_type,
      action_value: form.action_type === 'none' ? null : (form.action_value.trim() || null),
      interval_minutes: parseInt(form.interval_minutes, 10) || 10,
      priority: parseInt(form.priority, 10) || 0,
      starts_at: fromLocalInput(form.starts_at),
      ends_at: fromLocalInput(form.ends_at),
      is_active: !!form.is_active,
      placement: form.placement
    };
    let res;
    if (editing) {
      res = await supabase.from('custom_banners').update(payload).eq('id', editing.id);
    } else {
      res = await supabase.from('custom_banners').insert(payload);
    }
    setSaving(false);
    if (res.error) { toast(explainError(res.error), 'error'); return; }
    toast(editing ? 'Banner updated.' : 'Banner created.', 'success');
    setModalOpen(false);
    load();
  }

  async function toggleActive(row) {
    const { error: err } = await supabase.from('custom_banners').update({ is_active: !row.is_active }).eq('id', row.id);
    if (err) { toast(explainError(err), 'error'); return; }
    load();
  }

  async function remove(row) {
    if (!window.confirm(`Delete banner "${row.title}"?`)) return;
    const { error: err } = await supabase.from('custom_banners').delete().eq('id', row.id);
    if (err) { toast(explainError(err), 'error'); return; }
    toast('Banner deleted.', 'success');
    load();
  }

  return (
    <div style={{ maxWidth: '1300px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '24px', color: '#0F172A' }}>Custom Banners</h2>
          <p style={{ margin: '5px 0 0', color: '#64748B', fontSize: '14px' }}>In-house banners displayed inside the app. Independent of AdMob.</p>
        </div>
        {canEdit && <Button onClick={openNew}>+ Create Banner</Button>}
      </div>

      {error && <Card style={{ backgroundColor: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', marginBottom: '20px' }}>{error}</Card>}

      <Card>
        {loading ? (
          <p style={{ textAlign: 'center', color: '#64748B', padding: '40px' }}>Loading…</p>
        ) : rows.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#94A3B8', padding: '40px' }}>No banners yet.</p>
        ) : (
          <TableWrap>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1000px' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #F1F5F9', textAlign: 'left' }}>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Preview</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Title</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Action</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Interval</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Priority</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Window</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Active</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B', textAlign: 'right' }}>Actions</th>
                <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Placement</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '12px' }}>
                      {r.image_url ? (
                        <img src={r.image_url} alt="" style={{ width: '80px', height: '48px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #E2E8F0' }} />
                      ) : (
                        <div style={{ width: '80px', height: '48px', borderRadius: '8px', backgroundColor: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', color: '#94A3B8' }}>no img</div>
                      )}
                    </td>
                    <td style={{ padding: '12px', fontSize: '13px' }}>
                      <div style={{ fontWeight: '700', color: '#1E293B' }}>{r.title}</div>
                      {r.subtitle && <div style={{ fontSize: '11px', color: '#64748B' }}>{r.subtitle}</div>}
                    </td>
                    <td style={{ padding: '12px', fontSize: '12px', color: '#64748B' }}>
                      {r.action_type}
                      {r.action_value && <div style={{ fontSize: '11px', color: '#94A3B8', wordBreak: 'break-all' }}>{r.action_value}</div>}
                    </td>
                    <td style={{ padding: '12px', fontSize: '12px' }}>
                      <span style={{ backgroundColor: '#EEF2FF', color: '#4338CA', padding: '3px 9px', borderRadius: '12px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase' }}>
                        {r.placement || 'index'}
                      </span>
                    </td>
                    <td style={{ padding: '12px', fontSize: '12px' }}>{r.interval_minutes}m</td>
                    <td style={{ padding: '12px', fontSize: '12px' }}>{r.priority}</td>
                    <td style={{ padding: '12px', fontSize: '11px', color: '#64748B' }}>
                      {r.starts_at ? formatDateTimeMog(r.starts_at) : '—'} → {r.ends_at ? formatDateTimeMog(r.ends_at) : '∞'}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span style={{ backgroundColor: r.is_active ? '#DCFCE7' : '#F1F5F9', color: r.is_active ? '#16A34A' : '#64748B', padding: '3px 9px', borderRadius: '12px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase' }}>
                        {r.is_active ? 'active' : 'paused'}
                      </span>
                    </td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      {canEdit && (
                        <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                          <Button variant="secondary" onClick={() => toggleActive(r)} style={{ padding: '6px 10px', fontSize: '12px' }}>
                            {r.is_active ? 'Pause' : 'Activate'}
                          </Button>
                          <Button variant="secondary" onClick={() => openEdit(r)} style={{ padding: '6px 10px', fontSize: '12px' }}>Edit</Button>
                          <Button variant="danger" onClick={() => remove(r)} style={{ padding: '6px 10px', fontSize: '12px' }}>Delete</Button>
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

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Banner' : 'Create Banner'} maxWidth="700px">
        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>Title *</label>
          <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Short title shown on the banner" />

          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>Subtitle</label>
          <Input value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} placeholder="Optional second line" />

          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px', marginTop: '10px' }}>Image</label>
          {form.image_url && (
            <div style={{ marginBottom: '10px' }}>
              <img src={form.image_url} alt="" style={{ maxWidth: '100%', maxHeight: '120px', borderRadius: '8px', border: '1px solid #E2E8F0' }} />
            </div>
          )}
          <Input value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="Paste image URL or upload below" />
          <input
            type="file"
            accept="image/*"
            onChange={(e) => handleUpload(e.target.files?.[0])}
            disabled={uploading}
            style={{ marginBottom: '10px', width: '100%', fontSize: '13px' }}
          />
          {uploading && <p style={{ fontSize: '12px', color: '#6366F1', margin: 0 }}>Uploading…</p>}

          <div style={{ display: 'flex', gap: '15px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>Action type</label>
              <select
                value={form.action_type}
                onChange={(e) => setForm({ ...form, action_type: e.target.value })}
                style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', boxSizing: 'border-box' }}
              >
                <option value="none">None</option>
                <option value="internal">Internal (in-app route)</option>
                <option value="external">External (URL)</option>
              </select>
            </div> 
            {form.action_type !== 'none' && (
              <div style={{ flex: 2 }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                  {form.action_type === 'external' ? 'URL' : 'Route value'}
                </label>
           <Input
  value={form.action_value}
  onChange={(e) => setForm({ ...form, action_value: e.target.value })}
  placeholder={
    form.action_type === 'external'
      ? 'https://example.com'
      : '/lessons/a2  or  /lesson/a2-01-al  or  /article/123  or  /access-request?level=a2'
  }
/>
{form.action_type === 'internal' && (
  <p style={{ fontSize: '11px', color: '#94A3B8', margin: '4px 0 0', lineHeight: 1.5 }}>
    Valid routes:{' '}
    <code>/lessons/a1</code>, <code>/lessons/a2</code>, <code>/lesson/&lt;id&gt;</code>,{' '}
    <code>/article/&lt;id&gt;</code>, <code>/access-request?level=a2</code>,{' '}
    <code>/shop</code>, <code>/(tabs)/learn</code>. Unknown routes are ignored safely in the app.
  </p>
)}
              </div>
            )}
          </div>

                    <div style={{ marginTop: '10px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>Placement (where the banner shows)</label>
            <select
              value={form.placement}
              onChange={(e) => setForm({ ...form, placement: e.target.value })}
              style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', boxSizing: 'border-box' }}
            >
              <option value="index">News / Info tab</option>
              <option value="learn">Learn tab</option>
              <option value="all">Both (News + Learn)</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: '15px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px', marginTop: '10px' }}>Interval (minutes)</label>
              <Input type="number" min={1} value={form.interval_minutes} onChange={(e) => setForm({ ...form, interval_minutes: e.target.value })} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px', marginTop: '10px' }}>Priority (higher = first)</label>
              <Input type="number" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '15px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px', marginTop: '10px' }}>Starts at</label>
              <Input type="datetime-local" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px', marginTop: '10px' }}>Ends at</label>
              <Input type="datetime-local" value={form.ends_at} onChange={(e) => setForm({ ...form, ends_at: e.target.value })} />
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '15px', marginBottom: '15px', fontSize: '14px', fontWeight: '600', color: '#334155' }}>
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
            Active (visible in app)
          </label>

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</Button>
            <Button variant="success" onClick={submit} disabled={saving || uploading}>
              {saving ? 'Saving…' : (editing ? 'Save Changes' : 'Create Banner')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}