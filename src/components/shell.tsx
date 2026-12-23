"use client";

import { ArrowUpRight, GitFork, LayoutGrid, Menu, Moon, Star, Sun } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { repository, toolHref, tools } from "@/tools/catalog";
import { toggleTheme, useFavorites, useTheme } from "./preferences";
import { ToolIcon } from "./tool-icon";
import { ToolSearch } from "./tool-search";

const shortcuts = tools.slice(0, 6);

function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const favorites = useFavorites();
  const starred = tools.filter((tool) => favorites.includes(tool.id));

  return (
    <nav className="flex flex-col gap-1" aria-label="Main navigation">
      <Link href="/" className="nav-link" aria-current={pathname === "/" ? "page" : undefined} onClick={onNavigate}>
        <LayoutGrid className="size-4" aria-hidden="true" /> Tool library
      </Link>
      <Link href="/?tab=favorites#tools" className="nav-link" onClick={onNavigate}>
        <Star className="size-4" aria-hidden="true" /> Favorites
        {favorites.length > 0 && <Badge variant="secondary" className="ml-auto">{favorites.length}</Badge>}
      </Link>
      <Separator className="my-3" />
      <p className="px-2 pb-1 text-xs font-medium text-muted-foreground">Quick access</p>
      {shortcuts.map((tool) => (
        <Link
          key={tool.id}
          href={toolHref(tool)}
          className="nav-link"
          aria-current={pathname === toolHref(tool) ? "page" : undefined}
          onClick={onNavigate}
        >
          <ToolIcon tool={tool} compact />
          {tool.name}
        </Link>
      ))}
      {starred.length > 0 && (
        <>
          <Separator className="my-3" />
          <p className="px-2 pb-1 text-xs font-medium text-muted-foreground">Starred tools</p>
          {starred.map((tool) => (
            <Link key={tool.id} href={toolHref(tool)} className="nav-link" onClick={onNavigate}>
              <ToolIcon tool={tool} compact />
              {tool.name}
            </Link>
          ))}
        </>
      )}
    </nav>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key === "devtoolbox:theme" || event.key === null) {
        document.documentElement.dataset.theme =
          localStorage.getItem("devtoolbox:theme") === "light" ? "light" : "dark";
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 flex h-15 items-center justify-between gap-2 border-b bg-sidebar px-3 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-1.5 rounded-sm font-display text-lg leading-none font-semibold tracking-tight sm:gap-2">
          <Image src="/icons/android-icon-192x192.png" alt="" width={34} height={34} unoptimized />
          Dev Toolbox
        </Link>
        <div className="flex items-center gap-1 sm:gap-2">
          <ToolSearch />
          <Button
            variant="ghost"
            className="hidden sm:inline-flex"
            nativeButton={false}
            render={<a href={repository} />}
          >
            <GitFork data-icon="inline-start" /> GitHub
          </Button>
          <Button
            variant="ghost"
            size="icon-lg"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            title="Toggle theme"
          >
            {theme === "dark" ? <Sun /> : <Moon />}
          </Button>
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger render={<Button variant="ghost" size="icon-lg" className="md:hidden" aria-label="Open menu" />}>
              <Menu />
            </SheetTrigger>
            <SheetContent side="left" className="overflow-y-auto">
              <SheetHeader><SheetTitle>Dev Toolbox</SheetTitle></SheetHeader>
              <div className="px-4 pb-5">
                <Navigation onNavigate={() => setMenuOpen(false)} />
                <Separator className="my-3" />
                <a href={repository} className="nav-link">
                  <GitFork className="size-4" aria-hidden="true" /> GitHub
                  <ArrowUpRight className="ml-auto size-3.5" aria-hidden="true" />
                </a>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>
      <div className="md:grid md:min-h-[calc(100dvh-3.75rem)] md:grid-cols-[12.5rem_minmax(0,1fr)] xl:grid-cols-[14rem_minmax(0,1fr)]">
        <aside className="hidden border-r bg-sidebar md:block">
          <div className="sticky top-15 max-h-[calc(100dvh-3.75rem)] overflow-auto px-3 py-5 xl:px-4">
            <Navigation />
          </div>
        </aside>
        <main id="main" tabIndex={-1} className="min-w-0 outline-none">
          {children}
        </main>
      </div>
    </>
  );
}
