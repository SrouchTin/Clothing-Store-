'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Eye, EyeOff, Loader2, AlertCircle,
  ShoppingBag, CheckCircle2,
} from 'lucide-react';
import { Button }    from '@/components/ui/button';
import { Input }     from '@/components/ui/input';
import { Label }     from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
  Card, CardContent, CardHeader,
  CardTitle, CardDescription,
} from '@/components/ui/card';
import api from '@/app/lib/axios';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const API_BASE = 'http://127.0.0.1:8000';

// ─── Google Icon SVG ──────────────────────────────────────────────────────────

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}

// ─── Password strength helper ─────────────────────────────────────────────────

function getStrength(pw: string): { level: 0 | 1 | 2 | 3; label: string; color: string } {
  if (pw.length === 0) return { level: 0, label: '', color: '' };
  if (pw.length < 6)   return { level: 1, label: 'Weak',   color: 'bg-rose-500' };
  if (pw.length < 10)  return { level: 2, label: 'Good',   color: 'bg-amber-500' };
  return { level: 3, label: 'Strong', color: 'bg-emerald-500' };
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName]               = useState('');
  const [email, setEmail]             = useState('');
  const [phone, setPhone]             = useState('');
  const [password, setPassword]       = useState('');
  const [confirmPw, setConfirmPw]     = useState('');
  const [showPw, setShowPw]           = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState('');
  const [success, setSuccess]         = useState(false);

  const strength = getStrength(password);

  // ── Validation ──────────────────────────────────────────────────────────────
  const validate = (): string | null => {
    if (!name.trim())            return 'Full name is required.';
    if (!email.trim())           return 'Email is required.';
    if (!/^\S+@\S+\.\S+$/.test(email)) return 'Enter a valid email address.';
    if (!password)               return 'Password is required.';
    if (password.length < 6)     return 'Password must be at least 6 characters.';
    if (password !== confirmPw)  return 'Passwords do not match.';
    return null;
  };

  // ── Submit ──────────────────────────────────────────────────────────────────
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const validationError = validate();
    if (validationError) return setError(validationError);

    try {
      setLoading(true);
      const res = await api.post('/Register', {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password,
        password_confirmation: confirmPw,
      });

      // If API returns a token immediately, log the user in
      const { token, user } = res.data ?? {};
      if (token) {
        localStorage.setItem('token', token);
        if (user?.name)  localStorage.setItem('user_name',  user.name);
        if (user?.email) localStorage.setItem('user_email', user.email);
        if (user?.role)  localStorage.setItem('user_role',  user.role);
      }

      setSuccess(true);
      setTimeout(() => {
        if (token) {
          router.replace('/products');
        } else {
          router.replace('/login');
        }
      }, 1500);
    } catch (err: any) {
      const apiErrors = err.response?.data?.errors;
      if (apiErrors) {
        const firstError = Object.values(apiErrors)[0];
        setError(Array.isArray(firstError) ? firstError[0] : String(firstError));
      } else {
        setError(err.response?.data?.message ?? 'Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Google OAuth ────────────────────────────────────────────────────────────
  const handleGoogle = () => {
    window.location.href = `${API_BASE}/Auth/Google/Redirect`;
  };

  // ── Success screen ──────────────────────────────────────────────────────────
  if (success) {
    return (
      <div
        className="min-h-screen bg-muted/30 flex items-center justify-center p-4"
        style={{ fontFamily: "'Figtree', sans-serif" }}
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 border border-emerald-100">
            <CheckCircle2 className="h-8 w-8 text-emerald-500" />
          </div>
          <h2 className="text-xl font-black">Account created!</h2>
          <p className="text-sm text-muted-foreground">Redirecting…</p>
        </div>
      </div>
    );
  }

  // ── Main render ──────────────────────────────────────────────────────────────
  return (
    <div
      className="min-h-screen bg-muted/30 flex items-center justify-center p-4"
      style={{ fontFamily: "'Figtree', sans-serif" }}
    >
      <div className="w-full max-w-md space-y-6">

        {/* Brand */}
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-foreground">
            <ShoppingBag className="h-6 w-6 text-background" />
          </div>
          <h1 className="text-2xl font-black tracking-tight">NTTI SHOP</h1>
          <p className="text-sm text-muted-foreground">Create your account</p>
        </div>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-black">Get started</CardTitle>
            <CardDescription>Fill in your details to create an account</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2.5 rounded-xl bg-rose-50 border border-rose-100 px-4 py-3 text-sm text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            {/* Register form */}
            <form onSubmit={handleRegister} className="space-y-4">

              {/* Name */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Full Name</Label>
                <Input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Chan Dara"
                  autoComplete="name"
                />
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Email</Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </div>

              {/* Phone (optional) */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">
                  Phone <span className="text-muted-foreground font-normal">(optional)</span>
                </Label>
                <Input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+855 12 345 678"
                  autoComplete="tel"
                />
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Password</Label>
                <div className="relative">
                  <Input
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    autoComplete="new-password"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {/* Strength meter */}
                {password.length > 0 && (
                  <div className="space-y-1 pt-1">
                    <div className="flex gap-1">
                      {[1, 2, 3].map((s) => (
                        <div
                          key={s}
                          className={`h-1.5 flex-1 rounded-full transition-all ${
                            s <= strength.level ? strength.color : 'bg-muted'
                          }`}
                        />
                      ))}
                    </div>
                    <p className={`text-xs font-bold ${
                      strength.level === 1 ? 'text-rose-600'
                      : strength.level === 2 ? 'text-amber-600'
                      : 'text-emerald-600'
                    }`}>
                      {strength.label}
                    </p>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Confirm Password</Label>
                <div className="relative">
                  <Input
                    type={showConfirmPw ? 'text' : 'password'}
                    value={confirmPw}
                    onChange={(e) => setConfirmPw(e.target.value)}
                    placeholder="Repeat your password"
                    autoComplete="new-password"
                    className={`pr-10 ${
                      confirmPw && confirmPw !== password
                        ? 'border-rose-300 focus-visible:ring-rose-300'
                        : ''
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition"
                  >
                    {showConfirmPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {confirmPw && confirmPw !== password && (
                  <p className="text-xs text-rose-600 font-semibold">Passwords do not match</p>
                )}
              </div>

              <Button type="submit" disabled={loading} className="w-full font-bold">
                {loading
                  ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Creating account…</>
                  : 'Create Account'
                }
              </Button>
            </form>

            {/* Divider */}
            <div className="flex items-center gap-3">
              <Separator className="flex-1" />
              <span className="text-xs text-muted-foreground font-semibold">or continue with</span>
              <Separator className="flex-1" />
            </div>

            {/* Google Sign Up */}
            <Button
              type="button"
              variant="outline"
              onClick={handleGoogle}
              className="w-full gap-2 font-semibold"
            >
              <GoogleIcon />
              Continue with Google
            </Button>

            {/* Terms */}
            <p className="text-center text-xs text-muted-foreground leading-relaxed">
              By signing up, you agree to our{' '}
              <Link href="/terms" className="underline underline-offset-2 hover:text-foreground">Terms</Link>
              {' '}and{' '}
              <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">Privacy Policy</Link>.
            </p>

            {/* Login link */}
            <p className="text-center text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link href="/login" className="font-bold text-foreground hover:underline underline-offset-4">
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}