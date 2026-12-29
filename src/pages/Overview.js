import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Card, Button } from '../components/ui';
import { formatDateTimeMog, hoursAgo } from '../lib/format';
import { explainError } from '../lib/errors';
import { can } from '../lib/roles';

export default function OverviewPage({ effectiveRole }) { 
  const showAudit = can(effectiveRole, 'tab_audit_logs');
  const [stats, setStats] = useState({
    pendingRequests: 0,
    activeEntitlements: 0,
    activeDevices: 0,
    expiringSoon: 0,
    loading: true,
  });
  const [recentAudit, setRecentAudit] = useState([]);
  const [recentRequests, setRecentRequests] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => { load(); }, []);

  async function load() {
    setStats((s) => ({ ...s, loading: true }));
    setError(null);
    const nowIso = new Date().toISOString();

    const [pendingRes, activeEntRes, activeDevRes, expiringRes] = await Promise.all([
      supabase.from('access_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('entitlements').select('id', { count: 'exact', head: true }).eq('status', 'active').gt('valid_until', nowIso),
      supabase.from('user_devices').select('id', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('v_expiring_entitlements').select('id', { count: 'exact', head: true }).lt('days_remaining', 7),
    ]);

    setStats({
      pendingRequests: pendingRes.count || 0,
      activeEntitlements: activeEntRes.count || 0,
      activeDevices: activeDevRes.count || 0,
      expiringSoon: expiringRes.count || 0,
      loading: false,
    });

    const [auditRes, reqRes] = await Promise.all([
      showAudit
        ? supabase.from('audit_logs').select('id, action, target_table, target_id, actor_email, created_at').order('created_at', { ascending: false }).limit(10)
        : Promise.resolve({ data: [], error: null }),
      supabase.from('v_pending_access_requests').select('id, email_snapshot, requested_level, created_at').limit(5),
    ]);

    if (auditRes.error && showAudit) setError(explainError(auditRes.error));
    else setRecentAudit(auditRes.data || []);
    if (reqRes.data) setRecentRequests(reqRes.data);
  }

  const KpiCard = ({ label, value, color, hint }) => (
    <Card style={{ padding: '20px' }}>
      <div style={{ fontSize: '13px', color: '#64748B', fontWeight: '600', marginBottom: '8px' }}>{label}</div>
      <div style={{ fontSize: '32px', fontWeight: '900', color: color || '#0F172A', lineHeight: 1 }}>{value}</div>
      {hint && <div style={{ fontSize: '12px', color: '#94A3B8', marginTop: '8px' }}>{hint}</div>}
    </Card>
  );

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ marginBottom: '24px' }}>
        <h2 style={{ margin: 0, fontSize: '24px', color: '#0F172A' }}>Overview</h2>
        <p style={{ margin: '5px 0 0', color: '#64748B', fontSize: '14px' }}>Live snapshot of access requests, entitlements, and devices.</p>
      </div>

      {error && <Card style={{ backgroundColor: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', marginBottom: '20px' }}>{error}</Card>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <KpiCard label="Pending Access Requests" value={stats.loading ? '…' : stats.pendingRequests} color="#6366F1" hint="Awaiting review" />
        <KpiCard label="Active Entitlements" value={stats.loading ? '…' : stats.activeEntitlements} color="#10B981" hint="valid_until in future" />
        <KpiCard label="Active Devices" value={stats.loading ? '…' : stats.activeDevices} color="#0284C7" hint="Currently registered" />
        <KpiCard label="Expiring in 7 days" value={stats.loading ? '…' : stats.expiringSoon} color="#F59E0B" hint="Needs follow-up" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '20px' }}>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '18px', color: '#0F172A' }}>Recent Access Requests</h3>
            <Button variant="secondary" onClick={load} style={{ padding: '6px 12px', fontSize: '12px' }}>Refresh</Button>
          </div>
          {recentRequests.length === 0 ? (
            <p style={{ color: '#94A3B8', fontSize: '14px', textAlign: 'center', padding: '20px' }}>No pending requests.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {recentRequests.map((r) => (
                <div key={r.id} style={{ padding: '12px', backgroundColor: '#F8FAFC', borderRadius: '10px' }}>
                  <div style={{ fontWeight: '700', fontSize: '14px', color: '#1E293B', wordBreak: 'break-all' }}>{r.email_snapshot || 'Unknown user'}</div>
                  <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                    Level {String(r.requested_level || '').toUpperCase()} · {hoursAgo(r.created_at)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {showAudit && (
          <Card>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', color: '#0F172A' }}>Recent Activity</h3>
            {recentAudit.length === 0 ? (
              <p style={{ color: '#94A3B8', fontSize: '14px', textAlign: 'center', padding: '20px' }}>No recent audit entries.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {recentAudit.map((a) => (
                  <div key={a.id} style={{ padding: '10px 12px', backgroundColor: '#F8FAFC', borderRadius: '8px', fontSize: '13px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: '700', color: '#1E293B', textTransform: 'uppercase', fontSize: '11px', letterSpacing: '0.5px' }}>{a.action}</span>
                      <span style={{ color: '#94A3B8', fontSize: '11px' }}>{formatDateTimeMog(a.created_at)}</span>
                    </div>
                    <div style={{ color: '#64748B', marginTop: '4px' }}>
                      {a.actor_email || 'system'} → {a.target_table}{a.target_id ? `#${String(a.target_id).slice(0, 8)}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}