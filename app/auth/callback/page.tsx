'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';

// ─── This page handles the redirect from Laravel after OAuth ─────────────────
// URL format: /auth/callback?token=xxx&name=xxx&email=xxx&provider=google

export default function AuthCallbackPage() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const token    = searchParams.get('token');
    const error    = searchParams.get('error');
    const name     = searchParams.get('name');
    const email    = searchParams.get('email');
    const avatar   = searchParams.get('avatar');
    const provider = searchParams.get('provider');

    // Handle error from Laravel
    if (error) {
      setStatus('error');
      setMessage(decodeURIComponent(error));
      setTimeout(() => router.replace('/login'), 3000);
      return;
    }

    // Handle missing token
    if (!token) {
      setStatus('error');
      setMessage('Authentication failed — no token received.');
      setTimeout(() => router.replace('/login'), 3000);
      return;
    }

    // Store token and user info
    try {
      localStorage.setItem('token', token);
      if (name)   localStorage.setItem('user_name',   decodeURIComponent(name));
      if (email)  localStorage.setItem('user_email',  decodeURIComponent(email));
      if (avatar) localStorage.setItem('user_avatar', decodeURIComponent(avatar));

      setStatus('success');
      setMessage(`Signed in with ${provider ?? 'social account'} successfully!`);

      // Redirect to home/products page after short delay
      setTimeout(() => router.replace('/products'), 1500);
    } catch {
      setStatus('error');
      setMessage('Failed to save session. Please try again.');
      setTimeout(() => router.replace('/login'), 3000);
    }
  }, [searchParams, router]);

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-muted/30"
      style={{ fontFamily: "'Figtree', sans-serif" }}
    >
      <div className="flex flex-col items-center gap-4 text-center p-8">
        {status === 'loading' && (
          <>
            <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
            <p className="text-sm font-semibold text-muted-foreground">
              Completing sign in…
            </p>
          </>
        )}
        {status === 'success' && (
          <>
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 border border-emerald-100">
              <CheckCircle2 className="h-8 w-8 text-emerald-500" />
            </div>
            <p className="text-base font-black">{message}</p>
            <p className="text-sm text-muted-foreground">Redirecting…</p>
          </>
        )}
        {status === 'error' && (
          <>
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 border border-rose-100">
              <XCircle className="h-8 w-8 text-rose-500" />
            </div>
            <p className="text-base font-black text-rose-700">Sign in failed</p>
            <p className="text-sm text-muted-foreground">{message}</p>
            <p className="text-xs text-muted-foreground">Redirecting to login…</p>
          </>
        )}
      </div>
    </div>
  );
}