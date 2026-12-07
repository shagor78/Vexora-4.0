import React, { useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Loader2, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useSiteConfig } from '../../context/SiteConfigContext.tsx';
import { apiFetch, setSessionToken } from '../../services/api.ts';

interface AdminLoginPageProps {
  navigate: (path: string) => void;
}

interface ToastState {
  message: string;
  type: 'success' | 'error';
}

export function AdminLoginPage({ navigate }: AdminLoginPageProps) {
  const { user, isAdmin, loading, refreshSession } = useAuth();
  const { settings } = useSiteConfig();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ identifier?: string; password?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const [resetMode, setResetMode] = useState(false);
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');
  const [resetEmail, setResetEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [issuedTokenHint, setIssuedTokenHint] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  useEffect(() => {
    if (!loading && user && isAdmin) {
      navigate('/admin/dashboard');
    }
  }, [loading, user, isAdmin, navigate]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: { identifier?: string; password?: string } = {};
    if (!identifier.trim()) errs.identifier = 'Required';
    if (!password) errs.password = 'Required';
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      const trimmed = identifier.trim();
      const res = await apiFetch('/api/auth/admin/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier: trimmed,
          email: trimmed.includes('@') ? trimmed : undefined,
          password,
        }),
      });
      if (res?.token) {
        setSessionToken(res.token);
      }
      await refreshSession();
      showToast('Admin authenticated. Redirecting to dashboard...', 'success');
      navigate('/admin/dashboard');
    } catch (err: any) {
      showToast(err?.message || 'Administrator sign in failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/auth/admin/password-reset/request', {
        method: 'POST',
        body: JSON.stringify({ email: resetEmail.trim() }),
      });
      showToast(res.message || 'Reset request processed.', 'success');
      if (res.resetToken) {
        setIssuedTokenHint(res.resetToken);
        setResetToken(res.resetToken);
      }
      setResetStep('confirm');
    } catch (err: any) {
      showToast(err?.message || 'Failed to request password reset', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch('/api/auth/admin/password-reset/confirm', {
        method: 'POST',
        body: JSON.stringify({ token: resetToken.trim(), newPassword }),
      });
      setResetMode(false);
      setResetStep('request');
      setIssuedTokenHint(null);
      showToast('Administrator password updated. Sign in now.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to reset password', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const logoSrc = settings.logoUrl || '/assets/aistudio/vexora_logo_transparent.png';

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-x-hidden bg-[#0d0e14] p-4 text-white sm:p-6 selection:bg-pink-500/30 selection:text-pink-200">
      {/* Subtle Ambient Background Glow */}
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center overflow-hidden">
        <div className="h-[460px] w-[460px] -translate-x-24 -translate-y-20 rounded-full bg-purple-600/10 blur-[125px]" />
        <div className="h-[420px] w-[420px] translate-x-24 translate-y-20 rounded-full bg-pink-600/10 blur-[125px]" />
      </div>

      {/* Floating Toast Notification Banner */}
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed left-1/2 top-5 z-50 -translate-x-1/2 transform transition-all duration-300 ease-out ${
          toast ? 'translate-y-0 opacity-100' : '-translate-y-24 opacity-0'
        }`}
      >
        {toast && (
          <div className="flex items-center gap-3 rounded-2xl border border-[#2d3146] bg-[#1b1e2b] px-5 py-3 text-sm font-medium text-gray-100 shadow-2xl">
            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                toast.type === 'error' ? 'bg-rose-500' : 'bg-emerald-400'
              }`}
            />
            <span>{toast.message}</span>
          </div>
        )}
      </div>

      {/* Centered Admin Login Card */}
      <main className="relative z-10 w-full max-w-md rounded-2xl border border-[#242838] bg-[#161822]/95 p-7 shadow-2xl backdrop-blur-xl sm:p-9">
        <header className="mb-7 text-center">
          <div className="mb-3 inline-flex items-center justify-center gap-2.5">
            <img
              src={logoSrc}
              alt={settings.platformName || 'VEXORA'}
              className="h-7 w-auto max-w-[140px] object-contain"
            />
            <span className="inline-flex items-center gap-1 rounded-full border border-pink-500/20 bg-pink-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-pink-400">
              <ShieldAlert className="h-3 w-3 text-pink-400" />
              Admin
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            {resetMode ? 'Reset Password' : 'Admin Portal'}
          </h1>
        </header>

        {!resetMode ? (
          <form onSubmit={handleAdminLogin} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="adminIdentifier" className="block text-[13px] font-medium text-gray-300">
                Admin Email or Username
              </label>
              <input
                id="adminIdentifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (fieldErrors.identifier) setFieldErrors((p) => ({ ...p, identifier: undefined }));
                }}
                placeholder="Admin email or username"
                className={`w-full rounded-xl border bg-[#101118] px-4 py-3 text-[14px] text-white placeholder-[#52576e] outline-none transition-all duration-200 hover:border-[#34394f] focus:border-pink-500/80 focus:ring-2 focus:ring-pink-500/20 ${
                  fieldErrors.identifier ? 'border-rose-500/80' : 'border-[#242838]'
                }`}
                required
              />
              {fieldErrors.identifier && (
                <p className="text-xs text-rose-400">{fieldErrors.identifier}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="adminPassword" className="block text-[13px] font-medium text-gray-300">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetMode(true);
                    setResetStep('request');
                  }}
                  className="text-[12px] font-medium text-[#f43f8e] transition-colors hover:text-pink-400 focus:outline-none"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="adminPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                  }}
                  placeholder="••••••••"
                  className={`w-full rounded-xl border bg-[#101118] py-3 pl-4 pr-11 text-[14px] text-white placeholder-[#52576e] outline-none transition-all duration-200 hover:border-[#34394f] focus:border-pink-500/80 focus:ring-2 focus:ring-pink-500/20 ${
                    showPassword ? '' : 'tracking-wider'
                  } ${fieldErrors.password ? 'border-rose-500/80' : 'border-[#242838]'}`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle password visibility"
                  className="absolute inset-y-0 right-0 flex cursor-pointer items-center pr-3.5 text-[#646a82] transition-colors hover:text-gray-300 focus:outline-none"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="text-xs text-rose-400">{fieldErrors.password}</p>
              )}
            </div>

            <div className="pt-3">
              <button
                type="submit"
                disabled={submitting}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#9333ea] via-[#c026d3] to-[#f43f8e] px-6 py-3 text-[14px] font-semibold text-white shadow-[0_6px_22px_-4px_rgba(217,70,239,0.45)] transition-all duration-200 hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
              >
                <span>{submitting ? 'Verifying...' : 'Access Dashboard'}</span>
                {submitting && <Loader2 className="h-4 w-4 animate-spin text-white" />}
              </button>
            </div>
          </form>
        ) : resetStep === 'request' ? (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="adminResetEmail" className="block text-[13px] font-medium text-gray-300">
                Authorized Admin Email
              </label>
              <input
                id="adminResetEmail"
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="admin@vexora.tv"
                className="w-full rounded-xl border border-[#242838] bg-[#101118] px-4 py-3 text-[14px] text-white placeholder-[#52576e] outline-none focus:border-pink-500/80 focus:ring-2 focus:ring-pink-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#9333ea] via-[#c026d3] to-[#f43f8e] px-6 py-3 text-[14px] font-semibold text-white shadow-[0_6px_22px_-4px_rgba(217,70,239,0.45)] hover:brightness-110 disabled:opacity-60"
            >
              <span>{submitting ? 'Generating...' : 'Request Reset Token'}</span>
              {submitting && <Loader2 className="h-4 w-4 animate-spin text-white" />}
            </button>

            <button
              type="button"
              onClick={() => setResetMode(false)}
              className="w-full text-center text-[13px] font-medium text-[#888ea3] hover:text-white"
            >
              Back to Admin Sign In
            </button>
          </form>
        ) : (
          <form onSubmit={handleConfirmReset} className="space-y-4">
            {issuedTokenHint && (
              <div className="rounded-xl border border-pink-500/30 bg-pink-500/10 px-3.5 py-2.5 text-xs text-pink-200">
                <p className="font-semibold">Single-use recovery token:</p>
                <code className="mt-1 block break-all font-mono-num text-[11px]">{issuedTokenHint}</code>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="adminResetToken" className="block text-[13px] font-medium text-gray-300">
                Reset Token
              </label>
              <input
                id="adminResetToken"
                type="text"
                required
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                placeholder="Paste reset token"
                className="w-full rounded-xl border border-[#242838] bg-[#101118] px-4 py-3 font-mono-num text-xs text-white placeholder-[#52576e] outline-none focus:border-pink-500/80"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="adminNewPassword" className="block text-[13px] font-medium text-gray-300">
                New Password (min 10 characters)
              </label>
              <div className="relative">
                <input
                  id="adminNewPassword"
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  minLength={10}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter strong password"
                  className="w-full rounded-xl border border-[#242838] bg-[#101118] py-3 pl-4 pr-11 text-[14px] text-white placeholder-[#52576e] outline-none focus:border-pink-500/80"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((p) => !p)}
                  aria-label="Toggle password visibility"
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#646a82] hover:text-gray-300"
                >
                  {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#9333ea] via-[#c026d3] to-[#f43f8e] px-6 py-3 text-[14px] font-semibold text-white shadow-[0_6px_22px_-4px_rgba(217,70,239,0.45)] hover:brightness-110 disabled:opacity-60"
            >
              <span>{submitting ? 'Updating...' : 'Confirm Password Reset'}</span>
              {submitting && <Loader2 className="h-4 w-4 animate-spin text-white" />}
            </button>

            <button
              type="button"
              onClick={() => setResetMode(false)}
              className="w-full text-center text-[13px] font-medium text-[#888ea3] hover:text-white"
            >
              Cancel
            </button>
          </form>
        )}

        <footer className="mt-7 border-t border-[#242838]/70 pt-5 text-center">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center justify-center gap-1.5 text-[13px] font-medium text-[#888ea3] transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to VEXORA</span>
          </button>
        </footer>
      </main>
    </div>
  );
}
