"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DisclaimerNote } from "@/components/shared/disclaimer";
import Link from "next/link";
import { FOCUS_RING } from "@/lib/utils/styles";

interface ErrorContentProps {
  title: string;
  message: string;
  reset: () => void;
  showBackLink?: boolean;
}

export function ErrorContent({ title, message, reset, showBackLink = false }: ErrorContentProps) {
  return (
    <>
      <DisclaimerNote />
      <div className="mx-auto flex max-w-7xl flex-col items-center px-4 py-16 text-center sm:px-6 lg:px-8">
        <AlertTriangle className="h-12 w-12 text-amber-500" aria-hidden="true" />
        <h2 className="mt-4 text-2xl font-bold text-slate-900">{title}</h2>
        <p className="mt-2 text-slate-600">{message}</p>
        <div className="mt-6 flex gap-4">
          <Button onClick={reset}>Try again</Button>
          {showBackLink && (
            <Link
              href="/"
              className={`inline-flex items-center justify-center rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 ${FOCUS_RING}`}
            >
              Back to Calculator
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
