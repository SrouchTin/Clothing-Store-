'use client';

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  ShoppingBag,
  Users,
  Settings,
  LogOut,
  BarChart3,
  Tag,
  ShoppingCart,
  ClipboardList,
  ChevronDown,
  ChevronRight,
  Loader2,
  AlertTriangle,
  Package,
  CreditCard,
  Warehouse,
  Bell,
  Star,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import api from "@/app/lib/axios";

// ─── Types ────────────────────────────────────────────────────────────────────

type AdminUser = { name: string; email: string; role: string };

type NavItem = {
  title: string;
  url: string;
  icon: React.ElementType;
  badge?: number | string;
  children?: Omit<NavItem, "children" | "icon">[];
};

// ─── Navigation Map (mirrors every /Admin/* route) ────────────────────────────

const CORE_ITEMS: NavItem[] = [
  {
    title: "Dashboard",
    url: "/admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    // GET /Admin/Orders  |  PUT /Orders/{id}/Status  |  PATCH /Orders/{id}/Tracking
    title: "Orders",
    url: "/admin/orders",
    icon: ClipboardList,
    children: [
      { title: "All Orders",   url: "/admin/orders" },
      { title: "Pending",      url: "/admin/orders?status=pending" },
      { title: "Processing",   url: "/admin/orders?status=processing" },
      { title: "Completed",    url: "/admin/orders?status=completed" },
      { title: "Cancelled",    url: "/admin/orders?status=cancelled" },
    ],
  },
  {
    // GET /Products  |  POST/PUT/DELETE /Products
    title: "Products",
    url: "/admin/products",
    icon: ShoppingBag,
    children: [
      { title: "All Products", url: "/admin/products" },
      { title: "Add Product",  url: "/admin/products/new" },
    ],
  },
  {
    // GET /Categories  |  POST/PUT/DELETE /Categories
    title: "Categories",
    url: "/admin/categories",
    icon: Tag,
    children: [
      { title: "All Categories", url: "/admin/categories" },
      { title: "Add Category",   url: "/admin/categories/new" },
    ],
  },
  {
    // GET /Admin/Inventory  |  Low-Stock  |  Stock-In/Out  |  Adjust
    title: "Inventory",
    url: "/admin/inventory",
    icon: Warehouse,
    children: [
      { title: "All Stock",    url: "/admin/inventory" },
      { title: "Low Stock",    url: "/admin/inventory/low-stock" },
      { title: "Stock In",     url: "/admin/inventory/stock-in" },
      { title: "Stock Out",    url: "/admin/inventory/stock-out" },
      { title: "Adjust",       url: "/admin/inventory/adjust" },
    ],
  },
  {
    // GET /Admin/Customers  |  GET /Admin/Customers/{id}  |  DELETE
    title: "Customers",
    url: "/admin/customers",
    icon: Users,
  },
];

const SYSTEM_ITEMS: NavItem[] = [
  {
    // GET /Admin/Payments
    title: "Payments",
    url: "/admin/payments",
    icon: CreditCard,
  },
  {
    // GET /Cart  (admin monitor view)
    title: "Cart Monitor",
    url: "/admin/carts",
    icon: ShoppingCart,
  },
  {
    // GET /Admin/Reviews  |  DELETE /Admin/Reviews/{id}
    title: "Reviews",
    url: "/admin/reviews",
    icon: Star,
  },
  {
    // POST /Admin/Notifications/Send
    title: "Notifications",
    url: "/admin/notifications",
    icon: Bell,
  },
  {
    title: "Settings",
    url: "/admin/settings",
    icon: Settings,
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getInitials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

// ─── NavItemRow ───────────────────────────────────────────────────────────────

function NavItemRow({
  item,
  isCollapsed,
  pathname,
}: {
  item: NavItem;
  isCollapsed: boolean;
  pathname: string;
}) {
  const isActive = (url: string) => {
    if (url === "/admin/dashboard") return pathname === url;
    return pathname.startsWith(url.split("?")[0]);
  };

  const active = isActive(item.url);
  const hasChildren = !!item.children?.length;

  const [open, setOpen] = React.useState(() =>
    item.children?.some((c) => isActive(c.url)) ?? false
  );

  if (hasChildren && !isCollapsed) {
    return (
      <SidebarMenuItem>
        <button
          onClick={() => setOpen((v) => !v)}
          className={`flex w-full items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 group relative ${
            active
              ? "bg-slate-900 text-white shadow-md shadow-slate-900/10"
              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          }`}
        >
          <item.icon
            className={`h-4 w-4 shrink-0 transition-transform group-hover:scale-110 ${
              active ? "text-white" : "text-slate-400 group-hover:text-slate-900"
            }`}
          />
          <span className="flex-1 text-left">{item.title}</span>
          {item.badge !== undefined && (
            <span className="ml-auto mr-2 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-emerald-100 px-1.5 text-[10px] font-black text-emerald-700">
              {item.badge}
            </span>
          )}
          {open ? (
            <ChevronDown className="h-3.5 w-3.5 opacity-50" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 opacity-50" />
          )}
        </button>

        {open && (
          <div className="ml-7 mt-1 space-y-0.5 border-l border-slate-100 pl-3">
            {item.children!.map((child) => (
              <Link
                key={child.url}
                href={child.url}
                className={`flex items-center rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-150 ${
                  isActive(child.url)
                    ? "text-slate-900 bg-slate-100"
                    : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
                }`}
              >
                {child.title}
              </Link>
            ))}
          </div>
        )}
      </SidebarMenuItem>
    );
  }

  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild>
        <Link
          href={item.url}
          className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 group relative ${
            active
              ? "bg-slate-900 text-white shadow-md shadow-slate-900/10"
              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          }`}
        >
          <item.icon
            className={`h-4 w-4 shrink-0 transition-transform group-hover:scale-110 ${
              active ? "text-white" : "text-slate-400 group-hover:text-slate-900"
            }`}
          />
          {!isCollapsed && <span className="flex-1">{item.title}</span>}
          {!isCollapsed && item.badge !== undefined && (
            <span className="ml-auto inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-emerald-100 px-1.5 text-[10px] font-black text-emerald-700">
              {item.badge}
            </span>
          )}
          {active && !isCollapsed && !hasChildren && (
            <span className="absolute right-3 w-1.5 h-1.5 rounded-full bg-emerald-400" />
          )}
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function AdminSidebar() {
  const pathname  = usePathname();
  const router    = useRouter();
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";

  const [adminUser, setAdminUser]     = React.useState<AdminUser | null>(null);
  const [userLoading, setUserLoading] = React.useState(true);
  const [userError, setUserError]     = React.useState(false);
  const [loggingOut, setLoggingOut]   = React.useState(false);

  React.useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) { router.replace("/login"); return; }

    api
      .get("/Me", { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        const u = res.data;
        if (u.role !== "admin") { router.replace("/products"); return; }
        setAdminUser({ name: u.name ?? "Admin", email: u.email ?? "", role: u.role ?? "admin" });
      })
      .catch(() => {
        setUserError(true);
        localStorage.removeItem("token");
        router.replace("/login");
      })
      .finally(() => setUserLoading(false));
  }, [router]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      const token = localStorage.getItem("token");
      await api.post("/Logout", {}, { headers: { Authorization: `Bearer ${token}` } });
    } catch { /* still clear */ } finally {
      localStorage.removeItem("token");
      router.replace("/login");
    }
  };

  if (userLoading) {
    return (
      <div className="w-[256px] border-r border-slate-200 bg-white min-h-screen shrink-0 hidden md:flex items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
      </div>
    );
  }

  if (userError || !adminUser) {
    return (
      <div className="w-[256px] border-r border-slate-200 bg-white min-h-screen shrink-0 hidden md:flex flex-col items-center justify-center gap-2 p-6 text-center">
        <AlertTriangle className="h-6 w-6 text-rose-400" />
        <p className="text-xs text-slate-500 font-semibold">Session expired.<br />Redirecting…</p>
      </div>
    );
  }

  return (
    <Sidebar
      className="border-r border-slate-200 bg-white transition-all duration-300"
      style={{ fontFamily: "'Figtree', sans-serif" }}
    >
      {/* Brand */}
      <SidebarHeader className="border-b border-slate-100 px-6 py-5 bg-white shrink-0">
        <Link href="/admin/dashboard" className="flex items-center gap-3 transition-transform duration-200 active:scale-95">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 shadow-sm border border-slate-200 shrink-0 overflow-hidden">
            <img src="/NTTI.jpg" alt="NTTI SHOP" className="h-full w-full object-cover" />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col">
              <span className="text-sm font-black tracking-tight text-slate-900 leading-none">NTTI SHOP</span>
              <span className="text-[10px] text-emerald-500 font-bold mt-1 tracking-wider uppercase">Management Hub</span>
            </div>
          )}
        </Link>
      </SidebarHeader>

      {/* Navigation */}
      <SidebarContent className="bg-white px-3 py-4 space-y-4 overflow-y-auto">
        <SidebarGroup>
          {!isCollapsed && (
            <SidebarGroupLabel className="px-4 text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
              Core Operations
            </SidebarGroupLabel>
          )}
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {CORE_ITEMS.map((item) => (
                <NavItemRow key={item.url} item={item} isCollapsed={isCollapsed} pathname={pathname} />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          {!isCollapsed && (
            <SidebarGroupLabel className="px-4 text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
              Administration
            </SidebarGroupLabel>
          )}
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {SYSTEM_ITEMS.map((item) => (
                <NavItemRow key={item.url} item={item} isCollapsed={isCollapsed} pathname={pathname} />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Footer */}
      <div className="mt-auto p-4 border-t border-slate-100 bg-white shrink-0 space-y-2">
        {!isCollapsed && (
          <div className="flex items-center gap-3 px-2 py-1.5 rounded-xl bg-slate-50 border border-slate-100">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white font-black text-xs uppercase shrink-0">
              {getInitials(adminUser.name)}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-bold text-slate-900 truncate">{adminUser.name}</span>
              <span className="text-[10px] text-emerald-500 font-semibold truncate capitalize">{adminUser.role}</span>
              <span className="text-[10px] text-slate-400 truncate">{adminUser.email}</span>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition-all duration-200 group disabled:opacity-60"
        >
          {loggingOut
            ? <Loader2 className="h-4 w-4 animate-spin text-rose-400 shrink-0" />
            : <LogOut className="h-4 w-4 text-rose-500 shrink-0 transition-transform group-hover:-translate-x-0.5" />
          }
          {!isCollapsed && <span>{loggingOut ? "Signing out…" : "Sign Out"}</span>}
        </button>
      </div>
    </Sidebar>
  );
}