"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { Boxes, ChefHat, Gift, LayoutDashboard, Percent, ReceiptText, ScrollText, ShoppingBag, Users, Wallet } from "lucide-react";

const ICONS = { LayoutDashboard, ChefHat, Gift, Percent, ReceiptText, ScrollText, ShoppingBag, Users, Wallet, Boxes };
export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; exact?: boolean };

export function NavLinks({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col" aria-label="Navigation principale">
      {items.map(({ href, label, icon, exact }) => {
        const Icon = ICONS[icon];
        const active = exact ? path === href : path.startsWith(href);
        return (
          <Link
            key={href} href={href} aria-current={active ? "page" : undefined}
            className={clsx(
              "flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active ? "bg-brand text-white" : "text-white/80 hover:bg-white/10 hover:text-white"
            )}
          >
            <Icon size={18} aria-hidden /> {label}
          </Link>
        );
      })}
    </nav>
  );
}
