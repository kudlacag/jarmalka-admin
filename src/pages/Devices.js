import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Card, Button, Input, TableWrap, Pagination } from '../components/ui';
import { can } from '../lib/roles';
import { explainError } from '../lib/errors';
import { formatDateTimeMog } from '../lib/format';
import { toast } from '../components/Toast';

export default function DevicesPage({ effectiveRole }) {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [activeOnly, setActiveOnly] = useState(false);
  const [page, setPage] = useState(1);
  const perPage = 30;

  const canRemove = can(effectiveRole, 'remove_device');

  useEffect(() => { load(); }, [search, activeOnly, page]);

  async function load() {
    setLoading(true); setError(null);
    const { data, error: err } = await supabase.rpc('admin_list_devices', {
      p_query: search.trim() || null,
      p_active_only: activeOnly,
      p_limit: perPage,
      p_offset: (page - 1) * perPage,
    });
    if (err) { setError(explainError(err)); setRows([]); setTotal(0); }
    else {
      const list = data || [];
      setRows(list);
      setTotal(list[0]?.total_count ? Number(list[0].total_count) : 0);
    }
    setLoading(false);
  }

  async function removeDevice(row) {
    if (!window.confirm(`Remove device "${row.device_name || row.device_id}" for ${row.email || row.user_id}?`)) return;
    const { error: err } = await supabase.from('user_devices').delete().eq('id', row.id);
    if (err) { toast(explainError(err), 'error'); return; }
    toast('Device removed.', 'success');
    load();
  }

  return (
    <div style={{ maxWidth: '1300px', margin: '0 auto' }}>
      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ margin: 0, fontSize: '24px', color: '#0F172A' }}>Devices</h2>
        <p style={{ margin: '5px 0 0', color: '#64748B', fontSize: '14px' }}>Registered devices per user. Total: <b>{total}</b></p>
      </div>

      {error && <Card style={{ backgroundColor: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', marginBottom: '20px' }}>{error}</Card>}

      <Card style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: 1, minWidth: '250px' }}>
            <Input
              placeholder="🔍 Search by email or device name..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              style={{ marginBottom: 0 }}
            />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: '600', color: '#334155' }}>
            <input
              type="checkbox"
              checked={activeOnly}
              onChange={(e) => { setActiveOnly(e.target.checked); setPage(1); }}
            />
            Active only
          </label>
        </div>
      </Card>

      <Card>
        {loading ? (
          <p style={{ textAlign: 'center', color: '#64748B', padding: '40px' }}>Loading…</p>
        ) : rows.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#94A3B8', padding: '40px' }}>No devices found.</p>
        ) : (
          <TableWrap>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1000px' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #F1F5F9', textAlign: 'left' }}>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Email</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Device</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Platform</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Status</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Last Seen</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '12px', fontSize: '13px', fontWeight: '600', wordBreak: 'break-all' }}>{r.email || r.user_id}</td>
                    <td style={{ padding: '12px', fontSize: '13px' }}>
                      <div style={{ fontWeight: '600', color: '#1E293B' }}>{r.device_name || '—'}</div>
                      <div style={{ fontSize: '11px', color: '#94A3B8', wordBreak: 'break-all' }}>{r.device_id}</div>
                    </td>
                    <td style={{ padding: '12px', fontSize: '12px', color: '#64748B' }}>{r.platform || '—'}</td>
                    <td style={{ padding: '12px' }}>
                      <span style={{ backgroundColor: r.is_active ? '#DCFCE7' : '#F1F5F9', color: r.is_active ? '#16A34A' : '#64748B', padding: '3px 9px', borderRadius: '12px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase' }}>
                        {r.is_active ? 'active' : 'revoked'}
                      </span>
                    </td>
                    <td style={{ padding: '12px', fontSize: '12px', color: '#64748B' }}>
                      {r.last_seen_at ? formatDateTimeMog(r.last_seen_at) : '—'}
                    </td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      {canRemove && (
                        <Button variant="danger" onClick={() => removeDevice(r)} style={{ padding: '6px 12px', fontSize: '12px' }}>
                          Remove
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
        <Pagination currentPage={page} totalItems={total} itemsPerPage={perPage} onPageChange={setPage} />
      </Card>
    </div>
  );
}