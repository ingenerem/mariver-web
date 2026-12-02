import {
  ArrowLeftRight,
  LayoutDashboard,
  LogOut,
  Receipt,
} from "lucide-react";
import Link from "next/link";

const sidebarItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Transactions", href: "/transactions", icon: ArrowLeftRight },
  { label: "Bills", href: "/bills", icon: Receipt },
];

export default function Sidebar() {
  return (
    <aside className="relative isolate hidden h-screen w-16 shrink-0 overflow-hidden border-r border-slate-200 bg-white md:block">
      {/* Soft green sidebar accents */}
      <div
        aria-hidden="true"
       className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        {/* Soft emerald glow near top */}
        <div className="absolute -left-10 top-0 h-48 w-24 bg-emerald-400/20 blur-2xl" />

        {/* Diagonal mint streak */}
        <div className="absolute -left-8 top-[30%] h-44 w-12 rotate-[25deg] bg-teal-300/15" />

        {/* Subtle green highlight in middle */}
        <div className="absolute -right-8 top-[48%] h-40 w-20 bg-emerald-300/15 blur-xl" />

        {/* Soft cyan glow near bottom */}
        <div className="absolute -left-8 bottom-0 h-44 w-24 bg-cyan-300/15 blur-2xl" />
      </div>

      <div className="relative z-10 flex h-full flex-col items-center gap-6 py-6">

        {sidebarItems.map((item) => {
          const Icon = item.icon;

          return (
            <Link
              key={item.label}
              href={item.href}
              title={item.label}
              className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600"
            >
              <Icon className="h-5 w-5" />
            </Link>
          );
        })}

        <div className="mt-auto">
          <Link
            href="/"
            title="Logout"
            className="block rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-500"
          >
            <LogOut className="h-5 w-5" />
          </Link>
        </div>

      </div>
    </aside>
  );
}