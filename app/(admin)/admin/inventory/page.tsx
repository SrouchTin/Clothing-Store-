"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Package,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  RefreshCw,
  Search,
  X,
  Loader2,
  CheckCircle2,
  ArrowUpCircle,
  ArrowDownCircle,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
  ColumnFiltersState,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import api from "@/app/lib/axios";

// ─── Types ────────────────────────────────────────────────────────────────────
type StockStatus = "in_stock" | "low_stock" | "out_of_stock";
type ActionType = "stock_in" | "stock_out" | "adjust";

type InventoryItem = {
  variant_id: number;
  sku: string;
  size: string | null;
  color: string | null;
  product_name: string;
  category: string;
  stock: number;
  status: StockStatus;
  image_url: string | null;
};

// ─── Config ───────────────────────────────────────────────────────────────────
const STATUS_CFG: Record<
  StockStatus,
  { label: string; cls: string; dot: string }
> = {
  in_stock: {
    label: "In Stock",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
  },
  low_stock: {
    label: "Low Stock",
    cls: "bg-amber-50  text-amber-700  border-amber-200",
    dot: "bg-amber-400",
  },
  out_of_stock: {
    label: "Out of Stock",
    cls: "bg-rose-50   text-rose-700   border-rose-200",
    dot: "bg-rose-500",
  },
};

const ACTION_CFG: Record<
  ActionType,
  { label: string; icon: React.ElementType; btnCls: string; color: string }
> = {
  stock_in: {
    label: "Stock In",
    icon: ArrowUpCircle,
    btnCls: "bg-emerald-600 hover:bg-emerald-700 text-white",
    color: "text-emerald-600",
  },
  stock_out: {
    label: "Stock Out",
    icon: ArrowDownCircle,
    btnCls: "bg-rose-600    hover:bg-rose-700    text-white",
    color: "text-rose-600",
  },
  adjust: {
    label: "Adjust",
    icon: SlidersHorizontal,
    btnCls: "bg-slate-900   hover:bg-slate-800   text-white",
    color: "text-blue-600",
  },
};

// ─── Stock Modal ──────────────────────────────────────────────────────────────
function StockModal({
  open,
  item,
  action,
  onClose,
  onSuccess,
}: {
  open: boolean;
  item: InventoryItem | null;
  action: ActionType;
  onClose: () => void;
  onSuccess: (id: number, stock: number) => void;
}) {
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setQuantity("");
      setNote("");
      setError("");
    }
  }, [open]);

  if (!item) return null;

  const cfg = ACTION_CFG[action];
  const Icon = cfg.icon;

  const endpoint =
    action === "stock_in"
      ? "/Admin/Inventory/Stock-In"
      : action === "stock_out"
        ? "/Admin/Inventory/Stock-Out"
        : "/Admin/Inventory/Adjust";

  const qty = parseInt(quantity) || 0;
  const previewStock =
    action === "stock_in"
      ? item.stock + qty
      : action === "stock_out"
        ? item.stock - qty
        : qty;

  const handleSubmit = async () => {
    if (!quantity || isNaN(parseInt(quantity)) || parseInt(quantity) < 0) {
      setError("Please enter a valid quantity.");
      return;
    }
    if (action === "stock_out" && qty > item.stock) {
      setError(`Cannot remove more than current stock (${item.stock}).`);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      const res = await api.post(
        endpoint,
        {
          variant_id: item.variant_id,
          quantity: qty,
          note: note.trim() || undefined,
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      onSuccess(item.variant_id, res.data.after);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to update stock.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-black text-slate-900">
            <Icon className={`h-5 w-5 ${cfg.color}`} />
            {cfg.label}
          </DialogTitle>
        </DialogHeader>

        {/* Product info card */}
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-bold text-slate-900 leading-tight">
              {item.product_name}
            </p>
            <Badge
              className={`${STATUS_CFG[item.status].cls} border text-[10px] font-black shrink-0`}
            >
              {STATUS_CFG[item.status].label}
            </Badge>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <code className="bg-white px-2 py-0.5 rounded-lg border border-slate-200 font-mono text-slate-600">
              {item.sku}
            </code>
            {item.size && (
              <span className="bg-white px-2 py-0.5 rounded-lg border border-slate-200 text-slate-600">
                Size: <strong>{item.size}</strong>
              </span>
            )}
            {item.color && (
              <span className="bg-white px-2 py-0.5 rounded-lg border border-slate-200 text-slate-600">
                Color: <strong>{item.color}</strong>
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 pt-0.5">
            <span className="text-xs text-slate-500">Current stock:</span>
            <span
              className={`text-base font-black ${
                item.stock === 0
                  ? "text-rose-600"
                  : item.stock < 10
                    ? "text-amber-600"
                    : "text-slate-900"
              }`}
            >
              {item.stock} units
            </span>
          </div>
        </div>

        {/* Quantity */}
        <div className="space-y-2">
          <Label className="text-xs font-black uppercase tracking-wider text-slate-500">
            {action === "stock_in"
              ? "Quantity to Add"
              : action === "stock_out"
                ? "Quantity to Remove"
                : "Set Exact Stock Count"}{" "}
            <span className="text-rose-500">*</span>
          </Label>
          <Input
            type="number"
            min="0"
            placeholder={action === "adjust" ? item.stock.toString() : "0"}
            value={quantity}
            onChange={(e) => {
              setQuantity(e.target.value);
              setError("");
            }}
            className="h-11 rounded-xl border-slate-200 text-lg font-bold focus-visible:ring-slate-900"
            disabled={loading}
          />

          {/* Live preview */}
          {quantity !== "" && !isNaN(qty) && (
            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-dashed border-slate-200">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">After update:</span>
                <span
                  className={`text-sm font-black ${
                    previewStock < 0
                      ? "text-rose-600"
                      : previewStock === 0
                        ? "text-rose-600"
                        : previewStock < 10
                          ? "text-amber-600"
                          : "text-emerald-600"
                  }`}
                >
                  {previewStock < 0 ? "⚠ Invalid" : `${previewStock} units`}
                </span>
              </div>
              {action !== "adjust" && qty > 0 && (
                <span
                  className={`text-xs font-bold ${action === "stock_in" ? "text-emerald-600" : "text-rose-600"}`}
                >
                  {action === "stock_in" ? `+${qty}` : `-${qty}`}
                </span>
              )}
            </div>
          )}
          {error && (
            <p className="text-xs font-semibold text-rose-600 flex items-center gap-1.5">
              <AlertTriangle className="h-3 w-3" />
              {error}
            </p>
          )}
        </div>

        {/* Note */}
        <div className="space-y-2">
          <Label className="text-xs font-black uppercase tracking-wider text-slate-500">
            Note{" "}
            <span className="text-slate-300 font-normal normal-case">
              (optional)
            </span>
          </Label>
          <Textarea
            placeholder={
              action === "stock_in"
                ? "e.g. Restock from supplier..."
                : action === "stock_out"
                  ? "e.g. Damaged goods removed..."
                  : "e.g. Annual stock count correction..."
            }
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            disabled={loading}
            className="rounded-xl border-slate-200 resize-none focus-visible:ring-slate-900 text-sm"
          />
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={loading}
            className="flex-1 rounded-xl"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading || !quantity || previewStock < 0}
            className={`flex-1 rounded-xl gap-2 ${cfg.btnCls}`}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Processing…
              </>
            ) : (
              <>
                <Icon className="h-4 w-4" />
                Confirm {cfg.label}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: number;
  icon: React.ElementType;
  accent?: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4 flex items-start justify-between">
      <div>
        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
          {label}
        </p>
        <p
          className={`text-2xl font-black tracking-tight mt-1 ${accent ?? "text-slate-900"}`}
        >
          {value}
        </p>
      </div>
      <div
        className={`h-9 w-9 flex items-center justify-center rounded-xl bg-slate-50 border border-slate-100 ${accent ?? "text-slate-400"}`}
      >
        <Icon className="h-4 w-4" />
      </div>
    </div>
  );
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({
  type,
  msg,
  onDismiss,
}: {
  type: "success" | "error";
  msg: string;
  onDismiss: () => void;
}) {
  return (
    <div
      className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border text-sm font-semibold ${
        type === "success"
          ? "bg-emerald-50 border-emerald-200 text-emerald-800"
          : "bg-rose-50 border-rose-200 text-rose-800"
      }`}
    >
      {type === "success" ? (
        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
      ) : (
        <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0" />
      )}
      {msg}
      <button onClick={onDismiss}>
        <X className="h-3.5 w-3.5 text-slate-400 hover:text-slate-600" />
      </button>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<{
    type: "success" | "error";
    msg: string;
  } | null>(null);
  const [modal, setModal] = useState<{
    item: InventoryItem;
    action: ActionType;
  } | null>(null);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<StockStatus | "all">("all");

  const showToast = (type: "success" | "error", msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      const res = await api.get("/Admin/Inventory", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setItems(Array.isArray(res.data) ? res.data : (res.data.data ?? []));
    } catch {
      setError("Failed to load inventory.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  const handleStockUpdated = (variantId: number, newStock: number) => {
    const action = modal?.action;
    setItems((prev) =>
      prev.map((item) => {
        if (item.variant_id !== variantId) return item;
        const status: StockStatus =
          newStock === 0
            ? "out_of_stock"
            : newStock < 10
              ? "low_stock"
              : "in_stock";
        return { ...item, stock: newStock, status };
      }),
    );
    showToast(
      "success",
      action === "stock_in"
        ? `Stock added. New total: ${newStock} units.`
        : action === "stock_out"
          ? `Stock removed. Remaining: ${newStock} units.`
          : `Stock adjusted to ${newStock} units.`,
    );
  };

  // ── Filter by status before passing to table ───────────────────────────────
  const tableData =
    statusFilter === "all"
      ? items
      : items.filter((i) => i.status === statusFilter);

  // ── Column definitions ─────────────────────────────────────────────────────
// Replace your columns definition in inventory/page.tsx with this:
// The fix: every column must have a unique explicit `id`

const columns: ColumnDef<InventoryItem>[] = [
  {
    id: 'product',               // ✅ explicit unique id
    accessorKey: 'product_name',
    header: 'Product',
    cell: ({ row }) => {
      const item = row.original;
      const base = (process.env.NEXT_PUBLIC_API_URL ?? '')
        .replace('/NTTI/API', '')
        .replace(/\/$/, '');
      const imgUrl = item.image_url
        ? `${base}/${item.image_url.replace(/^\//, '')}`
        : null;

      return (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl border border-slate-200 bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
            {imgUrl ? (
              <img
                src={imgUrl}
                alt={item.product_name}
                className="h-full w-full object-cover"
                onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
              />
            ) : (
              <Package className="h-4 w-4 text-slate-300" />
            )}
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 leading-tight">{item.product_name}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">{item.category}</p>
          </div>
        </div>
      );
    },
  },
  {
    id: 'sku',                   // ✅
    accessorKey: 'sku',
    header: 'SKU',
    cell: ({ row }) => (
      <code className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded-lg font-mono">
        {row.original.sku}
      </code>
    ),
  },
  {
    id: 'variant',               // ✅
    header: 'Variant',
    cell: ({ row }) => {
      const { size, color } = row.original;
      if (!size && !color) return <span className="text-xs text-slate-300 italic">—</span>;
      return (
        <div className="flex items-center gap-1.5 flex-wrap">
          {size  && <Badge variant="outline" className="text-[10px] font-bold text-slate-600 border-slate-200">{size}</Badge>}
          {color && <Badge variant="outline" className="text-[10px] font-bold text-slate-600 border-slate-200">{color}</Badge>}
        </div>
      );
    },
  },
  {
    id: 'stock',                 // ✅
    accessorKey: 'stock',
    header: 'Stock',
    cell: ({ row }) => {
      const s = row.original.stock;
      return (
        <div className="flex items-baseline gap-1">
          <span className={`text-base font-black tabular-nums ${
            s === 0 ? 'text-rose-600' : s < 10 ? 'text-amber-600' : 'text-slate-900'
          }`}>{s}</span>
          <span className="text-[10px] text-slate-400">units</span>
        </div>
      );
    },
  },
  {
    id: 'status',                // ✅
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => {
      const cfg = STATUS_CFG[row.original.status];
      return (
        <Badge className={`${cfg.cls} border font-black text-[10px] uppercase tracking-wider gap-1 hover:${cfg.cls}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
          {cfg.label}
        </Badge>
      );
    },
  },
  {
    id: 'actions',               // ✅
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => {
      const item = row.original;
      return (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="sm"
            onClick={() => setModal({ item, action: 'stock_in' })}
            className="h-8 px-2.5 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 gap-1 text-xs font-bold">
            <ArrowUpCircle className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">In</span>
          </Button>
          <Button variant="ghost" size="sm"
            onClick={() => setModal({ item, action: 'stock_out' })}
            disabled={item.stock === 0}
            className="h-8 px-2.5 rounded-lg text-rose-500 hover:text-rose-600 hover:bg-rose-50 gap-1 text-xs font-bold disabled:opacity-30">
            <ArrowDownCircle className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Out</span>
          </Button>
          <Button variant="ghost" size="sm"
            onClick={() => setModal({ item, action: 'adjust' })}
            className="h-8 px-2.5 rounded-lg text-blue-600 hover:text-blue-700 hover:bg-blue-50 gap-1 text-xs font-bold">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Adjust</span>
          </Button>
        </div>
      );
    },
  },
];

  // ── Table instance ─────────────────────────────────────────────────────────
  const table = useReactTable({
    data: tableData,
    columns,
    state: { sorting, columnFilters, globalFilter },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  const totalUnits = items.reduce((s, i) => s + i.stock, 0);
  const outOfStock = items.filter((i) => i.status === "out_of_stock").length;
  const lowStock = items.filter((i) => i.status === "low_stock").length;
  const hasFilters = globalFilter || statusFilter !== "all";

  return (
    <div
      className="min-h-screen bg-slate-50"
      style={{ fontFamily: "'Figtree', sans-serif" }}
    >
      {toast && (
        <Toast
          type={toast.type}
          msg={toast.msg}
          onDismiss={() => setToast(null)}
        />
      )}

      {modal && (
        <StockModal
          open
          item={modal.item}
          action={modal.action}
          onClose={() => setModal(null)}
          onSuccess={(id, stock) => {
            handleStockUpdated(id, stock);
            setModal(null);
          }}
        />
      )}

      {/* ── Header ── */}
      <div className="bg-white border-b border-slate-100 px-8 py-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Inventory
            </h1>
            <p className="text-sm text-slate-400 mt-0.5">
              Stock levels per variant — restock, remove, or adjust.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchInventory}
            disabled={loading}
            className="rounded-xl border-slate-200 text-slate-600 font-semibold shrink-0"
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>

        {!loading && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
            <StatCard
              label="Total Variants"
              value={items.length}
              icon={Package}
            />
            <StatCard
              label="Total Units"
              value={totalUnits}
              icon={TrendingUp}
            />
            <StatCard
              label="Low Stock"
              value={lowStock}
              icon={AlertTriangle}
              accent={lowStock > 0 ? "text-amber-600" : undefined}
            />
            <StatCard
              label="Out of Stock"
              value={outOfStock}
              icon={TrendingDown}
              accent={outOfStock > 0 ? "text-rose-600" : undefined}
            />
          </div>
        )}
      </div>

      {/* ── Filters ── */}
      <div className="bg-white border-b border-slate-100 px-8 py-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[180px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-300 pointer-events-none" />
            <Input
              placeholder="Search SKU, product, color, size…"
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              className="pl-9 pr-8 h-9 rounded-xl border-slate-200 placeholder:text-slate-300 focus-visible:ring-slate-900 text-sm"
            />
            {globalFilter && (
              <button
                onClick={() => setGlobalFilter("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <Select
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as any)}
          >
            <SelectTrigger className="w-[150px] h-9 rounded-xl border-slate-200 text-xs font-bold text-slate-600 focus:ring-slate-900">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="all" className="text-xs font-semibold">
                All Status
              </SelectItem>
              <SelectItem value="in_stock" className="text-xs font-semibold">
                In Stock
              </SelectItem>
              <SelectItem value="low_stock" className="text-xs font-semibold">
                Low Stock
              </SelectItem>
              <SelectItem
                value="out_of_stock"
                className="text-xs font-semibold"
              >
                Out of Stock
              </SelectItem>
            </SelectContent>
          </Select>

          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setGlobalFilter("");
                setStatusFilter("all");
              }}
              className="h-9 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-900"
            >
              <X className="h-3.5 w-3.5 mr-1" /> Clear
            </Button>
          )}

          <span className="ml-auto text-xs text-slate-400 font-semibold">
            {table.getFilteredRowModel().rows.length} / {items.length} variants
          </span>
        </div>
      </div>

      {/* ── Table ── */}
      <div className="py-6">
        {loading && (
          <div className="flex items-center justify-center py-32 gap-3 text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="text-sm font-semibold">Loading inventory…</span>
          </div>
        )}

        {!loading && error && (
          <div className="flex flex-col items-center justify-center py-32 gap-3">
            <AlertTriangle className="h-8 w-8 text-rose-400" />
            <p className="text-sm font-semibold text-slate-600">{error}</p>
            <button
              onClick={fetchInventory}
              className="text-xs font-bold text-slate-900 underline"
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((hg) => (
                  <TableRow
                    key={hg.id}
                    className="bg-slate-50/80 hover:bg-slate-50/80 border-slate-100"
                  >
                    {hg.headers.map((h) => (
                      <TableHead
                        key={h.id}
                        className="text-[10px] font-black uppercase tracking-widest text-slate-400 first:pl-6 last:pr-6"
                      >
                        {flexRender(h.column.columnDef.header, h.getContext())}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={columns.length}
                      className="h-32 text-center text-sm text-slate-400 font-semibold"
                    >
                      {hasFilters
                        ? "No variants match your filters."
                        : "No inventory data yet."}
                    </TableCell>
                  </TableRow>
                ) : (
                  table.getRowModel().rows.map((row) => (
                    <TableRow
                      key={row.id}
                      className="border-slate-50 hover:bg-slate-50/60 transition-colors"
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell
                          key={cell.id}
                          className="py-3.5 first:pl-6 last:pr-6"
                        >
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>

            <Separator />

            {/* ── Pagination ── */}
            <div className="px-6 py-3 flex items-center justify-between bg-slate-50/60 flex-wrap gap-3">
              {/* Left: selected count + rows per page */}
              <div className="flex items-center gap-4">
                <p className="text-xs text-slate-400 font-semibold">
                  {table.getFilteredRowModel().rows.length} of {items.length}{" "}
                  row(s)
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 font-semibold">
                    Rows per page
                  </span>
                  <Select
                    value={String(table.getState().pagination.pageSize)}
                    onValueChange={(v) => table.setPageSize(Number(v))}
                  >
                    <SelectTrigger className="h-7 w-16 rounded-lg border-slate-200 text-xs font-bold focus:ring-slate-900">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      {[5, 10, 20, 50].map((n) => (
                        <SelectItem
                          key={n}
                          value={String(n)}
                          className="text-xs font-semibold"
                        >
                          {n}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Right: page info + navigation */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-semibold">
                  Page {table.getState().pagination.pageIndex + 1} of{" "}
                  {table.getPageCount()}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => table.setPageIndex(0)}
                    disabled={!table.getCanPreviousPage()}
                    className="h-7 w-7 rounded-lg border-slate-200"
                  >
                    <ChevronsLeft className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => table.previousPage()}
                    disabled={!table.getCanPreviousPage()}
                    className="h-7 w-7 rounded-lg border-slate-200"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => table.nextPage()}
                    disabled={!table.getCanNextPage()}
                    className="h-7 w-7 rounded-lg border-slate-200"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                    disabled={!table.getCanNextPage()}
                    className="h-7 w-7 rounded-lg border-slate-200"
                  >
                    <ChevronsRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
