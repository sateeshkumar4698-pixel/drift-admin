import React, { useEffect, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, auth } from '../config/firebase';
import {
  Shield, ToggleLeft, ToggleRight, Save, RefreshCw,
  AlertTriangle, Info, Users, Zap, Globe, Lock,
} from 'lucide-react';

interface AppSettings {
  maintenanceMode: boolean;
  newRegistrationsEnabled: boolean;
  postsEnabled: boolean;
  statusesEnabled: boolean;
  eventsEnabled: boolean;
  gamesEnabled: boolean;
  maxPostsPerDay: number;
  maxStatusDurationHours: number;
  appVersion: string;
  minAppVersion: string;
  supportEmail: string;
  privacyPolicyUrl: string;
  termsUrl: string;
  updatedAt?: number;
  updatedBy?: string;
}

const DEFAULTS: AppSettings = {
  maintenanceMode: false,
  newRegistrationsEnabled: true,
  postsEnabled: true,
  statusesEnabled: true,
  eventsEnabled: true,
  gamesEnabled: true,
  maxPostsPerDay: 10,
  maxStatusDurationHours: 24,
  appVersion: '1.0.0',
  minAppVersion: '1.0.0',
  supportEmail: 'support@driftapp.com',
  privacyPolicyUrl: 'https://driftapp.com/privacy',
  termsUrl: 'https://driftapp.com/terms',
};

function Toggle({ enabled, onToggle, disabled }: { enabled: boolean; onToggle: () => void; disabled?: boolean }) {
  return (
    <button
      onClick={onToggle}
      disabled={disabled}
      className={`transition-colors ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
    >
      {enabled
        ? <ToggleRight size={32} className="text-primary" />
        : <ToggleLeft size={32} className="text-gray-300" />}
    </button>
  );
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULTS);
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [saved, setSaved]       = useState(false);

  async function load() {
    setLoading(true);
    try {
      const snap = await getDoc(doc(db, 'adminConfig', 'appSettings'));
      if (snap.exists()) {
        setSettings({ ...DEFAULTS, ...snap.data() as AppSettings });
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function save() {
    setSaving(true);
    try {
      await setDoc(doc(db, 'adminConfig', 'appSettings'), {
        ...settings,
        updatedAt: Date.now(),
        updatedBy: auth.currentUser?.email ?? 'unknown',
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      alert('Failed to save settings. Check Firestore permissions.');
    }
    setSaving(false);
  }

  function toggle(key: keyof AppSettings) {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function setStr(key: keyof AppSettings, val: string) {
    setSettings((prev) => ({ ...prev, [key]: val }));
  }

  function setNum(key: keyof AppSettings, val: string) {
    const n = parseInt(val, 10);
    if (!isNaN(n) && n >= 0) setSettings((prev) => ({ ...prev, [key]: n }));
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
          <p className="text-sm text-gray-500 mt-0.5">App configuration &amp; feature flags</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={load} className="btn-secondary flex items-center gap-2">
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            onClick={save}
            disabled={saving}
            className={`btn-primary flex items-center gap-2 ${saved ? '!bg-green-500' : ''}`}
          >
            {saving ? (
              <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving…</>
            ) : saved ? (
              <>✓ Saved!</>
            ) : (
              <><Save size={14} /> Save Changes</>
            )}
          </button>
        </div>
      </div>

      {/* Maintenance Mode — highlighted */}
      {settings.maintenanceMode && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3">
          <AlertTriangle className="text-red-500 shrink-0 mt-0.5" size={18} />
          <div>
            <p className="font-bold text-red-700">Maintenance Mode is ON</p>
            <p className="text-sm text-red-500 mt-0.5">The app is currently in maintenance mode. Users will see a maintenance screen.</p>
          </div>
        </div>
      )}

      {/* Section: Maintenance */}
      <Section icon={<AlertTriangle size={16} className="text-red-500" />} title="Maintenance & Access">
        <ToggleRow
          label="Maintenance Mode"
          description="Show a maintenance screen to all users (emergency use only)"
          enabled={settings.maintenanceMode}
          onToggle={() => toggle('maintenanceMode')}
          danger
        />
        <ToggleRow
          label="New User Registrations"
          description="Allow new users to sign up on Drift"
          enabled={settings.newRegistrationsEnabled}
          onToggle={() => toggle('newRegistrationsEnabled')}
        />
      </Section>

      {/* Section: Feature Flags */}
      <Section icon={<Zap size={16} className="text-primary" />} title="Feature Flags">
        <ToggleRow
          label="Posts & Feed"
          description="Allow users to create and view posts in the Feed tab"
          enabled={settings.postsEnabled}
          onToggle={() => toggle('postsEnabled')}
        />
        <ToggleRow
          label="Drift Statuses"
          description="Allow users to post and view statuses on Discover"
          enabled={settings.statusesEnabled}
          onToggle={() => toggle('statusesEnabled')}
        />
        <ToggleRow
          label="Events"
          description="Allow users to create and RSVP to events"
          enabled={settings.eventsEnabled}
          onToggle={() => toggle('eventsEnabled')}
        />
        <ToggleRow
          label="Games"
          description="Allow users to access the Games tab and play"
          enabled={settings.gamesEnabled}
          onToggle={() => toggle('gamesEnabled')}
        />
      </Section>

      {/* Section: Rate Limits */}
      <Section icon={<Shield size={16} className="text-secondary" />} title="Rate Limits &amp; Quotas">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InputField
            label="Max Posts Per Day (per user)"
            value={String(settings.maxPostsPerDay)}
            type="number"
            min={1}
            max={100}
            onChange={(v) => setNum('maxPostsPerDay', v)}
          />
          <InputField
            label="Max Status Duration (hours)"
            value={String(settings.maxStatusDurationHours)}
            type="number"
            min={1}
            max={168}
            onChange={(v) => setNum('maxStatusDurationHours', v)}
          />
        </div>
      </Section>

      {/* Section: App Version */}
      <Section icon={<Info size={16} className="text-blue-500" />} title="App Version">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InputField
            label="Current App Version"
            value={settings.appVersion}
            placeholder="1.0.0"
            onChange={(v) => setStr('appVersion', v)}
          />
          <InputField
            label="Minimum Required Version"
            value={settings.minAppVersion}
            placeholder="1.0.0"
            onChange={(v) => setStr('minAppVersion', v)}
            hint="Users below this version will be prompted to update"
          />
        </div>
      </Section>

      {/* Section: Links */}
      <Section icon={<Globe size={16} className="text-green-500" />} title="App Links &amp; Contact">
        <div className="space-y-4">
          <InputField
            label="Support Email"
            value={settings.supportEmail}
            placeholder="support@driftapp.com"
            onChange={(v) => setStr('supportEmail', v)}
          />
          <InputField
            label="Privacy Policy URL"
            value={settings.privacyPolicyUrl}
            placeholder="https://driftapp.com/privacy"
            onChange={(v) => setStr('privacyPolicyUrl', v)}
          />
          <InputField
            label="Terms of Service URL"
            value={settings.termsUrl}
            placeholder="https://driftapp.com/terms"
            onChange={(v) => setStr('termsUrl', v)}
          />
        </div>
      </Section>

      {/* Section: Admin Info */}
      <Section icon={<Lock size={16} className="text-gray-500" />} title="Admin Account">
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2">
            <div>
              <p className="text-sm font-semibold text-gray-800">Logged in as</p>
              <p className="text-sm text-gray-500">{auth.currentUser?.email ?? '—'}</p>
            </div>
            <span className="badge badge-green">Admin</span>
          </div>
          {settings.updatedAt && (
            <div className="flex items-center justify-between py-2 border-t border-gray-50">
              <div>
                <p className="text-sm font-semibold text-gray-800">Last settings update</p>
                <p className="text-sm text-gray-500">
                  {new Date(settings.updatedAt).toLocaleString()} by {settings.updatedBy}
                </p>
              </div>
            </div>
          )}
        </div>
        <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 mt-2">
          <p className="text-xs text-amber-700 font-medium flex items-center gap-1.5">
            <Users size={12} /> Admin secret code is set in <code className="bg-amber-100 px-1 rounded">src/pages/LoginPage.tsx</code> → <code className="bg-amber-100 px-1 rounded">ADMIN_SECRET</code>
          </p>
        </div>
      </Section>

      {/* Save button (bottom) */}
      <div className="flex justify-end pb-4">
        <button
          onClick={save}
          disabled={saving}
          className={`btn-primary flex items-center gap-2 px-6 py-3 ${saved ? '!bg-green-500' : ''}`}
        >
          {saving ? (
            <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving…</>
          ) : saved ? (
            <>✓ All changes saved!</>
          ) : (
            <><Save size={14} /> Save All Changes</>
          )}
        </button>
      </div>
    </div>
  );
}

/* ── Sub-components ─────────────────────────────────────────────── */

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="stat-card space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
        {icon}
        <p className="font-bold text-gray-900">{title}</p>
      </div>
      {children}
    </div>
  );
}

function ToggleRow({
  label, description, enabled, onToggle, danger,
}: {
  label: string; description: string; enabled: boolean; onToggle: () => void; danger?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <div>
        <p className={`text-sm font-semibold ${danger ? 'text-red-700' : 'text-gray-800'}`}>{label}</p>
        <p className="text-xs text-gray-400 mt-0.5">{description}</p>
      </div>
      <Toggle enabled={enabled} onToggle={onToggle} />
    </div>
  );
}

function InputField({
  label, value, onChange, placeholder, type = 'text', min, max, hint,
}: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; type?: string; min?: number; max?: number; hint?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-500 mb-1.5">{label}</label>
      <input
        className="input"
        type={type}
        value={value}
        placeholder={placeholder}
        min={min}
        max={max}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </div>
  );
}
