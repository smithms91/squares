"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface NavBarProps {
  leftContent: React.ReactNode;
  rightContent: React.ReactNode;
}

export function NavBar({ leftContent, rightContent }: NavBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <>
      <nav className="w-full flex justify-center border-b border-border h-16">
        <div className="w-full max-w-5xl flex justify-between items-center p-3 px-5 text-sm">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="font-semibold text-foreground hover:opacity-80 transition-opacity"
            >
              Squares
            </Link>
            {/* Desktop nav links */}
            <div className="hidden md:flex gap-5 items-center font-semibold [&_a]:text-muted-foreground [&_a:hover]:text-foreground [&_a]:transition-colors">
              {leftContent}
            </div>
          </div>
          <div className="flex items-center gap-2">{rightContent} 
            {/* Mobile hamburger */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 -ml-2 rounded-lg hover:bg-muted transition-colors"
              aria-label="Open menu"
            >
              <Menu className="size-5" />
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile menu overlay */}
      <div
        className={cn(
          "fixed inset-0 z-50 md:hidden transition-opacity duration-200",
          mobileOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        aria-hidden={!mobileOpen}
      >
        {/* Backdrop */}
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="absolute inset-0 bg-background/80 backdrop-blur-sm"
          aria-label="Close menu"
        />

        {/* Slide-out panel */}
        <div
          className={cn(
            "absolute top-0 right-0 h-full w-[min(20rem,85vw)] bg-background border-l border-border shadow-xl flex flex-col",
            "transition-transform duration-200 ease-out motion-reduce:transition-none",
            mobileOpen ? "translate-x-0" : "translate-x-full"
          )}
        >
          <div className="flex items-center justify-between p-4 border-b border-border">
            <span className="font-semibold">Menu</span>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="p-2 rounded-lg hover:bg-muted transition-colors"
              aria-label="Close menu"
            >
              <X className="size-5" />
            </button>
          </div>
          <div
            className="flex flex-col p-4 gap-1 overflow-y-auto [&_a]:px-4 [&_a]:py-3 [&_a]:rounded-lg [&_a]:font-medium [&_a]:hover:bg-muted [&_a]:transition-colors"
            onClick={() => setMobileOpen(false)}
          >
            {leftContent}
          </div>
        </div>
      </div>
    </>
  );
}
