import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useSiteConfig } from '../context/SiteConfigContext.tsx';
import { usePlatform } from '../platform/PlatformContext.tsx';
import {
  apiFetch,
  detectClientPlatform,
  getDeviceFingerprint,
  setSessionToken,
} from '../services/api.ts';

interface AuthPageProps {
  navigate: (path: string) => void;
}

type AuthViewMode = 'signin' | 'signup' | 'reset';

interface ToastState {
  message: string;
  type: 'success' | 'error' | 'info';
}

function AuthScreen({
  initialMode,
  navigate,
}: {
  initialMode: 'signin' | 'signup';
  navigate: (path: string) => void;
}) {
  const { refreshSession, loginWithGoogle } = useAuth();
  const { settings } = useSiteConfig();
  const { capabilities } = usePlatform();
  const showGoogleAuth = !capabilities.isTv && capabilities.hasGms;

  const [mode, setMode] = useState<AuthViewMode>(initialMode);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  // Sign In state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginErrors, setLoginErrors] = useState<{ identifier?: string; password?: string }>({});

  // Create Account state
  const [signupName, setSignupName] = useState('');
  const [signupIdentifier, setSignupIdentifier] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [signupErrors, setSignupErrors] = useState<{
    name?: string;
    identifier?: string;
    password?: string;
  }>({});

  // Password Reset state
  const [resetEmail, setResetEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [issuedTokenHint, setIssuedTokenHint] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Input refs for TV D-pad auto-focus, IME Next navigation, and validation error focus recovery
  const loginIdentifierRef = useRef<HTMLInputElement | null>(null);
  const loginPasswordRef = useRef<HTMLInputElement | null>(null);
  const signupNameRef = useRef<HTMLInputElement | null>(null);
  const signupIdentifierRef = useRef<HTMLInputElement | null>(null);
  const signupPasswordRef = useRef<HTMLInputElement | null>(null);
  const resetEmailRef = useRef<HTMLInputElement | null>(null);
  const resetNewPwdRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setLoginErrors({});
    setSignupErrors({});
    setServerError(null);
  }, [initialMode]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // On TV platforms, automatically place initial D-pad focus on the primary field for the active auth view
  useEffect(() => {
    if (!capabilities.isTv) return;
    const timer = window.setTimeout(() => {
      const target =
        mode === 'signin'
          ? loginIdentifierRef.current
          : mode === 'signup'
          ? signupNameRef.current
          : resetEmailRef.current;
      target?.focus({ preventScroll: true });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [capabilities.isTv, mode]);

  // Handle TV Back / Escape inside Password Reset mode so it cleanly returns to Sign In
  useEffect(() => {
    if (mode !== 'reset') return;
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setServerError(null);
        setMode('signin');
      }
    };
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, [mode]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
  };

  const switchAuthMode = (target: 'signin' | 'signup') => {
    setMode(target);
    setLoginErrors({});
    setSignupErrors({});
    setServerError(null);
    const targetPath = target === 'signup' ? '/register' : '/login';
    navigate(targetPath);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const errs: { identifier?: string; password?: string } = {};
    if (!loginIdentifier.trim()) errs.identifier = 'Required';
    if (!loginPassword) errs.password = 'Required';
    if (Object.keys(errs).length > 0) {
      setLoginErrors(errs);
      if (capabilities.isTv) {
        (errs.identifier ? loginIdentifierRef.current : loginPasswordRef.current)?.focus({
          preventScroll: true,
        });
      }
      return;
    }

    setSubmitting(true);
    try {
      const { deviceName, platform } = detectClientPlatform();
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier: loginIdentifier.trim(),
          password: loginPassword,
          deviceFingerprint: getDeviceFingerprint(),
          deviceName,
          platform,
        }),
      });
      if (res?.token) {
        setSessionToken(res.token);
      }
      await refreshSession();
      showToast('Signed in to VEXORA', 'success');
      navigate('/dashboard');
    } catch (err: any) {
      const errMsg = err?.message || 'Sign in failed';
      setServerError(errMsg);
      showToast(errMsg, 'error');
      if (capabilities.isTv) {
        (loginIdentifier.trim() ? loginPasswordRef.current : loginIdentifierRef.current)?.focus({
          preventScroll: true,
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const errs: { name?: string; identifier?: string; password?: string } = {};
    const nameTrimmed = signupName.trim();
    const idTrimmed = signupIdentifier.trim();

    if (!nameTrimmed) errs.name = 'Required';
    if (!idTrimmed) errs.identifier = 'Required';
    if (!signupPassword) errs.password = 'Required';

    if (Object.keys(errs).length > 0) {
      setSignupErrors(errs);
      if (capabilities.isTv) {
        const firstInvalid = errs.name
          ? signupNameRef.current
          : errs.identifier
          ? signupIdentifierRef.current
          : signupPasswordRef.current;
        firstInvalid?.focus({ preventScroll: true });
      }
      return;
    }

    const isEmail = idTrimmed.includes('@');
    setSubmitting(true);
    try {
      const { deviceName, platform } = detectClientPlatform();
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: nameTrimmed,
          email: isEmail ? idTrimmed : undefined,
          phone: !isEmail ? idTrimmed : undefined,
          password: signupPassword,
          activateFreeTrial: true,
          deviceFingerprint: getDeviceFingerprint(),
          deviceName,
          platform,
        }),
      });
      if (res?.token) {
        setSessionToken(res.token);
      }
      await refreshSession();
      const firstName = nameTrimmed.split(' ')[0];
      showToast(`Account created! Welcome, ${firstName}`, 'success');
      navigate('/dashboard');
    } catch (err: any) {
      const errMsg = err?.message || 'Account creation failed';
      setServerError(errMsg);
      showToast(errMsg, 'error');
      if (capabilities.isTv) {
        signupIdentifierRef.current?.focus({ preventScroll: true });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleAuth = async () => {
    setServerError(null);
    setSubmitting(true);
    showToast('Continuing with Google...', 'info');
    try {
      await loginWithGoogle(true);
      navigate('/dashboard');
    } catch (err: any) {
      const errMsg = err?.message || 'Google Sign-In failed';
      setServerError(errMsg);
      showToast(errMsg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    if (!resetEmail.trim()) {
      const msg = 'Enter your account email first';
      setServerError(msg);
      showToast(msg, 'error');
      if (capabilities.isTv) resetEmailRef.current?.focus({ preventScroll: true });
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/auth/password-reset/request', {
        method: 'POST',
        body: JSON.stringify({ email: resetEmail.trim() }),
      });
      showToast(res.message || 'Password reset link sent.', 'info');
      if (res.resetToken) {
        setIssuedTokenHint(res.resetToken);
        setResetToken(res.resetToken);
      }
    } catch (err: any) {
      const errMsg = err?.message || 'Failed to request password reset';
      setServerError(errMsg);
      showToast(errMsg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    setSubmitting(true);
    try {
      await apiFetch('/api/auth/password-reset/confirm', {
        method: 'POST',
        body: JSON.stringify({ token: resetToken.trim(), newPassword }),
      });
      setMode('signin');
      showToast('Password updated. Sign in now.', 'success');
    } catch (err: any) {
      const errMsg = err?.message || 'Failed to confirm reset';
      setServerError(errMsg);
      showToast(errMsg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const logoSrc = settings.logoUrl || '/assets/aistudio/vexora_logo_transparent.png';
  const headingText =
    mode === 'signup' ? 'Create Account' : mode === 'reset' ? 'Reset Password' : 'Welcome back';

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-x-hidden bg-[#0b0c12] px-4 pb-12 pt-24 sm:px-6 selection:bg-pink-500/30 selection:text-pink-200">
      {/* Subtle Ambient Background Glow */}
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center overflow-hidden">
        <div className="h-[460px] w-[460px] -translate-x-20 -translate-y-20 rounded-full bg-purple-600/10 blur-[120px]" />
        <div className="h-[420px] w-[420px] translate-x-20 translate-y-20 rounded-full bg-pink-600/10 blur-[120px]" />
      </div>

      {/* Toast Notification Banner */}
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed left-1/2 top-20 z-50 -translate-x-1/2 transform transition-all duration-300 ease-out ${
          toast ? 'translate-y-0 opacity-100' : '-translate-y-8 opacity-0'
        }`}
      >
        {toast && (
          <div className="flex items-center gap-3 rounded-2xl border border-[#2c3044] bg-[#191b28]/95 px-5 py-3 text-sm font-medium text-gray-100 shadow-2xl backdrop-blur-md">
            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                toast.type === 'error'
                  ? 'bg-rose-500'
                  : toast.type === 'info'
                  ? 'bg-pink-500'
                  : 'bg-emerald-400'
              }`}
            />
            <span>{toast.message}</span>
          </div>
        )}
      </div>

      {/* Main Auth Card */}
      <main className="relative z-10 w-full max-w-[410px] rounded-[24px] border border-[#232636] bg-[#13151f]/95 p-7 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.8)] backdrop-blur-xl transition-all duration-300 sm:p-9">
        <header className="mb-7 text-center">
          <div className="mb-3 flex items-center justify-center">
            <img
              src={logoSrc}
              alt={settings.platformName || 'VEXORA'}
              className="h-8 w-auto max-w-[160px] object-contain sm:h-9"
            />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-white transition-all duration-200">
            {headingText}
          </h1>
        </header>

        {serverError && (
          <div
            role="alert"
            aria-live="assertive"
            className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200"
          >
            {serverError}
          </div>
        )}

        {mode === 'signin' && (
          <div>
            <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label htmlFor="loginIdentifier" className="block text-[13px] font-medium text-gray-300">
                  Email or Phone Number
                </label>
                <input
                  ref={loginIdentifierRef}
                  id="loginIdentifier"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="next"
                  value={loginIdentifier}
                  onChange={(e) => {
                    setLoginIdentifier(e.target.value);
                    if (loginErrors.identifier) setLoginErrors((p) => ({ ...p, identifier: undefined }));
                    if (serverError) setServerError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && loginIdentifier.trim() && !loginPassword) {
                      e.preventDefault();
                      loginPasswordRef.current?.focus();
                    }
                  }}
                  placeholder="Email or phone number"
                  className={`w-full rounded-xl border bg-[#0d0e15] px-4 py-3 text-[14px] text-white placeholder-[#50556b] outline-none transition-all duration-200 hover:border-[#32364c] focus:border-pink-500/80 focus:ring-2 focus:ring-pink-500/20 ${
                    loginErrors.identifier ? 'border-rose-500/80' : 'border-[#232636]'
                  }`}
                  required
                />
                {loginErrors.identifier && (
                  <p className="text-xs text-rose-400">{loginErrors.identifier}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="loginPassword" className="block text-[13px] font-medium text-gray-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setServerError(null);
                      setMode('reset');
                    }}
                    className="text-[12px] font-medium text-[#f43f8e] transition-colors hover:text-pink-400 outline-none focus-visible:outline-2 focus-visible:outline-pink-500 focus-visible:outline-offset-2"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    ref={loginPasswordRef}
                    id="loginPassword"
                    type={showLoginPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="done"
                    value={loginPassword}
                    onChange={(e) => {
                      setLoginPassword(e.target.value);
                      if (loginErrors.password) setLoginErrors((p) => ({ ...p, password: undefined }));
                      if (serverError) setServerError(null);
                    }}
                    placeholder="••••••••"
                    className={`w-full rounded-xl border bg-[#0d0e15] py-3 pl-4 pr-11 text-[14px] text-white placeholder-[#50556b] outline-none transition-all duration-200 hover:border-[#32364c] focus:border-pink-500/80 focus:ring-2 focus:ring-pink-500/20 ${
                      showLoginPassword ? '' : 'tracking-wider'
                    } ${loginErrors.password ? 'border-rose-500/80' : 'border-[#232636]'}`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label="Toggle password visibility"
                    className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#646a82] transition-colors hover:text-gray-300 outline-none focus-visible:outline-2 focus-visible:outline-pink-500 focus-visible:outline-offset-2"
                  >
                    {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {loginErrors.password && (
                  <p className="text-xs text-rose-400">{loginErrors.password}</p>
                )}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#9333ea] via-[#c026d3] to-[#f43f8e] px-6 py-3 text-[14px] font-semibold text-white shadow-[0_6px_22px_-4px_rgba(217,70,239,0.45)] transition-all duration-200 hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
                >
                  <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
                  {submitting && <Loader2 className="h-4 w-4 animate-spin text-white" />}
                </button>
              </div>
            </form>

            {showGoogleAuth && (
              <>
                <div className="relative my-5 flex items-center">
                  <div className="flex-grow border-t border-[#232636]" />
                  <span className="mx-3.5 flex-shrink text-xs text-[#737991]">or</span>
                  <div className="flex-grow border-t border-[#232636]" />
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleGoogleAuth}
                  className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[#2a2e40] bg-[#1a1d2a] px-6 py-3 text-[14px] font-medium text-white transition-all duration-200 hover:bg-[#222636] active:scale-[0.99] disabled:opacity-60"
                >
                  <GoogleMark />
                  <span>Continue with Google</span>
                </button>
              </>
            )}

            <footer className="mt-6 text-center">
              <p className="text-[13px] text-[#888ea3]">
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchAuthMode('signup')}
                  className="ml-1 cursor-pointer font-semibold text-[#f43f8e] transition-colors hover:text-pink-400 outline-none focus-visible:outline-2 focus-visible:outline-pink-500 focus-visible:outline-offset-2"
                >
                  Create Account
                </button>
              </p>
            </footer>
          </div>
        )}

        {mode === 'signup' && (
          <div>
            <form onSubmit={handleSignupSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label htmlFor="signupName" className="block text-[13px] font-medium text-gray-300">
                  Full Name
                </label>
                <input
                  ref={signupNameRef}
                  id="signupName"
                  type="text"
                  autoComplete="name"
                  enterKeyHint="next"
                  value={signupName}
                  onChange={(e) => {
                    setSignupName(e.target.value);
                    if (signupErrors.name) setSignupErrors((p) => ({ ...p, name: undefined }));
                    if (serverError) setServerError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && signupName.trim() && !signupIdentifier.trim()) {
                      e.preventDefault();
                      signupIdentifierRef.current?.focus();
                    }
                  }}
                  placeholder="Your name"
                  className={`w-full rounded-xl border bg-[#0d0e15] px-4 py-3 text-[14px] text-white placeholder-[#50556b] outline-none transition-all duration-200 hover:border-[#32364c] focus:border-pink-500/80 focus:ring-2 focus:ring-pink-500/20 ${
                    signupErrors.name ? 'border-rose-500/80' : 'border-[#232636]'
                  }`}
                  required
                />
                {signupErrors.name && <p className="text-xs text-rose-400">{signupErrors.name}</p>}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="signupIdentifier" className="block text-[13px] font-medium text-gray-300">
                  Email or Phone Number
                </label>
                <input
                  ref={signupIdentifierRef}
                  id="signupIdentifier"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="next"
                  value={signupIdentifier}
                  onChange={(e) => {
                    setSignupIdentifier(e.target.value);
                    if (signupErrors.identifier)
                      setSignupErrors((p) => ({ ...p, identifier: undefined }));
                    if (serverError) setServerError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && signupIdentifier.trim() && !signupPassword) {
                      e.preventDefault();
                      signupPasswordRef.current?.focus();
                    }
                  }}
                  placeholder="Email or phone number"
                  className={`w-full rounded-xl border bg-[#0d0e15] px-4 py-3 text-[14px] text-white placeholder-[#50556b] outline-none transition-all duration-200 hover:border-[#32364c] focus:border-pink-500/80 focus:ring-2 focus:ring-pink-500/20 ${
                    signupErrors.identifier ? 'border-rose-500/80' : 'border-[#232636]'
                  }`}
                  required
                />
                {signupErrors.identifier && (
                  <p className="text-xs text-rose-400">{signupErrors.identifier}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="signupPassword" className="block text-[13px] font-medium text-gray-300">
                  Password
                </label>
                <div className="relative">
                  <input
                    ref={signupPasswordRef}
                    id="signupPassword"
                    type={showSignupPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="done"
                    value={signupPassword}
                    onChange={(e) => {
                      setSignupPassword(e.target.value);
                      if (signupErrors.password) setSignupErrors((p) => ({ ...p, password: undefined }));
                      if (serverError) setServerError(null);
                    }}
                    placeholder="Create password"
                    className={`w-full rounded-xl border bg-[#0d0e15] py-3 pl-4 pr-11 text-[14px] text-white placeholder-[#50556b] outline-none transition-all duration-200 hover:border-[#32364c] focus:border-pink-500/80 focus:ring-2 focus:ring-pink-500/20 ${
                      showSignupPassword ? '' : 'tracking-wider'
                    } ${signupErrors.password ? 'border-rose-500/80' : 'border-[#232636]'}`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignupPassword((prev) => !prev)}
                    aria-label="Toggle password visibility"
                    className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#646a82] transition-colors hover:text-gray-300 outline-none focus-visible:outline-2 focus-visible:outline-pink-500 focus-visible:outline-offset-2"
                  >
                    {showSignupPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {signupErrors.password && (
                  <p className="text-xs text-rose-400">{signupErrors.password}</p>
                )}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#9333ea] via-[#c026d3] to-[#f43f8e] px-6 py-3 text-[14px] font-semibold text-white shadow-[0_6px_22px_-4px_rgba(217,70,239,0.45)] transition-all duration-200 hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
                >
                  <span>{submitting ? 'Creating...' : 'Create Account'}</span>
                  {submitting && <Loader2 className="h-4 w-4 animate-spin text-white" />}
                </button>
              </div>
            </form>

            {showGoogleAuth && (
              <>
                <div className="relative my-5 flex items-center">
                  <div className="flex-grow border-t border-[#232636]" />
                  <span className="mx-3.5 flex-shrink text-xs text-[#737991]">or</span>
                  <div className="flex-grow border-t border-[#232636]" />
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleGoogleAuth}
                  className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[#2a2e40] bg-[#1a1d2a] px-6 py-3 text-[14px] font-medium text-white transition-all duration-200 hover:bg-[#222636] active:scale-[0.99] disabled:opacity-60"
                >
                  <GoogleMark />
                  <span>Continue with Google</span>
                </button>
              </>
            )}

            <footer className="mt-6 text-center">
              <p className="text-[13px] text-[#888ea3]">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchAuthMode('signin')}
                  className="ml-1 cursor-pointer font-semibold text-[#f43f8e] transition-colors hover:text-pink-400 outline-none focus-visible:outline-2 focus-visible:outline-pink-500 focus-visible:outline-offset-2"
                >
                  Sign In
                </button>
              </p>
            </footer>
          </div>
        )}

        {mode === 'reset' && (
          <div className="space-y-5">
            <form onSubmit={handleRequestReset} className="space-y-3">
              <label htmlFor="resetEmail" className="block text-[13px] font-medium text-gray-300">
                Account Email
              </label>
              <div className="flex gap-2">
                <input
                  ref={resetEmailRef}
                  id="resetEmail"
                  type="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="send"
                  required
                  value={resetEmail}
                  onChange={(e) => {
                    setResetEmail(e.target.value);
                    if (serverError) setServerError(null);
                  }}
                  placeholder="you@example.com"
                  className="flex-1 rounded-xl border border-[#232636] bg-[#0d0e15] px-4 py-2.5 text-[14px] text-white placeholder-[#50556b] outline-none transition focus:border-pink-500/80 focus:ring-2 focus:ring-pink-500/20"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="shrink-0 rounded-xl border border-[#2a2e40] bg-[#1a1d2a] px-4 text-xs font-semibold text-white transition hover:bg-[#222636]"
                >
                  Send
                </button>
              </div>
              {issuedTokenHint && (
                <p className="break-all font-mono-num text-[11px] text-pink-300">
                  Recovery token: {issuedTokenHint}
                </p>
              )}
            </form>

            <form onSubmit={handleConfirmReset} className="space-y-3 border-t border-[#232636] pt-4">
              <div className="space-y-1.5">
                <label htmlFor="resetTokenInput" className="block text-[13px] font-medium text-gray-300">
                  Reset Token
                </label>
                <input
                  id="resetTokenInput"
                  type="text"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="next"
                  required
                  value={resetToken}
                  onChange={(e) => {
                    setResetToken(e.target.value);
                    if (serverError) setServerError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && resetToken.trim() && !newPassword) {
                      e.preventDefault();
                      resetNewPwdRef.current?.focus();
                    }
                  }}
                  placeholder="Paste reset token"
                  className="w-full rounded-xl border border-[#232636] bg-[#0d0e15] px-4 py-2.5 text-[14px] text-white placeholder-[#50556b] outline-none focus:border-pink-500/80"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="resetNewPwd" className="block text-[13px] font-medium text-gray-300">
                  New Password
                </label>
                <div className="relative">
                  <input
                    ref={resetNewPwdRef}
                    id="resetNewPwd"
                    type={showNewPassword ? 'text' : 'password'}
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="done"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (serverError) setServerError(null);
                    }}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-[#232636] bg-[#0d0e15] py-2.5 pl-4 pr-11 text-[14px] text-white placeholder-[#50556b] outline-none focus:border-pink-500/80"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((p) => !p)}
                    aria-label="Toggle password visibility"
                    className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#646a82] hover:text-gray-300 outline-none focus-visible:outline-2 focus-visible:outline-pink-500 focus-visible:outline-offset-2"
                  >
                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-gradient-to-r from-[#9333ea] via-[#c026d3] to-[#f43f8e] px-6 py-3 text-[14px] font-semibold text-white shadow-[0_6px_22px_-4px_rgba(217,70,239,0.45)] transition hover:brightness-110"
              >
                {submitting ? 'Updating...' : 'Update Password'}
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                setServerError(null);
                setMode('signin');
              }}
              className="w-full text-center text-[13px] font-medium text-[#888ea3] hover:text-white"
            >
              Back to Sign In
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

export function LoginPage({ navigate }: AuthPageProps) {
  return <AuthScreen initialMode="signin" navigate={navigate} />;
}

export function RegisterPage({ navigate }: AuthPageProps) {
  return <AuthScreen initialMode="signup" navigate={navigate} />;
}

function GoogleMark() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}
