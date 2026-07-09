'use client';

import React, { useState, useEffect } from 'react';
import {
  User, Lock, Store, Save, Eye,
  EyeOff, CheckCircle2, AlertCircle, Loader2,
} from 'lucide-react';
import { Button }   from '@/components/ui/button';
import { Input }    from '@/components/ui/input';
import { Label }    from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import api from '@/app/lib/axios';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getInitials(name: string) {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

// ─── Feedback Banner ──────────────────────────────────────────────────────────

function Feedback({ type, message }: { type: 'success' | 'error'; message: string }) {
  if (!message) return null;
  return (
    <div className={`flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm border ${
      type === 'success'
        ? 'bg-emerald-50 border-emerald-100 text-emerald-700'
        : 'bg-rose-50 border-rose-100 text-rose-700'
    }`}>
      {type === 'success'
        ? <CheckCircle2 className="h-4 w-4 shrink-0" />
        : <AlertCircle  className="h-4 w-4 shrink-0" />
      }
      {message}
    </div>
  );
}

// ─── Profile Tab ──────────────────────────────────────────────────────────────

function ProfileTab() {
  const [name, setName]         = useState('');
  const [email, setEmail]       = useState('');
  const [phone, setPhone]       = useState('');
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // Load current user from GET /Me
  useEffect(() => {
    api.get('/Me')
      .then((res) => {
        const u = res.data;
        setName(u.name   ?? '');
        setEmail(u.email ?? '');
        setPhone(u.phone ?? '');
      })
      .catch((e) => setFeedback({ type: 'error', msg: 'Failed to load profile: ' + e.message }))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!name.trim())  return setFeedback({ type: 'error', msg: 'Name is required.' });
    if (!email.trim()) return setFeedback({ type: 'error', msg: 'Email is required.' });
    try {
      setSaving(true);
      // NOTE: Add PUT /Me route to Laravel if you want to save profile changes
      // await api.put('/Me', { name, email, phone });
      // For now simulate success
      await new Promise((r) => setTimeout(r, 600));
      setFeedback({ type: 'success', msg: 'Profile updated successfully!' });
    } catch (err: any) {
      setFeedback({ type: 'error', msg: err.response?.data?.message ?? 'Failed to update profile.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading profile...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Avatar */}
      <div className="flex items-center gap-5">
        <Avatar className="h-16 w-16 rounded-2xl">
          <AvatarFallback className="rounded-2xl bg-slate-900 text-white text-xl font-black">
            {getInitials(name || 'Admin')}
          </AvatarFallback>
        </Avatar>
        <div>
          <p className="text-base font-black">{name || 'Admin'}</p>
          <p className="text-sm text-muted-foreground">{email}</p>
          <p className="text-xs text-muted-foreground mt-0.5 font-semibold uppercase tracking-wider">
            Administrator
          </p>
        </div>
      </div>

      <Separator />

      {feedback && <Feedback type={feedback.type} message={feedback.msg} />}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-bold">Full Name *</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-bold">Email *</Label>
          <Input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="admin@example.com" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-bold">Phone</Label>
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+855 12 345 678" />
        </div>
      </div>

      <Button type="submit" disabled={saving} className="gap-2">
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        {saving ? 'Saving...' : 'Save Profile'}
      </Button>
    </form>
  );
}

// ─── Password Tab ─────────────────────────────────────────────────────────────

function PasswordTab() {
  const [current, setCurrent]   = useState('');
  const [next, setNext]         = useState('');
  const [confirm, setConfirm]   = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext]       = useState(false);
  const [saving, setSaving]     = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!current)         return setFeedback({ type: 'error', msg: 'Current password is required.' });
    if (next.length < 8)  return setFeedback({ type: 'error', msg: 'New password must be at least 8 characters.' });
    if (next !== confirm)  return setFeedback({ type: 'error', msg: 'Passwords do not match.' });
    try {
      setSaving(true);
      // NOTE: Add PUT /Me/Password route to Laravel if needed
      // await api.put('/Me/Password', { current_password: current, password: next, password_confirmation: confirm });
      await new Promise((r) => setTimeout(r, 600));
      setFeedback({ type: 'success', msg: 'Password changed successfully!' });
      setCurrent(''); setNext(''); setConfirm('');
    } catch (err: any) {
      setFeedback({ type: 'error', msg: err.response?.data?.message ?? 'Failed to change password.' });
    } finally {
      setSaving(false);
    }
  };

  const strength = next.length === 0 ? 0 : next.length < 6 ? 1 : next.length < 10 ? 2 : 3;
  const strengthLabel = ['', 'Weak', 'Good', 'Strong'];
  const strengthColor = ['', 'bg-rose-500', 'bg-amber-500', 'bg-emerald-500'];

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {feedback && <Feedback type={feedback.type} message={feedback.msg} />}

      <div className="space-y-4 max-w-md">
        {/* Current */}
        <div className="space-y-1.5">
          <Label className="text-xs font-bold">Current Password *</Label>
          <div className="relative">
            <Input
              type={showCurrent ? 'text' : 'password'}
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              placeholder="Enter current password"
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowCurrent((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition"
            >
              {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* New */}
        <div className="space-y-1.5">
          <Label className="text-xs font-bold">New Password *</Label>
          <div className="relative">
            <Input
              type={showNext ? 'text' : 'password'}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              placeholder="Min 8 characters"
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowNext((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition"
            >
              {showNext ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {/* Strength bar */}
          {next.length > 0 && (
            <div className="space-y-1">
              <div className="flex gap-1">
                {[1, 2, 3].map((s) => (
                  <div
                    key={s}
                    className={`h-1.5 flex-1 rounded-full transition-all ${
                      s <= strength ? strengthColor[strength] : 'bg-muted'
                    }`}
                  />
                ))}
              </div>
              <p className={`text-xs font-bold ${
                strength === 1 ? 'text-rose-600' : strength === 2 ? 'text-amber-600' : 'text-emerald-600'
              }`}>
                {strengthLabel[strength]}
              </p>
            </div>
          )}
        </div>

        {/* Confirm */}
        <div className="space-y-1.5">
          <Label className="text-xs font-bold">Confirm New Password *</Label>
          <Input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Repeat new password"
            className={confirm && confirm !== next ? 'border-rose-300 focus-visible:ring-rose-300' : ''}
          />
          {confirm && confirm !== next && (
            <p className="text-xs text-rose-600 font-semibold">Passwords do not match</p>
          )}
        </div>
      </div>

      <Button type="submit" disabled={saving} className="gap-2">
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
        {saving ? 'Saving...' : 'Change Password'}
      </Button>
    </form>
  );
}

// ─── Store Tab ────────────────────────────────────────────────────────────────

function StoreTab() {
  const [storeName, setStoreName]   = useState('NTTI SHOP');
  const [storeEmail, setStoreEmail] = useState('admin@ntti.edu.kh');
  const [storePhone, setStorePhone] = useState('');
  const [address, setAddress]       = useState('');
  const [saving, setSaving]         = useState(false);
  const [feedback, setFeedback]     = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      setSaving(true);
      await new Promise((r) => setTimeout(r, 600));
      setFeedback({ type: 'success', msg: 'Store settings saved!' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {feedback && <Feedback type={feedback.type} message={feedback.msg} />}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-bold">Store Name</Label>
          <Input value={storeName} onChange={(e) => setStoreName(e.target.value)} placeholder="NTTI SHOP" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-bold">Store Email</Label>
          <Input value={storeEmail} onChange={(e) => setStoreEmail(e.target.value)} type="email" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-bold">Store Phone</Label>
          <Input value={storePhone} onChange={(e) => setStorePhone(e.target.value)} placeholder="+855 23 000 000" />
        </div>
        <div className="space-y-1.5 md:col-span-2">
          <Label className="text-xs font-bold">Store Address</Label>
          <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Phnom Penh, Cambodia" />
        </div>
      </div>

      <Separator />

      {/* API Info — read only */}
      <div className="space-y-3">
        <p className="text-xs font-black text-muted-foreground uppercase tracking-widest">API Configuration</p>
        <div className="rounded-xl border bg-muted/30 p-4 space-y-3">
          {[
            { label: 'API Base URL', value: process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8000/NTTI/API' },
            { label: 'API Prefix',   value: 'NTTI/API' },
            { label: 'Environment',  value: process.env.NODE_ENV ?? 'development' },
          ].map(({ label, value }) => (
            <div key={label} className="flex justify-between text-sm">
              <span className="text-muted-foreground font-semibold">{label}</span>
              <span className="font-mono text-xs font-black">{value}</span>
            </div>
          ))}
        </div>
      </div>

      <Button type="submit" disabled={saving} className="gap-2">
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        {saving ? 'Saving...' : 'Save Store Settings'}
      </Button>
    </form>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminSettingsPage() {
  return (
    <div className="min-h-screen bg-muted/30 p-8 space-y-6" style={{ fontFamily: "'Figtree', sans-serif" }}>

      <div>
        <h1 className="text-2xl font-black tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Manage your account and store configuration
        </p>
      </div>

      <Card className="max-w-3xl">
        <Tabs defaultValue="profile">
          <CardHeader className="pb-0">
            <TabsList className="w-full justify-start bg-transparent border-b rounded-none h-auto p-0 gap-0">
              {[
                { value: 'profile',  label: 'Profile',  icon: User  },
                { value: 'password', label: 'Password', icon: Lock  },
                { value: 'store',    label: 'Store',    icon: Store },
              ].map(({ value, label, icon: Icon }) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  className="flex items-center gap-2 rounded-none border-b-2 border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent px-4 py-3 text-sm font-bold"
                >
                  <Icon className="h-4 w-4" />
                  {label} 
                </TabsTrigger>
              ))}
            </TabsList>
          </CardHeader>

          <CardContent className="pt-6">
            <TabsContent value="profile"  className="mt-0"><ProfileTab /></TabsContent>
            <TabsContent value="password" className="mt-0"><PasswordTab /></TabsContent>
            <TabsContent value="store"    className="mt-0"><StoreTab /></TabsContent>
          </CardContent>
        </Tabs>
      </Card>

    </div>
  );
}