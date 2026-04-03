import { Outlet, Link, useLocation } from "react-router";
import {
  LayoutDashboard,
  Boxes,
  PackageX,
  UsersRound,
  Building2,
  HandCoins,
  FilePenLine,
} from "lucide-react";
import { cn } from "./ui/utils";

const navigation = [
  { name: "Tổng quan", href: "/", icon: LayoutDashboard },
  { name: "Quản lý Kho", href: "/inventory", icon: Boxes },
  { name: "Quản lý Ế", href: "/unsold", icon: PackageX },
  { name: "Quản lý Công ty", href: "/company", icon: Building2 },
  { name: "Quản lý Đại lý", href: "/agent", icon: UsersRound },
  { name: "Công nợ Công ty", href: "/company-debt", icon: HandCoins },
  { name: "Công nợ Đại lý", href: "/customer-debt", icon: HandCoins },
  { name: "Phiếu tính tiền nháp", href: "/customer-debt-draft", icon: FilePenLine },
];

export function Layout() {
  const location = useLocation();

  return (
    <div className="flex h-screen bg-slate-50">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r border-[var(--border-soft)]">
        <div className="px-6 py-4 border-b border-[var(--border-soft)]">
          <div className="flex items-center gap-2 mb-2">
            <div className="rounded-xl p-2">
              <h1 className="font-bold text-[var(--brand-moss)] whitespace-nowrap leading-tight">Quản lý Vé số</h1>
              <p className="text-sm text-[var(--brand-muted)]">by Sa Doan</p>
            </div>
          </div>
        </div>

        <nav className="p-4 space-y-1">
          {navigation.map((item) => {
            const isExactMatch = location.pathname === item.href;
            const isChildMatch =
              item.href !== "/" && location.pathname.startsWith(`${item.href}/`);
            const isActive =
              isExactMatch || isChildMatch;
            return (
              <Link
                key={item.name}
                to={item.href}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-lg transition-colors font-medium",
                  isActive
                    ? "bg-slate-100 text-[var(--brand-moss)]"
                    : "text-[var(--brand-ink)] hover:bg-slate-100 hover:text-[var(--brand-moss)]"
                )}
              >
                <item.icon className="size-5" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Main content */}
      <div className="flex-1 overflow-auto">
        <Outlet />
      </div>
    </div>
  );
}