import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Card, Button, Input, Modal, TableWrap, Pagination } from '../components/ui';
import { can } from '../lib/roles';
import { explainError } from '../lib/errors';
import { formatDateMog, daysUntil } from '../lib/format';
import { toast } from '../components/Toast';

export default function EntitlementsPage({ effectiveRole }) {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 30;

  const [grantModal, setGrantModal] = useState(false);
  const [grantForm, setGrantForm] = useState({ email: '', level: 'a2', months: 6, notes: '' });
  const [grantBusy, setGrantBusy] = useState(false);

  const [revokeModal, setRevokeModal] = useState(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [revokeBusy, setRevokeBusy] = useState(false);

  const canGrant = can(effectiveRole, 'grant_entitlement');
  const canRevoke = can(effectiveRole, 'revoke_entitlement');

  useEffect(() => { load(); }, [statusFilter, levelFilter, page]);

  async function load() {
    setLoading(true); setError(null);
    const { data, error: err } = await supabase.rpc('admin_list_entitlements', {
      p_status: statusFilter || null,
      p_level: levelFilter || null,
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

  async function submitGrant() {
    setGrantBusy(true);
    const { error: err } = await supabase.rpc('grant_entitlement_by_email', {
      p_email: grantForm.email.trim(),
      p_level: grantForm.level,
      p_months: parseInt(grantForm.months, 10),
      p_notes: grantForm.notes.trim() || null,
    });
    setGrantBusy(false);
    if (err) { toast(explainError(err), 'error'); return; }
    toast('Entitlement granted.', 'success');
    setGrantModal(false);
    setGrantForm({ email: '', level: 'a2', months: 6, notes: '' });
    load();
  }

  async function submitRevoke() {
    if (!revokeModal) return;
    setRevokeBusy(true);
    const { error: err } = await supabase.rpc('revoke_entitlement', {
      p_entitlement_id: revokeModal.id,
      p_reason: revokeReason.trim() || null,
    });
    setRevokeBusy(false);
    if (err) { toast(explainError(err), 'error'); return; }
    toast('Entitlement revoked.', 'success');
    setRevokeModal(null);
    setRevokeReason('');
    load();
  }

  return (
    <div style={{ maxWidth: '1300px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '24px', color: '#0F172A' }}>Entitlements</h2>
          <p style={{ margin: '5px 0 0', color: '#64748B', fontSize: '14px' }}>A2 / B1 access across all users. Total: <b>{total}</b></p>
        </div>
        {canGrant && (
          <Button onClick={() => setGrantModal(true)}>+ Grant by email</Button>
        )}
      </div>

      {error && <Card style={{ backgroundColor: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', marginBottom: '20px' }}>{error}</Card>}

      <Card style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ minWidth: '150px' }}>
            <label style={{ fontSize: '12px', color: '#64748B', display: 'block', marginBottom: '4px' }}>Status</label>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC' }}
            >
              <option value="">All</option>
              <option value="active">Active</option>
              <option value="expired">Expired</option>
              <option value="revoked">Revoked</option>
            </select>
          </div>
          <div style={{ minWidth: '150px' }}>
            <label style={{ fontSize: '12px', color: '#64748B', display: 'block', marginBottom: '4px' }}>Level</label>
            <select
              value={levelFilter}
              onChange={(e) => { setLevelFilter(e.target.value); setPage(1); }}
              style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC' }}
            >
              <option value="">All</option>
              <option value="a2">A2</option>
              <option value="b1">B1</option>
            </select>
          </div>
        </div>
      </Card>

      <Card>
        {loading ? (
          <p style={{ textAlign: 'center', color: '#64748B', padding: '40px' }}>Loading…</p>
        ) : rows.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#94A3B8', padding: '40px' }}>No entitlements match these filters.</p>
        ) : (
          <TableWrap>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1100px' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #F1F5F9', textAlign: 'left' }}>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Email</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Level</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Status</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Valid Until</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Source</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Notes</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const days = daysUntil(r.valid_until);
                  const statusColors = {
                    active: { bg: '#DCFCE7', text: '#16A34A' },
                    expired: { bg: '#F1F5F9', text: '#64748B' },
                    revoked: { bg: '#FEE2E2', text: '#991B1B' },
                  };
                  const sc = statusColors[r.status] || statusColors.expired;
                  return (
                    <tr key={r.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '12px', fontSize: '13px', fontWeight: '600', wordBreak: 'break-all' }}>{r.email || r.user_id}</td>
                      <td style={{ padding: '12px' }}>
                        <span style={{ backgroundColor: '#E0F2FE', color: '#0284C7', padding: '3px 9px', borderRadius: '12px', fontSize: '11px', fontWeight: '800' }}>
                          {String(r.level).toUpperCase()}
                        </span>
                      </td>
                      <td style={{ padding: '12px' }}>
                        <span style={{ backgroundColor: sc.bg, color: sc.text, padding: '3px 9px', borderRadius: '12px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase' }}>
                          {r.status}
                        </span>
                      </td>
                      <td style={{ padding: '12px', fontSize: '13px' }}>
                        {formatDateMog(r.valid_until)}
                        {r.status === 'active' && days !== null && days >= 0 && (
                          <span style={{ marginLeft: '6px', fontSize: '11px', color: days < 7 ? '#F59E0B' : '#64748B' }}>
                            ({days}d)
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '12px', fontSize: '12px', color: '#64748B' }}>{r.source}</td>
                      <td style={{ padding: '12px', fontSize: '12px', color: '#475569', maxWidth: '200px', wordBreak: 'break-word' }}>{r.notes || '—'}</td>
                      <td style={{ padding: '12px', textAlign: 'right' }}>
                        {canRevoke && r.status === 'active' && (
                          <Button
                            variant="danger"
                            onClick={() => { setRevokeModal(r); setRevokeReason(''); }}
                            style={{ padding: '6px 12px', fontSize: '12px' }}
                          >
                            Revoke
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        )}
        <Pagination currentPage={page} totalItems={total} itemsPerPage={perPage} onPageChange={setPage} />
      </Card>

      {/* Grant Modal */}
      <Modal isOpen={grantModal} onClose={() => setGrantModal(false)} title="Grant Entitlement by Email" maxWidth="500px">
        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>Email</label>
          <Input
            type="email"
            value={grantForm.email}
            onChange={(e) => setGrantForm({ ...grantForm, email: e.target.value })}
            placeholder="user@example.com"
          />

          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px', marginTop: '10px' }}>Level</label>
          <select
            value={grantForm.level}
            onChange={(e) => setGrantForm({ ...grantForm, level: e.target.value })}
            style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', marginBottom: '10px', boxSizing: 'border-box' }}
          >
            <option value="a2">A2</option>
            <option value="b1">B1</option>
          </select>

          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>Duration (months)</label>
          <Input
            type="number"
            min={1}
            max={24}
            value={grantForm.months}
            onChange={(e) => setGrantForm({ ...grantForm, months: e.target.value })}
          />

          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px', marginTop: '10px' }}>Note (optional)</label>
          <textarea
            value={grantForm.notes}
            onChange={(e) => setGrantForm({ ...grantForm, notes: e.target.value })}
            placeholder="e.g. Manual grant for testing."
            style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', minHeight: '80px', fontFamily: 'inherit', fontSize: '14px', boxSizing: 'border-box', marginBottom: '15px' }}
          />

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setGrantModal(false)} disabled={grantBusy}>Cancel</Button>
            <Button variant="success" onClick={submitGrant} disabled={grantBusy || !grantForm.email.trim()}>
              {grantBusy ? 'Granting…' : 'Grant'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Revoke Modal */}
      <Modal isOpen={!!revokeModal} onClose={() => setRevokeModal(null)} title="Revoke Entitlement" maxWidth="500px">
        {revokeModal && (
          <div>
            <p style={{ marginTop: 0, fontSize: '14px', color: '#475569' }}>
              Revoke <b>{String(revokeModal.level).toUpperCase()}</b> for <b>{revokeModal.email || revokeModal.user_id}</b>?
              <br />
              <span style={{ fontSize: '13px', color: '#64748B' }}>Valid until: {formatDateMog(revokeModal.valid_until)}</span>
            </p>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>Reason (optional)</label>
            <textarea
              value={revokeReason}
              onChange={(e) => setRevokeReason(e.target.value)}
              placeholder="e.g. Refund requested, duplicate grant."
              style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', minHeight: '80px', fontFamily: 'inherit', fontSize: '14px', boxSizing: 'border-box', marginBottom: '15px' }}
            />
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <Button variant="secondary" onClick={() => setRevokeModal(null)} disabled={revokeBusy}>Cancel</Button>
              <Button variant="danger" onClick={submitRevoke} disabled={revokeBusy}>
                {revokeBusy ? 'Revoking…' : 'Revoke'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}