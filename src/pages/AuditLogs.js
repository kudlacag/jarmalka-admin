import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Card, Input, TableWrap, Pagination } from '../components/ui';
import { explainError } from '../lib/errors';
import { formatDateTimeMog } from '../lib/format';

const TARGET_TABLES = [
  'custom_banners',
  'app_settings',
  'products',
  'payment_methods',
  'lessons',
  'vocabulary',
  'activities',
  'exercises',
  'articles',
  'user_devices',
  'access_requests',
  'entitlements',
];

export default function AuditLogsPage() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [filters, setFilters] = useState({ action: '', actor: '', table: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const perPage = 50;

  useEffect(() => { load(); }, [filters, page]);

  function setFilter(k, v) {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(1);
  }

  async function load() {
    setLoading(true); setError(null);
    const from = (page - 1) * perPage;
    const to = from + perPage - 1;

    let q = supabase.from('audit_logs').select('*', { count: 'exact' });
    if (filters.action) q = q.ilike('action', `%${filters.action}%`);
    if (filters.actor) q = q.ilike('actor_email', `%${filters.actor}%`);
    if (filters.table) q = q.eq('target_table', filters.table);
    if (filters.from) q = q.gte('created_at', filters.from);
    if (filters.to) q = q.lte('created_at', filters.to + 'T23:59:59');
    q = q.order('created_at', { ascending: false }).range(from, to);

    const { data, count, error: err } = await q;
    if (err) { setError(explainError(err)); setRows([]); setTotal(0); }
    else { setRows(data || []); setTotal(count || 0); }
    setLoading(false);
  }

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ margin: 0, fontSize: '24px', color: '#0F172A' }}>Audit Logs</h2>
        <p style={{ margin: '5px 0 0', color: '#64748B', fontSize: '14px' }}>Every admin action and trigger-driven change. Total: <b>{total}</b></p>
      </div>

      {error && <Card style={{ backgroundColor: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', marginBottom: '20px' }}>{error}</Card>}

      <Card style={{ marginBottom: '20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '15px' }}>
          <div>
            <label style={{ fontSize: '12px', color: '#64748B', display: 'block', marginBottom: '4px' }}>Action</label>
            <Input value={filters.action} onChange={(e) => setFilter('action', e.target.value)} placeholder="create, update, grant_entitlement…" style={{ marginBottom: 0 }} />
          </div>
          <div>
            <label style={{ fontSize: '12px', color: '#64748B', display: 'block', marginBottom: '4px' }}>Actor email</label>
            <Input value={filters.actor} onChange={(e) => setFilter('actor', e.target.value)} placeholder="user@example.com" style={{ marginBottom: 0 }} />
          </div>
          <div>
            <label style={{ fontSize: '12px', color: '#64748B', display: 'block', marginBottom: '4px' }}>Target table</label>
            <select
              value={filters.table}
              onChange={(e) => setFilter('table', e.target.value)}
              style={{ width: '100%', padding: '12px 16px', borderRadius: '10px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', fontSize: '14px', boxSizing: 'border-box' }}
            >
              <option value="">All</option>
              {TARGET_TABLES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize: '12px', color: '#64748B', display: 'block', marginBottom: '4px' }}>From</label>
            <Input type="date" value={filters.from} onChange={(e) => setFilter('from', e.target.value)} style={{ marginBottom: 0 }} />
          </div>
          <div>
            <label style={{ fontSize: '12px', color: '#64748B', display: 'block', marginBottom: '4px' }}>To</label>
            <Input type="date" value={filters.to} onChange={(e) => setFilter('to', e.target.value)} style={{ marginBottom: 0 }} />
          </div>
        </div>
      </Card>

      <Card>
        {loading ? (
          <p style={{ textAlign: 'center', color: '#64748B', padding: '40px' }}>Loading…</p>
        ) : rows.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#94A3B8', padding: '40px' }}>No audit entries match these filters.</p>
        ) : (
          <TableWrap>
                        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '760px' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #F1F5F9', textAlign: 'left' }}>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>When</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Actor</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Action</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Target</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Details</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} style={{ borderBottom: '1px solid #F1F5F9', verticalAlign: 'top' }}>
                                       <td style={{ padding: '12px', fontSize: '12px', color: '#64748B' }}>{formatDateTimeMog(r.created_at)}</td>
                    <td style={{ padding: '12px', fontSize: '12px', wordBreak: 'break-all' }}>{r.actor_email || <span style={{ color: '#94A3B8' }}>system</span>}</td>
                    <td style={{ padding: '12px' }}>
                      <span style={{ backgroundColor: '#EEF2FF', color: '#4338CA', padding: '3px 9px', borderRadius: '12px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase' }}>
                        {r.action}
                      </span>
                    </td>
                    <td style={{ padding: '12px', fontSize: '12px', color: '#475569' }}>
                      {r.target_table || '—'}
                      {r.target_id && <div style={{ fontSize: '11px', color: '#94A3B8', wordBreak: 'break-all' }}>{String(r.target_id)}</div>}
                    </td>
                    <td style={{ padding: '12px', fontSize: '12px' }}>
                      {r.details ? (
                        <details>
                          <summary style={{ cursor: 'pointer', color: '#6366F1', fontWeight: '600' }}>View</summary>
                                                   <pre style={{ margin: '8px 0 0 0', padding: '10px', backgroundColor: '#F8FAFC', borderRadius: '8px', fontSize: '11px', overflowX: 'auto', maxHeight: '240px', maxWidth: '320px' }}>
                            {JSON.stringify(r.details, null, 2)}
                          </pre>
                        </details>
                      ) : (
                        <span style={{ color: '#94A3B8' }}>—</span>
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