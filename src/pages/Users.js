import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Card, Button, Input, TableWrap, Pagination } from '../components/ui';
import { can, ROLE_OPTIONS, ROLE_LABELS } from '../lib/roles';
import { explainError } from '../lib/errors';
import { formatDateMog } from '../lib/format';
import { toast } from '../components/Toast';

function flagEmoji(code) {
  if (!code || code.length !== 2) return '🌐';
  const up = code.toUpperCase();
  if (!/^[A-Z]{2}$/.test(up)) return '🌐';
  return String.fromCodePoint(
    ...[...up].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)
  );
}

export default function UsersPage({ effectiveRole }) {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editingCountry, setEditingCountry] = useState(null);
  const [countryDraft, setCountryDraft] = useState('');
  const perPage = 20;

  const canChangeRole = can(effectiveRole, 'change_role');
  const canChangePremium = canChangeRole;
  const canChangeCountry = canChangeRole;

  useEffect(() => { load(); }, [search, page]);

  async function load() {
    setLoading(true); setError(null);
    const { data, error: err } = await supabase.rpc('admin_search_users', {
      p_query: search.trim() || null,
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

  async function updateRole(userId, role) {
    const { error: err } = await supabase.from('user_stats').update({ role }).eq('user_id', userId);
    if (err) { toast(explainError(err), 'error'); return; }
    toast('Role updated.', 'success');
    load();
  }

  async function togglePremium(userId, current) {
    const { error: err } = await supabase.from('user_stats').update({ is_premium: !current }).eq('user_id', userId);
    if (err) { toast(explainError(err), 'error'); return; }
    toast(current ? 'Premium revoked.' : 'Premium granted.', 'success');
    load();
  }

  function startEditCountry(u) {
    if (!canChangeCountry) return;
    setEditingCountry(u.user_id);
    setCountryDraft((u.country_code || '').toUpperCase());
  }

  function cancelEditCountry() {
    setEditingCountry(null);
    setCountryDraft('');
  }

  async function saveCountry(userId) {
    const clean = (countryDraft || '').trim().toUpperCase();
    if (clean && !/^[A-Z]{2}$/.test(clean)) {
      toast('Use a 2-letter country code (e.g., US, DE), or leave empty.', 'error');
      return;
    }
    const { error: err } = await supabase.rpc('admin_set_user_country', {
      p_user_id: userId,
      p_country_code: clean || null,
    });
    if (err) { toast(explainError(err), 'error'); return; }
    toast(clean ? `Country set to ${clean}.` : 'Country cleared.', 'success');
    cancelEditCountry();
    load();
  }

  return (
    <div style={{ maxWidth: '1300px', margin: '0 auto' }}>
      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ margin: 0, fontSize: '24px', color: '#0F172A' }}>User Management</h2>
        <p style={{ margin: '5px 0 0', color: '#64748B', fontSize: '14px' }}>
          Total users: <b>{total}</b>
        </p>
      </div>

      {error && <Card style={{ backgroundColor: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', marginBottom: '20px' }}>{error}</Card>}

      <Card>
        <div style={{ marginBottom: '20px', maxWidth: '400px' }}>
          <Input
            placeholder="🔍 Search by email..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            style={{ marginBottom: 0 }}
          />
        </div>
        {loading ? (
          <p style={{ textAlign: 'center', color: '#64748B', padding: '40px' }}>Loading…</p>
        ) : rows.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#94A3B8', padding: '40px' }}>No users found.</p>
        ) : (
          <TableWrap>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1200px' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #F1F5F9', textAlign: 'left' }}>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Email</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Role</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Premium</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Country</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>XP</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Entitlement</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Devices</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Last Active</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((u) => {
                  const editing = editingCountry === u.user_id;
                  return (
                    <tr key={u.user_id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '12px', fontSize: '13px', fontWeight: '600', wordBreak: 'break-all' }}>{u.email}</td>
                      <td style={{ padding: '12px' }}>
                        <select
                          value={u.role || 'user'}
                          disabled={!canChangeRole}
                          onChange={(e) => updateRole(u.user_id, e.target.value)}
                          style={{ padding: '6px', borderRadius: '6px', border: '1px solid #E2E8F0', fontSize: '12px', opacity: canChangeRole ? 1 : 0.6 }}
                        >
                          {ROLE_OPTIONS.map((opt) => <option key={opt} value={opt}>{ROLE_LABELS[opt]}</option>)}
                        </select>
                      </td>
                      <td style={{ padding: '12px' }}>
                        <Button
                          variant={u.is_premium ? 'danger' : 'success'}
                          disabled={!canChangePremium}
                          onClick={() => togglePremium(u.user_id, u.is_premium)}
                          style={{ padding: '4px 10px', fontSize: '11px', opacity: canChangePremium ? 1 : 0.6 }}
                        >
                          {u.is_premium ? 'Revoke' : 'Grant'}
                        </Button>
                      </td>
                      <td style={{ padding: '12px' }}>
                        {editing ? (
                          <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                            <input
                              type="text"
                              value={countryDraft}
                              onChange={(e) => setCountryDraft(e.target.value.toUpperCase().slice(0, 2))}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') saveCountry(u.user_id);
                                if (e.key === 'Escape') cancelEditCountry();
                              }}
                              autoFocus
                              placeholder="US"
                              style={{ width: '50px', padding: '4px 6px', borderRadius: '6px', border: '1px solid #E2E8F0', fontSize: '12px', textAlign: 'center', textTransform: 'uppercase' }}
                            />
                            <Button
                              variant="success"
                              onClick={() => saveCountry(u.user_id)}
                              style={{ padding: '4px 8px', fontSize: '11px' }}
                            >
                              ✓
                            </Button>
                            <Button
                              variant="danger"
                              onClick={cancelEditCountry}
                              style={{ padding: '4px 8px', fontSize: '11px' }}
                            >
                              ✕
                            </Button>
                          </div>
                        ) : (
                          <div
                            onClick={() => startEditCountry(u)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              fontSize: '13px',
                              cursor: canChangeCountry ? 'pointer' : 'default',
                              padding: '4px 8px',
                              borderRadius: '6px',
                              border: canChangeCountry ? '1px dashed #E2E8F0' : '1px solid transparent',
                              opacity: canChangeCountry ? 1 : 0.7,
                            }}
                            title={canChangeCountry ? 'Click to edit country' : undefined}
                          >
                            <span style={{ fontSize: '16px', lineHeight: 1 }}>{flagEmoji(u.country_code)}</span>
                            <span style={{ fontWeight: '600' }}>
                              {u.country_code ? String(u.country_code).toUpperCase() : '—'}
                            </span>
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '12px', fontSize: '13px', fontWeight: '700', color: '#6366F1' }}>{u.total_xp || 0}</td>
                      <td style={{ padding: '12px', fontSize: '13px' }}>
                        {u.active_entitlement_level ? (
                          <div>
                            <span style={{ backgroundColor: '#DCFCE7', color: '#16A34A', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: '800' }}>
                              {String(u.active_entitlement_level).toUpperCase()}
                            </span>
                            <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>
                              until {formatDateMog(u.active_entitlement_valid_until)}
                            </div>
                          </div>
                        ) : (
                          <span style={{ color: '#94A3B8', fontSize: '12px' }}>—</span>
                        )}
                      </td>
                      <td style={{ padding: '12px', fontSize: '13px' }}>{u.active_device_count || 0}</td>
                      <td style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>
                        {u.last_active_date ? formatDateMog(u.last_active_date) : 'Never'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        )}
        <Pagination
          currentPage={page}
          totalItems={total}
          itemsPerPage={perPage}
          onPageChange={setPage}
        />
        {!canChangeRole && (
          <p style={{ fontSize: '12px', color: '#94A3B8', marginTop: '15px', textAlign: 'center' }}>
            Only super admin can change roles, premium status, or country.
          </p>
        )}
      </Card>
    </div>
  );
}