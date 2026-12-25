"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Scale } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
} from "@/components/ui/sheet";
import { useState } from "react";
import { FOCUS_RING } from "@/lib/utils/styles";

const NAV_LINKS = [
  { href: "/", label: "Calculator" },
  { href: "/compare", label: "Compare" },
  { href: "/settlement-estimator", label: "Settlement Estimator" },
  { href: "/how-legal-fees-work", label: "How Fees Work" },
  { href: "/about", label: "About" },
] as const;

const CURRENT = "text-slate-900 underline decoration-2 underline-offset-8";

function Wordmark() {
  return (
    <>
      <span className="flex h-9 w-9 items-center justify-center rounded-md bg-teal-700">
        <Scale className="h-5 w-5 text-white" aria-hidden="true" />
      </span>
      <span className="text-xl font-semibold text-slate-900">
        LegalCost<span className="text-teal-700">Calc</span>
      </span>
    </>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className={`flex min-h-11 items-center gap-2.5 rounded-sm ${FOCUS_RING}`} aria-label="LegalCostCalc home">
          <Wordmark />
        </Link>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Main navigation">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              className={`rounded-sm py-3 text-sm font-medium hover:text-teal-700 ${FOCUS_RING} ${pathname === link.href ? CURRENT : "text-slate-600"}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            className={`inline-flex h-11 min-w-11 items-center justify-center rounded-md px-2 text-base font-medium text-slate-700 hover:text-slate-900 ${FOCUS_RING} md:hidden`}
            aria-label="Open menu"
          >
            Menu
          </SheetTrigger>
          <SheetContent side="right" className="w-72">
            <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
            <div className="flex items-center gap-2.5 p-4 pb-6">
              <Wordmark />
            </div>
            <nav className="flex flex-col gap-1 px-1" aria-label="Mobile navigation">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  aria-current={pathname === link.href ? "page" : undefined}
                  className={`rounded-md px-3 py-3 text-base font-medium hover:text-teal-700 ${FOCUS_RING} ${pathname === link.href ? CURRENT : "text-slate-700"}`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
