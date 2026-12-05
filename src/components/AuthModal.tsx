import React, { useState, useEffect } from 'react';
import { X, Lock, Mail, User as UserIcon, AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import {
  registerWithEmailPassword,
  loginWithEmailPassword,
  loginWithGooglePopup,
  firebaseConfig,
  type AppUserProfile,
} from '../firebase';
import type { CatalogItem } from '../data/catalog';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: 'signin' | 'signup';
  initialEmail?: string;
  pendingTitle?: CatalogItem | null;
  onClose: () => void;
  onSuccess: (user: AppUserProfile) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode,
  initialEmail = '',
  pendingTitle,
  onClose,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
    if (initialEmail) {
      setEmail(initialEmail);
    }
    setErrorMsg(null);
  }, [initialMode, initialEmail, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      let profile: AppUserProfile;
      if (mode === 'signup') {
        profile = await registerWithEmailPassword(email, password, displayName);
      } else {
        profile = await loginWithEmailPassword(email, password);
      }
      onSuccess(profile);
    } catch (err: unknown) {
      const firebaseErr = err as { code?: string; message?: string };
      if (firebaseErr.code === 'auth/email-already-in-use') {
        setErrorMsg('This email is already registered. Switch to Sign In below.');
      } else if (
        firebaseErr.code === 'auth/invalid-credential' ||
        firebaseErr.code === 'auth/wrong-password' ||
        firebaseErr.code === 'auth/user-not-found'
      ) {
        setErrorMsg('Invalid email or password. Try creating an account if you are new.');
      } else {
        setErrorMsg(firebaseErr.message || 'Authentication failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const profile = await loginWithGooglePopup();
      onSuccess(profile);
    } catch (err: unknown) {
      const firebaseErr = err as { message?: string };
      setErrorMsg(firebaseErr.message || 'Google Sign-In was cancelled or failed.');
    } finally {
      setLoading(false);
    }
  };

  const fillQuickTestAccount = () => {
    setEmail('member@netstream.tv');
    setPassword('NetStream2026!');
    if (mode === 'signup' && !displayName) {
      setDisplayName('Cinema Member');
    }
    setErrorMsg(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-md bg-[#181818] border border-neutral-800 rounded-md p-8 shadow-2xl text-neutral-100">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication modal"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-neutral-900/80 hover:bg-neutral-800 flex items-center justify-center text-neutral-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {pendingTitle && (
          <div className="mb-5 p-3.5 rounded bg-neutral-900 border border-neutral-800 flex items-center gap-3">
            <div className="w-10 h-14 rounded overflow-hidden shrink-0 bg-neutral-800">
              <img
                src={pendingTitle.posterUrl}
                alt={pendingTitle.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[#E50914] font-semibold">Member Access Required</p>
              <p className="text-sm font-semibold text-white truncate">
                Sign in to stream &ldquo;{pendingTitle.title}&rdquo;
              </p>
              <p className="text-xs text-neutral-400 font-mono-code">
                IMDB {pendingTitle.imdbId} · TMDB {pendingTitle.tmdbId}
              </p>
            </div>
          </div>
        )}

        <h2 className="font-display text-3xl tracking-wide text-white mb-1">
          {mode === 'signin' ? 'Sign In to NetStream' : 'Create Member Account'}
        </h2>
        <p className="text-sm text-neutral-400 mb-6">
          {mode === 'signin'
            ? 'Enter your Firebase Email & Password credentials to unlock the full catalog and multi-server player.'
            : 'Register with Email & Password via Firebase Authentication for instant streaming access.'}
        </p>

        {errorMsg && (
          <div className="mb-4 p-3 rounded bg-[#E50914]/15 border border-[#E50914]/40 flex items-start gap-2.5 text-xs text-red-200">
            <AlertCircle className="w-4 h-4 text-[#E50914] shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                Profile Name
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Alex Mercer"
                  className="w-full pl-10 pr-4 py-2.5 bg-[#222222] border border-neutral-700 rounded text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#E50914]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-2.5 bg-[#222222] border border-neutral-700 rounded text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#E50914]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-neutral-300">
                Password (min. 6 characters)
              </label>
              <button
                type="button"
                onClick={fillQuickTestAccount}
                className="text-xs text-neutral-400 hover:text-white underline transition-colors whitespace-nowrap shrink-0"
              >
                Auto-fill demo credentials
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 bg-[#222222] border border-neutral-700 rounded text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#E50914]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 bg-[#E50914] hover:bg-[#f6121d] disabled:opacity-50 text-white text-sm font-semibold rounded flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>
              {loading
                ? 'Authenticating...'
                : mode === 'signin'
                  ? 'Sign In with Email'
                  : 'Create Account & Start Watching'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="my-4 flex items-center gap-3 text-xs text-neutral-500">
          <div className="h-px flex-1 bg-neutral-800" />
          <span>OR</span>
          <div className="h-px flex-1 bg-neutral-800" />
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full py-2.5 px-4 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 text-xs font-medium rounded flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ShieldCheck className="w-4 h-4 text-[#E50914]" />
          <span>Continue with Firebase Google Popup</span>
        </button>

        <div className="mt-6 pt-4 border-t border-neutral-800 flex items-center justify-between text-xs text-neutral-400">
          <span>
            {mode === 'signin' ? 'New to NetStream?' : 'Already have an account?'}
          </span>
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'signin' ? 'signup' : 'signin');
              setErrorMsg(null);
            }}
            className="text-white font-semibold hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            {mode === 'signin' ? 'Sign up now' : 'Sign in instead'}
          </button>
        </div>

        <div className="mt-4 p-3 rounded bg-neutral-900/90 border border-neutral-800 text-[11px] text-neutral-400 leading-relaxed">
          <p className="font-medium text-neutral-300 mb-0.5">
            Firebase Project: <span className="font-mono-code">{firebaseConfig.projectId}</span>
          </p>
          <p>
            To enable cloud Email/Password persistence in your Firebase project, open the{' '}
            <a
              href={`https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-neutral-200 underline hover:text-white"
            >
              Firebase Console Authentication Providers
            </a>{' '}
            and toggle on <strong>Email/Password</strong>.
          </p>
        </div>
      </div>
    </div>
  );
};
