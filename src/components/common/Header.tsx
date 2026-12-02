
"use client";

import { useEffect, useState } from "react";
import { Bell, CalendarDays, ChevronDown } from "lucide-react";
import { formatDate } from "@/utils/dateFormat";

import { Outfit } from "next/font/google";
import Link from "next/link";

type StoredUser = {
  displayName?: string;
  email?: string;
};

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export default function DashboardHeader() {
  const [user, setUser] = useState<StoredUser | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [todayDate, setTodayDate] = useState("");

  useEffect(() => {
    setTodayDate(formatDate(new Date()));

    const storedUser = localStorage.getItem("mariver_user");

    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        setUser(null);
      }
    }

    const handleScroll = () => {
      setIsScrolled(window.scrollY > 40);
    };

    handleScroll();

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const initials = user?.displayName
    ? user.displayName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((name) => name.charAt(0))
      .join("")
      .toUpperCase()
    : "MA";

  return (

    <header className="relative isolate flex h-[52px] shrink-0 items-center justify-between gap-4 overflow-hidden border-b border-slate-200 bg-gradient-to-r from-white via-blue-50/40 to-slate-50 px-4 ">

      {/* Soft diagonal color accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >

        <div className="absolute -top-16 right-[88%] h-36 w-10 rotate-[35deg] bg-teal-100/50" />

        <div className="absolute right-0 top-0 h-full w-48 bg-gradient-to-l from-blue-100/30 to-transparent" />
        <div className="absolute -top-20 left-[48%] h-40 w-44 rotate-[35deg] bg-cyan-200/25 blur-xl" />

        <div className="absolute -top-16 right-[18%] h-36 w-20 rotate-[35deg] bg-emerald-200/35" />

      </div>
      {/* Branding */}
      <div
        className={`flex shrink-0 items-center gap-3 transition-opacity duration-500 ${isScrolled ? "opacity-0" : "opacity-100"
          }`}
      >
        {/* Mariver branding */}
        <div className="relative flex shrink-0 items-center gap-3">
          {/* Ambient glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-5 -inset-y-2 rounded-full bg-emerald-400/10 blur-xl"
          />


          {/* Brand name */}
          <Link  href="/dashboard"  className="flex shrink-0 items-center gap-3">
            <div className="flex items-end gap-1">
              <span className="h-4 w-2 rounded-full bg-blue-500" />
              <span className="h-6 w-2 rounded-full bg-blue-500" />
              <span className="h-8 w-2 rounded-full bg-blue-600" />
            </div>

            <span className="text-xl font-bold tracking-tight text-blue-600">
              Mariver
            </span>
          </Link>
        </div>

      </div>

      {/* Greeting */}
      <div className="min-w-0 flex-1 border-l border-white/20 pl-5">
        <h1 className={`${outfit.className} truncate text-xl font-bold tracking-tight`}>
          Hello {user?.displayName ?? "there"}
        </h1>

        <p className="animate-money-direction text-[15px] font-medium tracking-wide text-blue-600">
          Tell your money where to go.
        </p>
      </div>

      {/* Utilities */}
      <div className="flex shrink-0 items-center gap-5">
      {/* <Bell size={18} className="text-black" />*/}

        <div className="flex items-center gap-2 text-xs text-black">
          <CalendarDays size={16} />
          <span>{todayDate}</span>
        </div>

        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold">
          {initials}
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-full h-5 bg-gradient-to-b from-[#073b50]/15 to-transparent" />
    </header>
  );
}
