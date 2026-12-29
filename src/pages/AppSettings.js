import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Card, Button, Input } from '../components/ui';
import { can } from '../lib/roles';
import { explainError } from '../lib/errors';
import { formatDateTimeMog } from '../lib/format';
import { toast } from '../components/Toast';

const DEFAULTS = {
  daily_a1_download_limit: 1,
  free_hearts_max: 7,
  paid_hearts_max: 15,
  free_ads_interval_minutes: 5,
  paid_show_ads_on_heart_refill: true,
  max_devices_per_paid_user: 2,
  access_duration_months: 6,
};

export default function AppSettingsPage({ effectiveRole }) {
  const [form, setForm] = useState(DEFAULTS);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const canEdit = can(effectiveRole, 'edit_app_settings');

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase.from('app_settings').select('*').eq('id', 1).maybeSingle();
    if (err) { setError(explainError(err)); }
    else if (data) {
      setForm({
        daily_a1_download_limit: data.daily_a1_download_limit ?? 1,
        free_hearts_max: data.free_hearts_max ?? 7,
        paid_hearts_max: data.paid_hearts_max ?? 15,
        free_ads_interval_minutes: data.free_ads_interval_minutes ?? 5,
        paid_show_ads_on_heart_refill: data.paid_show_ads_on_heart_refill ?? true,
        max_devices_per_paid_user: data.max_devices_per_paid_user ?? 2,
        access_duration_months: data.access_duration_months ?? 6,
      });
      setUpdatedAt(data.updated_at || null);
    }
    setLoading(false);
  }

  async function save() {
    setSaving(true);
    const payload = {
      id: 1,
      daily_a1_download_limit: parseInt(form.daily_a1_download_limit, 10) || 1,
      free_hearts_max: parseInt(form.free_hearts_max, 10) || 7,
      paid_hearts_max: parseInt(form.paid_hearts_max, 10) || 15,
      free_ads_interval_minutes: parseInt(form.free_ads_interval_minutes, 10) || 5,
      paid_show_ads_on_heart_refill: !!form.paid_show_ads_on_heart_refill,
      max_devices_per_paid_user: parseInt(form.max_devices_per_paid_user, 10) || 2,
      access_duration_months: parseInt(form.access_duration_months, 10) || 6,
      updated_at: new Date().toISOString(),
    };
    const { error: err } = await supabase.from('app_settings').upsert(payload, { onConflict: 'id' });
    setSaving(false);
    if (err) { toast(explainError(err), 'error'); return; }
    toast('Settings saved.', 'success');
    load();
  }

  function numField(key, label, hint) {
    return (
      <div style={{ marginBottom: '15px' }}>
        <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>{label}</label>
        <Input
          type="number"
          value={form[key]}
          disabled={!canEdit}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          style={{ opacity: canEdit ? 1 : 0.6 }}
        />
        {hint && <div style={{ fontSize: '11px', color: '#94A3B8', marginTop: '-4px' }}>{hint}</div>}
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '700px', margin: '0 auto' }}>
      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ margin: 0, fontSize: '24px', color: '#0F172A' }}>App Settings</h2>
        <p style={{ margin: '5px 0 0', color: '#64748B', fontSize: '14px' }}>
          Global limits used by the mobile app.
          {updatedAt && <> Last updated: {formatDateTimeMog(updatedAt)}</>}
        </p>
      </div>

      {error && <Card style={{ backgroundColor: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', marginBottom: '20px' }}>{error}</Card>}

      <Card>
        {loading ? (
          <p style={{ textAlign: 'center', color: '#64748B', padding: '40px' }}>Loading…</p>
        ) : (
          <div>
            {numField('daily_a1_download_limit', 'Daily A1 download limit', 'New lessons per Mogadishu day for free users')}
            {numField('free_hearts_max', 'Free hearts max', 'Maximum hearts for A1 / free users')}
            {numField('paid_hearts_max', 'Paid hearts max', 'Maximum hearts for A2 / B1 users')}
            {numField('free_ads_interval_minutes', 'Free ads interval (minutes)', 'Interstitial cadence for free users')}
            {numField('max_devices_per_paid_user', 'Max devices per paid user', 'Enforced inside register_device()')}
            {numField('access_duration_months', 'Access duration (months)', 'Default A2 / B1 grant length')}



            {canEdit ? (
              <Button variant="success" onClick={save} disabled={saving} style={{ width: '100%', padding: '14px' }}>
                {saving ? 'Saving…' : 'Save Settings'}
              </Button>
            ) : (
              <p style={{ fontSize: '12px', color: '#94A3B8', textAlign: 'center' }}>
                Only super admin / admin can edit settings.
              </p>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}