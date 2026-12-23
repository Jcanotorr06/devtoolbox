"use client";

import {
  ArrowUpRight,
  Command,
  GitFork,
  LayoutGrid,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Star,
  Sun,
  Terminal,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { repository, searchTools, toolHref, tools } from "@/tools/catalog";
import { toggleTheme, useFavorites, useTheme } from "./preferences";
import { ToolIcon } from "./tool-icon";

const shortcuts = tools.slice(0, 6);

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const theme = useTheme();
  const favorites = useFavorites();
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const results = searchTools(query).slice(0, 8);
  const active = results[selected];

  const openSearch = useCallback(() => {
    if (!dialog.current?.open) {
      setQuery("");
      setSelected(0);
      dialog.current?.showModal();
    }
    searchInput.current?.focus();
  }, []);

  useEffect(() => {
    function onShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openSearch();
      }
    }
    function onStorage(event: StorageEvent) {
      if (event.key === "devtoolbox:theme" || event.key === null) {
        document.documentElement.dataset.theme =
          localStorage.getItem("devtoolbox:theme") === "light"
            ? "light"
            : "dark";
      }
    }
    window.addEventListener("keydown", onShortcut);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("keydown", onShortcut);
      window.removeEventListener("storage", onStorage);
    };
  }, [openSearch]);

  return (
    <div className="shell">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="topbar">
        <Link href="/" className="brand" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark">
            <Terminal size={19} strokeWidth={2.35} />
          </span>
          Dev Toolbox<span className="brand-dot">.</span>
        </Link>
        <div className="topbar-actions">
          <div className="search-slot">
            <button
              className="search-trigger"
              onClick={openSearch}
              aria-label="Search tools"
              aria-keyshortcuts="Control+K Meta+K"
            >
              <Search size={17} />
              <span>Search tools</span>
            </button>
            <kbd aria-hidden="true">
              Ctrl / <Command size={11} /> K
            </kbd>
          </div>
          <div className="header-links">
            <a className="header-link github-link" href={repository}>
              <GitFork size={16} /> <span>GitHub</span>
              <ArrowUpRight className="external-icon" size={13} />
            </a>
            <button
              className="icon-button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark"
                  ? "Switch to light theme"
                  : "Switch to dark theme"
              }
              title="Toggle theme"
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              className="icon-button mobile-menu"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-controls="sidebar"
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      <aside className="sidebar" id="sidebar" data-open={menuOpen}>
        <nav aria-label="Main navigation">
          <p className="nav-label">Workspace</p>
          <Link
            href="/"
            className="nav-link"
            data-active={pathname === "/"}
            onClick={() => setMenuOpen(false)}
          >
            <LayoutGrid size={17} /> All tools
          </Link>
          <Link
            href="/?tab=favorites#tools"
            className="nav-link"
            onClick={() => setMenuOpen(false)}
          >
            <Star size={17} /> Favorites
            {favorites.length > 0 && (
              <span className="nav-count">{favorites.length}</span>
            )}
          </Link>
          <p className="nav-label nav-group">Quick access</p>
          {shortcuts.map((tool) => (
            <Link
              key={tool.id}
              href={toolHref(tool)}
              className="nav-link"
              aria-current={pathname === toolHref(tool) ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
            >
              <ToolIcon tool={tool} />
              {tool.name}
            </Link>
          ))}
          {favorites.length > 0 && (
            <>
              <p className="nav-label nav-group">Starred tools</p>
              {tools
                .filter((tool) => favorites.includes(tool.id))
                .map((tool) => (
                  <Link
                    key={tool.id}
                    href={toolHref(tool)}
                    className="nav-link"
                    onClick={() => setMenuOpen(false)}
                  >
                    <ToolIcon tool={tool} />
                    {tool.name}
                  </Link>
                ))}
            </>
          )}
        </nav>
        <p className="sidebar-note">
          <ShieldCheck size={17} /> Tools run locally, except for the test
          inbox.
        </p>
      </aside>
      <main id="main" className="main-content">
        {children}
      </main>

      <dialog
        ref={dialog}
        className="search-dialog"
        aria-label="Search developer tools"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className="dialog-content">
          <form
            className="dialog-search"
            onSubmit={(event) => {
              event.preventDefault();
              if (!active) return;
              dialog.current?.close();
              router.push(toolHref(active));
            }}
          >
            <Search size={21} />
            <input
              ref={searchInput}
              type="search"
              placeholder="Search by name or task…"
              aria-label="Search by name or task"
              role="combobox"
              aria-autocomplete="list"
              aria-controls="search-results"
              aria-expanded="true"
              aria-activedescendant={active ? `search-${active.id}` : undefined}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setSelected(0);
              }}
              onKeyDown={(event) => {
                if (
                  !results.length ||
                  !["ArrowUp", "ArrowDown"].includes(event.key)
                )
                  return;
                event.preventDefault();
                const next =
                  (selected +
                    (event.key === "ArrowDown" ? 1 : -1) +
                    results.length) %
                  results.length;
                setSelected(next);
                document
                  .getElementById(`search-${results[next]?.id}`)
                  ?.scrollIntoView({ block: "nearest" });
              }}
            />
            <button
              type="button"
              className="icon-button"
              onClick={() => dialog.current?.close()}
              aria-label="Close search"
            >
              <X size={18} />
            </button>
          </form>
          <div
            className="dialog-results"
            id="search-results"
            role="listbox"
            aria-label="Matching tools"
          >
            {results.map((tool, index) => (
              <Link
                key={tool.id}
                id={`search-${tool.id}`}
                role="option"
                aria-selected={index === selected}
                href={toolHref(tool)}
                onClick={() => dialog.current?.close()}
              >
                <ToolIcon tool={tool} />
                <span>
                  {tool.name}
                  <small>{tool.description}</small>
                </span>
                <ArrowUpRight size={15} />
              </Link>
            ))}
          </div>
          {!results.length && (
            <p className="empty-state" role="status">
              No tools match your search.
            </p>
          )}
        </div>
      </dialog>
    </div>
  );
}
