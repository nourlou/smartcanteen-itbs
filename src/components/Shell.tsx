import { LogOut } from "lucide-react";
import { logout } from "@/lib/actions/auth";
import { ROLE_LABEL } from "@/lib/utils";
import { NavLinks, type NavItem } from "./NavLinks";

export function Shell({
  user, nav, children,
}: {
  user: { prenom: string; nom: string; role: string };
  nav: NavItem[];
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-charcoal p-4 text-white md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:flex md:flex-col">
        <div className="mb-4 md:mb-8">
          <p className="font-display text-xl font-bold leading-none">SmartCanteen</p>
          <p className="text-sm text-white/60">Buvette ITBS</p>
        </div>
        <NavLinks items={nav} />
        <div className="mt-4 border-t border-white/15 pt-4 md:mt-auto">
          <p className="text-sm font-medium">{user.prenom} {user.nom}</p>
          <p className="mb-3 text-xs text-white/60">{ROLE_LABEL[user.role]}</p>
          <form action={logout}>
            <button className="flex items-center gap-2 text-sm text-white/80 hover:text-white"><LogOut size={16} aria-hidden /> Se déconnecter</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
