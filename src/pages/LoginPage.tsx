import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPhoneNumber,
  RecaptchaVerifier,
  ConfirmationResult,
  updateProfile,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { Eye, EyeOff, Mail, Phone, ArrowLeft, Zap, ShieldCheck } from 'lucide-react';
import { auth } from '../config/firebase';
import { ADMIN_FLAG } from '../App';

// ─── Your admin secret — change this anytime ──────────────────────────────────
const ADMIN_SECRET = 'DRIFT2026';

type Step   = 'auth' | 'code';   // Step 1: Firebase Auth  → Step 2: Secret code
type Method = 'email' | 'phone';
type Phone  = 'number' | 'otp';

export default function LoginPage() {
  const navigate = useNavigate();

  const [step,      setStep]      = useState<Step>('auth');
  const [isSignup,  setIsSignup]  = useState(false);
  const [isForgot,  setIsForgot]  = useState(false);
  const [method,    setMethod]    = useState<Method>('email');
  const [phoneStep, setPhoneStep] = useState<Phone>('number');

  // Form fields
  const [name,      setName]      = useState('');
  const [email,     setEmail]     = useState('');
  const [password,  setPassword]  = useState('');
  const [showPw,    setShowPw]    = useState(false);
  const [phone,     setPhone]     = useState('');
  const [otp,       setOtp]       = useState('');
  const [code,      setCode]      = useState('');  // admin secret code (step 2)

  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const confirmRef   = useRef<ConfirmationResult | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier  | null>(null);

  // ─── Helpers ─────────────────────────────────────────────────────────────────

  function friendly(err: any): string {
    const c = err?.code ?? '';
    if (c.includes('invalid-credential') || c.includes('wrong-password')) return 'Wrong email or password.';
    if (c.includes('user-not-found'))      return 'No account found. Use "Create Account".';
    if (c.includes('email-already-in-use'))return 'Account exists. Use "Sign In".';
    if (c.includes('weak-password'))       return 'Password needs at least 6 characters.';
    if (c.includes('invalid-phone'))       return 'Invalid phone number. Include country code e.g. +91…';
    if (c.includes('invalid-verification'))return 'Wrong OTP — try again.';
    if (c.includes('too-many-requests'))   return 'Too many attempts. Wait a minute and retry.';
    if (c.includes('network'))             return 'No internet connection.';
    // Show raw code so we can debug it
    return `Error (${c || err?.message || 'unknown'}). Try again.`;
  }

  // Tear down the invisible reCAPTCHA before dropping the ref. Nulling the ref
  // alone leaves grecaptcha's widget rendered inside #recaptcha-anchor, so the
  // next RecaptchaVerifier on that same element throws "reCAPTCHA has already
  // been rendered in this element". clear() removes the widget; emptying the
  // anchor is a belt-and-suspenders for the cases where clear() leaves an iframe.
  function clearRecaptcha() {
    if (recaptchaRef.current) {
      try { recaptchaRef.current.clear(); } catch { /* widget may already be gone */ }
      recaptchaRef.current = null;
    }
    const anchor = document.getElementById('recaptcha-anchor');
    if (anchor) anchor.innerHTML = '';
  }

  // Clean up the verifier if the user navigates away mid-flow.
  useEffect(() => clearRecaptcha, []);

  function resetPhone() {
    setPhoneStep('number'); setOtp(''); setError('');
    clearRecaptcha(); confirmRef.current = null;
  }

  // ─── Step 1 handlers — Firebase Auth ─────────────────────────────────────────

  async function handleEmailAuth(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setSuccessMsg(''); setLoading(true);
    try {
      if (isForgot) {
        if (!email.trim()) { setError('Enter your email to reset password.'); setLoading(false); return; }
        await sendPasswordResetEmail(auth, email.trim());
        setSuccessMsg('Reset link sent! Check your inbox.');
      } else if (isSignup) {
        if (!name.trim()) { setError('Enter your name.'); setLoading(false); return; }
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName: name.trim() });
        setStep('code');
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        setStep('code');
      }
    } catch (err: any) {
      setError(friendly(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    // Firebase needs strict E.164: a leading + then 8–15 digits, no spaces or
    // dashes. The input lets users type "+91 99597 15252" (the placeholder even
    // shows spaces), which the backend rejects as invalid-phone-number — that's
    // why "+91 doesn't take". Strip everything except a leading + and digits,
    // then validate before spending a reCAPTCHA.
    const e164 = '+' + phone.replace(/[^\d]/g, '');
    if (!/^\+[1-9]\d{7,14}$/.test(e164)) {
      setError('Enter a full number with country code, e.g. +919876543210');
      return;
    }

    setLoading(true);
    try {
      // Always rebuild from a clean container. Reusing a spent verifier — or
      // creating a new one over a widget left behind by a prior attempt — is
      // what triggers "reCAPTCHA has already been rendered in this element".
      clearRecaptcha();
      recaptchaRef.current = new RecaptchaVerifier(auth, 'recaptcha-anchor', { size: 'invisible' });
      confirmRef.current = await signInWithPhoneNumber(auth, e164, recaptchaRef.current);
      setPhoneStep('otp');
    } catch (err: any) {
      clearRecaptcha();
      setError(friendly(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!confirmRef.current) return;
    setError(''); setLoading(true);
    try {
      const cred = await confirmRef.current.confirm(otp.trim());
      if (isSignup && name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() });
      }
      setStep('code');
    } catch (err: any) {
      setError(friendly(err));
    } finally {
      setLoading(false);
    }
  }

  // ─── Step 2 — Admin secret code ───────────────────────────────────────────────

  async function handleCode(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (code.trim() !== ADMIN_SECRET) {
      setError('Wrong secret code. Check and try again.');
      return;
    }
    // Mark this browser session as admin-verified
    localStorage.setItem(ADMIN_FLAG, 'true');
    navigate('/dashboard');
  }

  // ─── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 flex items-center justify-center p-4">
      <div id="recaptcha-anchor" />

      {/* Background blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-pink-500/15 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">

          {/* Header */}
          <div className="bg-gradient-to-r from-purple-600 to-pink-500 px-8 pt-8 pb-6 text-white">
            <div className="flex items-center gap-3 mb-1">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <Zap size={22} className="text-white" />
              </div>
              <span className="text-xl font-bold tracking-tight">Drift Admin</span>
            </div>

            {/* Step indicator */}
            <div className="flex items-center gap-2 mt-3">
              <StepDot n={1} active={step === 'auth'} done={step === 'code'} label="Account" />
              <div className="flex-1 h-0.5 bg-white/20 rounded" />
              <StepDot n={2} active={step === 'code'} done={false} label="Verify" />
            </div>
          </div>

          <div className="px-8 py-6 space-y-5">

            {/* ══════════════════════════════════════════════════ */}
            {/* STEP 1 — Firebase Auth                             */}
            {/* ══════════════════════════════════════════════════ */}
            {step === 'auth' && (
              <>
                {/* Sign In / Create Account */}
                {!isForgot && (
                <div className="flex bg-gray-100 rounded-xl p-1 gap-1">
                  {([false, true] as const).map((su) => (
                    <button key={String(su)} onClick={() => { setIsSignup(su); setError(''); }}
                      className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                        isSignup === su ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                      }`}>
                      {su ? 'Create Account' : 'Sign In'}
                    </button>
                  ))}
                </div>
                )}

                {/* Email / Phone */}
                {!isForgot && (
                <div className="flex gap-2">
                  {(['email', 'phone'] as Method[]).map((m) => (
                    <button key={m} onClick={() => { setMethod(m); setError(''); resetPhone(); }}
                      className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border-2 text-sm font-semibold transition-all ${
                        method === m
                          ? 'border-purple-500 bg-purple-50 text-purple-700'
                          : 'border-gray-200 text-gray-500 hover:border-gray-300'
                      }`}>
                      {m === 'email' ? <Mail size={15} /> : <Phone size={15} />}
                      {m === 'email' ? 'Email' : 'Phone'}
                    </button>
                  ))}
                </div>
                )}

                {/* ── EMAIL FORM ── */}
                {method === 'email' && (
                  <form onSubmit={handleEmailAuth} className="space-y-4">
                    {isForgot ? (
                      <>
                        <div className="mb-2">
                          <h3 className="text-lg font-bold text-gray-900">Reset Password</h3>
                          <p className="text-sm text-gray-500">Enter your email and we'll send a reset link.</p>
                        </div>
                        <Field label="Email">
                          <input className="input" type="email" placeholder="you@example.com"
                            value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
                        </Field>
                        {error && <ErrorBox msg={error} />}
                        {successMsg && <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-sm text-green-600 font-medium">✅ {successMsg}</div>}
                        <button type="submit" disabled={loading}
                          className="w-full btn-primary py-3 rounded-xl text-base font-semibold flex items-center justify-center gap-2">
                          {loading ? <Spinner /> : 'Send Reset Link'}
                        </button>
                        <button type="button" onClick={() => { setIsForgot(false); setError(''); setSuccessMsg(''); }}
                          className="w-full text-sm text-gray-400 hover:text-gray-600 py-1 mt-2">
                          Back to Sign In
                        </button>
                      </>
                    ) : (
                      <>
                        {isSignup && (
                          <Field label="Your Name">
                            <input className="input" type="text" placeholder="e.g. Satish Kumar"
                              value={name} onChange={(e) => setName(e.target.value)} required />
                          </Field>
                        )}
                        <Field label="Email">
                          <input className="input" type="email" placeholder="you@example.com"
                            value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
                        </Field>
                        <Field label="Password">
                          <div className="relative">
                            <input className="input pr-10" type={showPw ? 'text' : 'password'}
                              placeholder="••••••••" value={password}
                              onChange={(e) => setPassword(e.target.value)} required minLength={6} />
                            <button type="button" onClick={() => setShowPw(!showPw)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                          </div>
                          {isSignup && <p className="text-xs text-gray-400 mt-1">Minimum 6 characters</p>}
                          {!isSignup && (
                            <div className="flex justify-end mt-2">
                              <button type="button" onClick={() => { setIsForgot(true); setError(''); setSuccessMsg(''); }} className="text-xs text-purple-600 hover:text-purple-700 font-medium">Forgot password?</button>
                            </div>
                          )}
                        </Field>

                        {error && <ErrorBox msg={error} />}

                        <button type="submit" disabled={loading}
                          className="w-full btn-primary py-3 rounded-xl text-base font-semibold flex items-center justify-center gap-2">
                          {loading ? <Spinner /> : isSignup ? 'Create Account →' : 'Sign In →'}
                        </button>
                      </>
                    )}
                  </form>
                )}

                {/* ── PHONE FORM ── */}
                {method === 'phone' && (
                  <>
                    {phoneStep === 'number' ? (
                      <form onSubmit={handleSendOtp} className="space-y-4">
                        {isSignup && (
                          <Field label="Your Name">
                            <input className="input" type="text" placeholder="e.g. Satish Kumar"
                              value={name} onChange={(e) => setName(e.target.value)} required />
                          </Field>
                        )}
                        <Field label="Phone Number" hint="Country code + number, no spaces — e.g. +919876543210">
                          <input className="input" type="tel" placeholder="+919876543210"
                            value={phone} onChange={(e) => setPhone(e.target.value)} required autoFocus />
                        </Field>
                        {error && <ErrorBox msg={error} />}
                        <button type="submit" disabled={loading}
                          className="w-full btn-primary py-3 rounded-xl text-base font-semibold flex items-center justify-center gap-2">
                          {loading ? <Spinner /> : 'Send OTP →'}
                        </button>
                      </form>
                    ) : (
                      <form onSubmit={handleVerifyOtp} className="space-y-4">
                        <button type="button" onClick={resetPhone}
                          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700">
                          <ArrowLeft size={14} /> Change number
                        </button>
                        <div className="bg-purple-50 border border-purple-100 rounded-xl px-4 py-3 text-sm text-purple-700">
                          📱 OTP sent to <span className="font-semibold">{phone}</span>
                        </div>
                        <Field label="Enter OTP">
                          <input className="input text-2xl tracking-widest text-center font-bold"
                            type="tel" placeholder="· · · · · ·" value={otp}
                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            autoFocus required />
                        </Field>
                        {error && <ErrorBox msg={error} />}
                        <button type="submit" disabled={loading || otp.length < 4}
                          className="w-full btn-primary py-3 rounded-xl text-base font-semibold flex items-center justify-center gap-2">
                          {loading ? <Spinner /> : 'Verify OTP →'}
                        </button>
                        <button type="button" onClick={resetPhone}
                          className="w-full text-sm text-gray-400 hover:text-gray-600 py-1">
                          Resend OTP
                        </button>
                      </form>
                    )}
                  </>
                )}
              </>
            )}

            {/* ══════════════════════════════════════════════════ */}
            {/* STEP 2 — Admin secret code                         */}
            {/* ══════════════════════════════════════════════════ */}
            {step === 'code' && (
              <form onSubmit={handleCode} className="space-y-4">

                <div className="flex items-start gap-3 bg-green-50 border border-green-200 rounded-xl p-4">
                  <ShieldCheck className="text-green-500 mt-0.5 shrink-0" size={20} />
                  <div>
                    <p className="text-sm font-semibold text-green-800">Account verified ✓</p>
                    <p className="text-xs text-green-600 mt-0.5">
                      Enter the admin secret code to unlock the dashboard.
                    </p>
                  </div>
                </div>

                <Field label="Admin Secret Code" hint={`Hint: it's set in LoginPage.tsx → ADMIN_SECRET`}>
                  <input className="input text-center tracking-widest font-bold text-lg"
                    type="password" placeholder="••••••••"
                    value={code} onChange={(e) => setCode(e.target.value)}
                    autoFocus required />
                </Field>

                {error && <ErrorBox msg={error} />}

                <button type="submit" disabled={loading || !code}
                  className="w-full btn-primary py-3 rounded-xl text-base font-semibold flex items-center justify-center gap-2">
                  {loading ? <Spinner /> : 'Enter Dashboard'}
                </button>

                <button type="button"
                  onClick={() => { auth.signOut(); setStep('auth'); setCode(''); setError(''); }}
                  className="w-full text-sm text-gray-400 hover:text-gray-600 py-1 flex items-center justify-center gap-1">
                  <ArrowLeft size={13} /> Back to login
                </button>
              </form>
            )}

          </div>

          <p className="text-center text-xs text-gray-400 pb-5">
            Admin access only · Unauthorized access is prohibited
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Small reusable components ────────────────────────────────────────────────

function StepDot({ n, active, done, label }: { n: number; active: boolean; done: boolean; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all ${
        done   ? 'bg-white border-white text-purple-600' :
        active ? 'bg-white/20 border-white text-white' :
                 'bg-transparent border-white/30 text-white/40'
      }`}>
        {done ? '✓' : n}
      </div>
      <span className={`text-[10px] font-medium ${active || done ? 'text-white' : 'text-white/40'}`}>{label}</span>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </div>
  );
}

function ErrorBox({ msg }: { msg: string }) {
  return (
    <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-600 font-medium">
      ⚠️ {msg}
    </div>
  );
}

function Spinner() {
  return <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />;
}
