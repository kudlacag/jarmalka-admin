import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Card, Button, Modal, TableWrap, Pagination } from '../components/ui';
import { can } from '../lib/roles';
import { explainError } from '../lib/errors';
import { formatDateTimeMog, hoursAgo } from '../lib/format';
import { toast } from '../components/Toast';

export default function AccessRequestsPage({ effectiveRole }) {
  const [tab, setTab] = useState('pending');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const perPage = 20;

  const [proofModal, setProofModal] = useState(null);
  const [signedUrl, setSignedUrl] = useState(null);
  const [signedLoading, setSignedLoading] = useState(false);

  const [reviewModal, setReviewModal] = useState(null);
  const [reviewAction, setReviewAction] = useState(null);
  const [reviewNote, setReviewNote] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  useEffect(() => { load(); }, [tab]);
  useEffect(() => { setPage(1); }, [tab]);

  async function load() {
    setLoading(true); setError(null);
    let query;
    if (tab === 'pending') {
      query = supabase.from('v_pending_access_requests').select('*').order('created_at', { ascending: true });
    } else {
      query = supabase.from('access_requests').select('*').eq('status', tab).order('reviewed_at', { ascending: false });
    }
    const { data, error: err } = await query;
    if (err) { setError(explainError(err)); setRows([]); }
    else setRows(data || []);
    setLoading(false);
  }

  async function openProof(row) {
    setProofModal(row); setSignedUrl(null); setSignedLoading(true);
    const { data, error: err } = await supabase.storage.from('access-proofs').createSignedUrl(row.proof_path, 300);
    if (err) { toast(explainError(err), 'error'); setSignedLoading(false); }
    else { setSignedUrl(data.signedUrl); setSignedLoading(false); }
  }

  function openReview(row, action) {
    setReviewModal(row); setReviewAction(action); setReviewNote('');
  }

  async function submitReview() {
    if (!reviewModal || !reviewAction) return;
    setReviewBusy(true);
    const rpcName = reviewAction === 'approve' ? 'approve_access_request' : 'reject_access_request';
    const { error: err } = await supabase.rpc(rpcName, {
      p_request_id: reviewModal.id,
      p_admin_note: reviewNote.trim() || null,
    });
    setReviewBusy(false);
    if (err) { toast(explainError(err), 'error'); return; }
    toast(reviewAction === 'approve' ? 'Request approved. Entitlement granted at requested level.' : 'Request rejected.', 'success');
    setReviewModal(null);
    load();
  }

  const canReview = can(effectiveRole, 'approve_request');
  const paginated = rows.slice((page - 1) * perPage, page * perPage);

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '24px', color: '#0F172A' }}>Codsiyada — Access Requests</h2>
          <p style={{ margin: '5px 0 0', color: '#64748B', fontSize: '14px' }}>Review manual access requests with proof screenshots.</p>
        </div>
        <div style={{ display: 'flex', gap: '6px', background: '#F1F5F9', padding: '6px', borderRadius: '12px', width: 'fit-content' }}>
          {['pending', 'approved', 'rejected'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                padding: '8px 16px', borderRadius: '8px', border: 'none', fontWeight: 'bold', cursor: 'pointer',
                backgroundColor: tab === t ? '#FFF' : 'transparent',
                boxShadow: tab === t ? '0 2px 10px rgba(0,0,0,0.05)' : 'none',
                color: tab === t ? '#0F172A' : '#64748B', fontSize: '14px', textTransform: 'capitalize',
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {error && <Card style={{ backgroundColor: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', marginBottom: '20px' }}>{error}</Card>}

      <Card>
        {loading ? (
          <p style={{ textAlign: 'center', color: '#64748B', padding: '40px' }}>Loading…</p>
        ) : paginated.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#94A3B8', padding: '40px' }}>No {tab} requests.</p>
        ) : (
          <TableWrap>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #F1F5F9', textAlign: 'left' }}>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Email</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Level</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Submitted</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Note</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Proof</th>
                  <th style={{ padding: '12px', fontSize: '13px', color: '#64748B', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((r) => (
                  <tr key={r.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '12px', fontSize: '13px', fontWeight: '600', wordBreak: 'break-all' }}>{r.email_snapshot || '—'}</td>
                    <td style={{ padding: '12px' }}>
                      <span style={{ backgroundColor: '#E0F2FE', color: '#0284C7', padding: '4px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '800' }}>
                        {String(r.requested_level || '').toUpperCase()}
                      </span>
                    </td>
                    <td style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>
                      {formatDateTimeMog(r.created_at)}
                      <br />
                      <span style={{ fontSize: '11px' }}>{hoursAgo(r.created_at)}</span>
                    </td>
                    <td style={{ padding: '12px', fontSize: '13px', color: '#475569', maxWidth: '220px', wordBreak: 'break-word' }}>{r.note || '—'}</td>
                    <td style={{ padding: '12px' }}>
                      <Button variant="secondary" onClick={() => openProof(r)} style={{ padding: '6px 10px', fontSize: '12px' }}>Preview</Button>
                    </td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      {tab === 'pending' && canReview ? (
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                          <Button variant="success" onClick={() => openReview(r, 'approve')} style={{ padding: '6px 12px', fontSize: '12px' }}>Approve</Button>
                          <Button variant="danger" onClick={() => openReview(r, 'reject')} style={{ padding: '6px 12px', fontSize: '12px' }}>Reject</Button>
                        </div>
                      ) : (
                        <span style={{ fontSize: '12px', color: '#94A3B8' }}>{r.admin_note || '—'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
        <Pagination currentPage={page} totalItems={rows.length} itemsPerPage={perPage} onPageChange={setPage} />
      </Card>

      {/* Proof Modal */}
      <Modal
        isOpen={!!proofModal}
        onClose={() => { setProofModal(null); setSignedUrl(null); }}
        title="Proof Screenshot"
        maxWidth="800px"
      >
        {proofModal && (
          <div>
            <div style={{ marginBottom: '15px', fontSize: '14px', color: '#475569' }}>
              <b>{proofModal.email_snapshot}</b> — requesting <b>{String(proofModal.requested_level || '').toUpperCase()}</b>
              {proofModal.note && <div style={{ marginTop: '8px', fontStyle: 'italic' }}>"{proofModal.note}"</div>}
            </div>
            {signedLoading ? (
              <p style={{ textAlign: 'center', color: '#64748B', padding: '40px' }}>Generating signed URL…</p>
            ) : signedUrl ? (
              <img src={signedUrl} alt="Proof screenshot" style={{ maxWidth: '100%', borderRadius: '10px', display: 'block', margin: '0 auto' }} />
            ) : (
              <p style={{ textAlign: 'center', color: '#94A3B8', padding: '40px' }}>No preview available.</p>
            )}
            <p style={{ fontSize: '11px', color: '#94A3B8', marginTop: '15px', textAlign: 'center' }}>
              Signed URL valid for 5 minutes. Click Preview again to refresh.
            </p>
          </div>
        )}
      </Modal>

      {/* Review Modal */}
      <Modal
        isOpen={!!reviewModal}
        onClose={() => setReviewModal(null)}
        title={reviewAction === 'approve' ? 'Approve Access Request' : 'Reject Access Request'}
        maxWidth="500px"
      >
        {reviewModal && (
          <div>
            <div style={{ marginBottom: '15px', fontSize: '14px', color: '#475569' }}>
              <b>{reviewModal.email_snapshot}</b> — <b>{String(reviewModal.requested_level || '').toUpperCase()}</b>
              {reviewAction === 'approve' ? (
                <p style={{ margin: '8px 0 0 0', fontSize: '13px', color: '#64748B' }}>
                  This will grant a 6-month entitlement at the <b>requested level</b>. To grant a different level or duration, use Entitlements → Grant by email.
                </p>
              ) : (
                <p style={{ margin: '8px 0 0 0', fontSize: '13px', color: '#64748B' }}>
                  This will mark the request as rejected. The user will not receive access.
                </p>
              )}
            </div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
              {reviewAction === 'approve' ? 'Admin note (optional)' : 'Reason for rejection (optional)'}
            </label>
            <textarea
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              placeholder={reviewAction === 'approve' ? 'e.g. Verified payment screenshot.' : 'e.g. Screenshot unreadable.'}
              style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', minHeight: '80px', fontFamily: 'inherit', fontSize: '14px', boxSizing: 'border-box', marginBottom: '15px' }}
            />
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <Button variant="secondary" onClick={() => setReviewModal(null)} disabled={reviewBusy}>Cancel</Button>
              <Button variant={reviewAction === 'approve' ? 'success' : 'danger'} onClick={submitReview} disabled={reviewBusy}>
                {reviewBusy ? 'Working…' : (reviewAction === 'approve' ? 'Approve' : 'Reject')}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}