"use client";

import { ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { searchTools, toolHref } from "@/tools/catalog";
import { ToolIcon } from "./tool-icon";

export function ToolSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const results = searchTools(query).slice(0, 8);
  const active = results[selected];

  const setSearchOpen = useCallback((nextOpen: boolean) => {
    if (nextOpen) {
      setQuery("");
      setSelected(0);
    }
    setOpen(nextOpen);
  }, []);

  useEffect(() => {
    function onShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (open) input.current?.focus();
        else setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, [open, setSearchOpen]);

  return (
    <Dialog open={open} onOpenChange={setSearchOpen}>
      <DialogTrigger
        render={
          <Button
            variant="outline"
            size="lg"
            className="w-9 sm:w-60 sm:justify-start"
            aria-label="Search tools"
            aria-keyshortcuts="Control+K Meta+K"
          />
        }
      >
        <Search data-icon="inline-start" />
        <span className="hidden sm:inline">Search tools</span>
        <kbd aria-hidden="true" className="ml-auto hidden rounded border px-1.5 font-sans text-[0.6875rem] text-muted-foreground sm:inline">
          Ctrl / ⌘ K
        </kbd>
      </DialogTrigger>
      <DialogContent initialFocus={input} className="sm:max-w-lg">
        <DialogTitle>Search tools</DialogTitle>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!active) return;
            setSearchOpen(false);
            router.push(toolHref(active));
          }}
        >
          <InputGroup className="h-10">
            <InputGroupInput
              ref={input}
              type="search"
              placeholder="Search by name or task"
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
                if (!results.length || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
                event.preventDefault();
                const step = event.key === "ArrowDown" ? 1 : -1;
                const next = (selected + step + results.length) % results.length;
                setSelected(next);
                document.getElementById(`search-${results[next]?.id}`)?.scrollIntoView({ block: "nearest" });
              }}
            />
            <InputGroupAddon><Search aria-hidden="true" /></InputGroupAddon>
          </InputGroup>
        </form>
        <div id="search-results" role="listbox" aria-label="Matching tools" className="max-h-[min(24rem,50dvh)] overflow-y-auto">
          {results.map((tool, index) => (
            <Link
              key={tool.id}
              id={`search-${tool.id}`}
              role="option"
              tabIndex={-1}
              aria-selected={index === selected}
              href={toolHref(tool)}
              className="flex items-center gap-3 rounded-lg p-2 hover:bg-muted aria-selected:bg-accent aria-selected:text-accent-foreground"
              onClick={() => setSearchOpen(false)}
            >
              <ToolIcon tool={tool} />
              <span className="min-w-0 flex-1 font-medium">
                {tool.name}
                <span className="block text-xs font-normal text-muted-foreground">{tool.description}</span>
              </span>
              <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          ))}
        </div>
        {!results.length && (
          <p className="text-sm text-muted-foreground" role="status">No matching tools. Try a different search.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
