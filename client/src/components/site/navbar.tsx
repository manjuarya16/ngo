import React, { useEffect, useState } from "react";
import { Link, Image, usePathname } from "./next-compat";
import { Menu, Moon, Sun, X } from "lucide-react";
import { nav } from "../../lib/site-data";
import { useTheme } from "./theme-provider";
import { cn } from "../../lib/utils";
import { Sheet, SheetContent } from "../ui/sheet";
import { useAuthStore } from "../../store";
import { getToken, isTokenExpired } from "../../lib/auth-utils";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const pathname = usePathname();

  const { userLoggedIn } = useAuthStore();
  const token = getToken();
  const isLoggedIn = userLoggedIn || (token && !isTokenExpired(token));

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        theme === "dark"
          ? scrolled
            ? "glass shadow-soft"
            : "border-b border-transparent bg-transparent"
          : "border-b border-[#2a3650] shadow-soft",
      )}
      style={
        theme === "light"
          ? { backgroundColor: "#161f30", backdropFilter: "blur(18px)" }
          : scrolled
            ? undefined
            : { backdropFilter: "blur(6px)" }
      }
    >
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-6 px-6 py-5 sm:px-8 lg:px-10">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-3"
          aria-label="Ngo Hive Management System home"
        >
          <span className="min-w-0">
            <Image
              src="/logo/logo-2.png"
              alt="NGO Hive Management System"
              width={281}
              height={88}
              className="h-14 w-auto max-w-full object-contain"
            />
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <nav aria-label="Main" className="hidden items-center gap-1.5 lg:flex">
            {nav.map((item) => {
              const isActive = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  href={item.to}
                  data-status={isActive ? "active" : undefined}
                  className={cn(
                    "rounded-lg px-4 py-2.5 text-[1.05rem] font-semibold transition-colors data-[status=active]:text-brand",
                    theme === "light"
                      ? "text-[#c6cad3] hover:text-white data-[status=active]:text-[#fec74b]"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={toggle}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            className={cn(
              "grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-border cursor-pointer transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              theme === "light"
                ? "text-[#c6cad3] hover:text-white"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {theme === "dark" ? (
              <Sun className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Moon className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          {isLoggedIn ? (
            <Link
              href="/dashboard"
              className={cn(
                "hidden rounded-xl border border-border px-4 py-2.5 text-[1.05rem] font-semibold transition-colors hover:bg-accent sm:inline-flex",
                theme === "light" ? "text-white hover:text-brand" : "text-foreground"
              )}
            >
              Dashboard
            </Link>
          ) : (
            <Link
              href="/auth/login"
              className={cn(
                "hidden rounded-xl border border-border px-4 py-2.5 text-[1.05rem] font-semibold transition-colors hover:bg-accent sm:inline-flex",
                theme === "light" ? "text-white hover:text-brand" : "text-foreground"
              )}
            >
              Login
            </Link>
          )}

          <Link
            href="/book-a-demo#demo-form"
            className="brand-gradient hidden rounded-xl px-6 py-3 text-[1.05rem] font-bold text-brand-foreground shadow-soft transition-transform hover:-translate-y-0.5 sm:inline-flex"
          >
            Talk to sales
          </Link>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            className={cn(
              "grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-xl border border-border lg:hidden",
              theme === "light" ? "text-[#c6cad3]" : "text-foreground",
            )}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          id="mobile-nav"
          side="right"
          className="w-[min(24rem,100vw)] border-l border-border bg-[#161f30] !p-0 !gap-0 text-white sm:w-[22rem] [&>button]:hidden"
        >
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <Image
                src="/logo/logo-2.png"
                alt="NGO Hive Management System"
                width={281}
                height={88}
                className="h-10 w-auto"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid h-11 w-11 place-items-center rounded-full border border-white/20 text-white/90 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav aria-label="Mobile" className="flex flex-1 flex-col gap-2 px-4 py-6">
              {nav.map((item) => {
                const isActive = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.to}
                    href={item.to}
                    data-status={isActive ? "active" : undefined}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "rounded-2xl px-4 py-3 text-lg font-semibold transition-colors",
                      "text-white/75 hover:bg-white/10 hover:text-white data-[status=active]:bg-brand data-[status=active]:text-brand-foreground",
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}

              <div className="mt-auto px-1 pb-4 pt-6 space-y-3">
                {isLoggedIn ? (
                  <Link
                    href="/dashboard"
                    onClick={() => setOpen(false)}
                    className="block rounded-2xl border border-white/20 px-5 py-3 text-center text-lg font-semibold text-white hover:bg-white/10"
                  >
                    Dashboard
                  </Link>
                ) : (
                  <Link
                    href="/auth/login"
                    onClick={() => setOpen(false)}
                    className="block rounded-2xl border border-white/20 px-5 py-3 text-center text-lg font-semibold text-white hover:bg-white/10"
                  >
                    Login
                  </Link>
                )}
                <Link
                  href="/book-a-demo#demo-form"
                  onClick={() => setOpen(false)}
                  className="brand-gradient block rounded-2xl px-5 py-4 text-center text-lg font-bold text-brand-foreground shadow-soft"
                >
                  Talk to sales
                </Link>
              </div>
            </nav>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
