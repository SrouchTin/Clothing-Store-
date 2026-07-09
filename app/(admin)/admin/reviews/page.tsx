'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  RefreshCw, Search, Star, Trash2,
  MessageSquare, AlertTriangle, ImageIcon,
  ThumbsUp, ThumbsDown, Filter,
} from 'lucide-react';
import { Button }   from '@/components/ui/button';
import { Input }    from '@/components/ui/input';
import { Badge }    from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import type { Review } from './types';
import { fetchAdminReviews, deleteReview } from './ReviewApi';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(str: string) {
  return new Date(str).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

function getInitials(name: string) {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

const SERVER_BASE = (process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8000/NTTI/API').replace('/NTTI/API', '').replace('/api', '');
function resolveImg(url: string | undefined) {
  if (!url) return null;
  const clean = url.startsWith('/') ? url.slice(1) : url; return `${SERVER_BASE}/${clean}`;
}

// ─── Star Rating ──────────────────────────────────────────────────────────────

function StarRating({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'lg' }) {
  const cls = size === 'lg' ? 'h-5 w-5' : 'h-3.5 w-3.5';
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={`${cls} ${s <= rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30'}`}
        />
      ))}
    </div>
  );
}

// ─── Rating badge color ───────────────────────────────────────────────────────

function ratingVariant(r: number): 'default' | 'secondary' | 'destructive' | 'outline' {
  if (r >= 4) return 'default';
  if (r === 3) return 'secondary';
  return 'destructive';
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminReviewsPage() {
  const [reviews, setReviews]           = useState<Review[]>([]);
  const [loading, setLoading]           = useState(true);
  const [refreshing, setRefreshing]     = useState(false);
  const [search, setSearch]             = useState('');
  const [ratingFilter, setRatingFilter] = useState<string>('all');
  const [deleteTarget, setDeleteTarget] = useState<Review | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // ── Load ──────────────────────────────────────────────────────────────────
  const load = useCallback(async (soft = false) => {
    try {
      soft ? setRefreshing(true) : setLoading(true);
      setReviews(await fetchAdminReviews());
    } catch (err) {
      console.error('Failed to load reviews:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleteLoading(true);
      await deleteReview(deleteTarget.id);
      setReviews((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      console.error('Delete error:', err);
    } finally {
      setDeleteLoading(false);
    }
  };

  // ── Stats ─────────────────────────────────────────────────────────────────
  const avgRating   = reviews.length
    ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
    : 0;
  const positive    = reviews.filter((r) => r.rating >= 4).length;
  const negative    = reviews.filter((r) => r.rating <= 2).length;

  // ── Filters ───────────────────────────────────────────────────────────────
  const filtered = reviews.filter((r) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      (r.user?.name ?? '').toLowerCase().includes(q) ||
      (r.product?.name ?? '').toLowerCase().includes(q) ||
      (r.comment ?? '').toLowerCase().includes(q);
    const matchRating =
      ratingFilter === 'all' || String(r.rating) === ratingFilter;
    return matchSearch && matchRating;
  });

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-muted/30 p-8 space-y-6" style={{ fontFamily: "'Figtree', sans-serif" }}>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Reviews</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {reviews.length} total · avg {avgRating.toFixed(1)} ★
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => load(true)} disabled={refreshing}>
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Avg Rating',      value: `${avgRating.toFixed(1)} / 5`,  icon: Star,        cls: 'text-amber-500',   bg: 'bg-amber-50'   },
          { label: 'Positive (4-5★)', value: positive,                        icon: ThumbsUp,    cls: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Negative (1-2★)', value: negative,                        icon: ThumbsDown,  cls: 'text-rose-600',    bg: 'bg-rose-50'    },
        ].map(({ label, value, icon: Icon, cls, bg }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-semibold text-muted-foreground">{label}</CardTitle>
              <div className={`h-8 w-8 flex items-center justify-center rounded-xl ${bg}`}>
                <Icon className={`h-4 w-4 ${cls}`} />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-black">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer, product or comment..."
            className="pl-10"
          />
        </div>

        <Select value={ratingFilter} onValueChange={setRatingFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="All Ratings" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Ratings</SelectItem>
            <SelectItem value="5">⭐⭐⭐⭐⭐ 5 Stars</SelectItem>
            <SelectItem value="4">⭐⭐⭐⭐ 4 Stars</SelectItem>
            <SelectItem value="3">⭐⭐⭐ 3 Stars</SelectItem>
            <SelectItem value="2">⭐⭐ 2 Stars</SelectItem>
            <SelectItem value="1">⭐ 1 Star</SelectItem>
          </SelectContent>
        </Select>

        {filtered.length !== reviews.length && (
          <span className="text-xs text-muted-foreground">
            Showing {filtered.length} of {reviews.length}
          </span>
        )}
      </div>

      {/* Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Rating</TableHead>
              <TableHead>Comment</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-20 text-muted-foreground">
                  <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2" />
                  Loading reviews...
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-20 text-muted-foreground">
                  <MessageSquare className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p className="font-semibold">No reviews found</p>
                  <p className="text-sm mt-1">
                    {search || ratingFilter !== 'all' ? 'Try adjusting your filters' : 'No reviews yet'}
                  </p>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((review) => {
                const imgUrl = resolveImg(
                  review.product?.images?.find((i) => i.is_primary)?.image_url ??
                  review.product?.images?.[0]?.image_url
                );
                return (
                  <TableRow key={review.id} className="hover:bg-muted/50 align-top">

                    {/* Customer */}
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <Avatar className="h-8 w-8 rounded-lg shrink-0">
                          <AvatarFallback className="rounded-lg bg-slate-900 text-white text-xs font-black">
                            {getInitials(review.user?.name ?? '?')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-bold">{review.user?.name ?? '—'}</p>
                          <p className="text-[10px] text-muted-foreground">{review.user?.email ?? ''}</p>
                        </div>
                      </div>
                    </TableCell>

                    {/* Product */}
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <div className="h-9 w-9 rounded-lg overflow-hidden bg-muted border shrink-0">
                          {imgUrl
                            ? <img src={imgUrl} alt="" className="h-full w-full object-cover" />
                            : <div className="h-full w-full flex items-center justify-center"><ImageIcon className="h-3.5 w-3.5 text-muted-foreground" /></div>
                          }
                        </div>
                        <p className="text-sm font-semibold truncate max-w-[140px]">
                          {review.product?.name ?? `Product #${review.product_id}`}
                        </p>
                      </div>
                    </TableCell>

                    {/* Rating */}
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Badge variant={ratingVariant(review.rating)} className="text-[10px] font-black w-6 h-6 p-0 flex items-center justify-center rounded-lg">
                          {review.rating}
                        </Badge>
                        <StarRating rating={review.rating} />
                      </div>
                    </TableCell>

                    {/* Comment */}
                    <TableCell className="max-w-[260px]">
                      {review.comment ? (
                        <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                          &ldquo;{review.comment}&rdquo;
                        </p>
                      ) : (
                        <span className="text-xs text-muted-foreground italic">No comment</span>
                      )}
                    </TableCell>

                    {/* Date */}
                    <TableCell>
                      <span className="text-sm text-muted-foreground whitespace-nowrap">
                        {fmtDate(review.created_at)}
                      </span>
                    </TableCell>

                    {/* Delete */}
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => setDeleteTarget(review)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Delete dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => { if (!v) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Review</AlertDialogTitle>
            <AlertDialogDescription>
              Delete the {deleteTarget?.rating}★ review by{' '}
              <span className="font-bold text-foreground">{deleteTarget?.user?.name}</span>{' '}
              on <span className="font-bold text-foreground">{deleteTarget?.product?.name}</span>?
              This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleteLoading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteLoading ? 'Deleting...' : 'Delete Review'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}