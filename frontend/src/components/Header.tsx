"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useMe } from "@/lib/hooks";
import { useToast } from "./Toast";
import { ButtonLink, cx, Mark } from "./ui";

const NAV = [
  { href: "/plan", label: "Plan a trip" },
  { href: "/destinations", label: "Destinations" },
  { href: "/trips", label: "My trips", auth: true },
  { href: "/community", label: "Group trips" },
];

export function Wordmark() {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="Safarnama, home">
      <Mark className="size-8" />
      <span className="text-[1.4rem] leading-none font-extrabold tracking-tight [font-stretch:118%]">Safarnama</span>
    </Link>
  );
}

export function Header() {
  const path = usePathname();
  const me = useMe();
  const [menuOpen, setMenuOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(path);
  const scrolled = useScrolled();
  // Close the mobile menu when the route changes.
  if (openedAt !== path) {
    setOpenedAt(path);
    setMenuOpen(false);
  }
  const links = NAV.filter((n) => !n.auth || me.data);
  const active = (href: string) => path === href || path.startsWith(`${href}/`);
  // On the home page the header lies over the night sky until you scroll.
  const night = path === "/" && !scrolled && !menuOpen;

  return (
    <header
      style={{ viewTransitionName: "site-header" }}
      className={cx(
        "no-print sticky top-0 z-40 border-b transition-colors duration-200",
        path === "/" && "-mb-[calc(4rem+1px)]",
        night ? "on-night border-transparent text-white" : "border-rule bg-card text-ink",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Wordmark />
        <nav aria-label="Main" className="ml-6 hidden items-center gap-1 md:flex">
          {links.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active(n.href) ? "page" : undefined}
              className="border-b-3 border-transparent px-3 py-1 font-semibold underline-offset-8 hover:border-current aria-[current=page]:border-marigold"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {me.data ? (
            <AccountMenu name={me.data.name} email={me.data.email} />
          ) : me.data === null ? (
            <>
              <Link href="/signin" className="hidden px-3 py-2 font-semibold underline-offset-4 hover:underline sm:block">
                Sign in
              </Link>
              <ButtonLink href="/signup" size="sm" variant={night ? "primary" : "accent"}>
                Sign up
              </ButtonLink>
            </>
          ) : null}
          <button
            type="button"
            className="grid size-11 cursor-pointer place-items-center rounded-lg md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <svg viewBox="0 0 20 20" className="size-6" aria-hidden="true" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M3 6h14" className={cx("origin-center transition-transform duration-200", menuOpen && "translate-y-[4px] rotate-45")} />
              <path d="M3 14h14" className={cx("origin-center transition-transform duration-200", menuOpen && "-translate-y-[4px] -rotate-45")} />
            </svg>
          </button>
        </div>
      </div>
      <nav id="mobile-nav" aria-label="Main" hidden={!menuOpen} className="menu-in border-t border-rule bg-card px-4 pt-2 pb-4 md:hidden">
        <ul className="flex flex-col">
          {links.map((n) => (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={active(n.href) ? "page" : undefined}
                className="flex h-12 items-center border-l-4 border-transparent px-3 text-lg font-semibold aria-[current=page]:border-marigold"
              >
                {n.label}
              </Link>
            </li>
          ))}
          {me.data === null && (
            <li>
              <Link href="/signin" className="flex h-12 items-center border-l-4 border-transparent px-3 text-lg font-semibold">
                Sign in
              </Link>
            </li>
          )}
        </ul>
      </nav>
    </header>
  );
}

function useScrolled() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return scrolled;
}

function AccountMenu({ name, email }: { name: string; email: string }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const qc = useQueryClient();
  const router = useRouter();
  const toast = useToast();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        ref.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function signOut() {
    setBusy(true);
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      // The session may already be gone; signing out locally is still right.
    }
    qc.clear();
    qc.setQueryData(["me"], null);
    setBusy(false);
    setOpen(false);
    toast("Signed out");
    router.push("/");
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls="account-menu"
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 items-center gap-2 rounded-full border border-ink/20 bg-card pr-3 pl-1 text-ink hover:border-ink cursor-pointer"
      >
        <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-ink font-display text-paper">
          {name.trim()[0]?.toUpperCase() ?? "?"}
        </span>
        <span className="max-w-28 truncate text-sm font-semibold">{name}</span>
        <span className="sr-only">: account menu</span>
      </button>
      {open && (
        <div
          id="account-menu"
          className="absolute right-0 mt-2 w-64 animate-fade-in rounded-[var(--radius-card)] border border-rule bg-card p-2 text-ink shadow-lift"
        >
          <p className="truncate px-3 pt-1 pb-2 text-sm text-ink-faint">{email}</p>
          <ul className="flex flex-col border-t border-rule pt-1">
            <li>
              <Link href="/trips" onClick={() => setOpen(false)} className="flex h-10 items-center rounded-md px-3 hover:bg-ink/[0.06]">
                My trips
              </Link>
            </li>
            <li>
              <Link href="/account" onClick={() => setOpen(false)} className="flex h-10 items-center rounded-md px-3 hover:bg-ink/[0.06]">
                Account
              </Link>
            </li>
            <li>
              <button
                type="button"
                onClick={signOut}
                disabled={busy}
                className="flex h-10 w-full items-center rounded-md px-3 text-left hover:bg-ink/[0.06] disabled:opacity-60"
              >
                {busy ? "Signing out…" : "Sign out"}
              </button>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
