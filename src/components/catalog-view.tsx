"use client";

import { ChevronRight, Search, Star, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { cn } from "@/lib/utils";
import { categories, searchTools, type Tool, toolHref, tools } from "@/tools/catalog";
import { toggleFavorite, useFavorites } from "./preferences";
import { ToolIcon } from "./tool-icon";

export function FavoriteButton({ tool }: { tool: Tool }) {
  const starred = useFavorites().includes(tool.id);
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-lg"
      className="favorite-button"
      onClick={() => toggleFavorite(tool.id)}
      aria-pressed={starred}
      aria-label={`Favorite ${tool.name}`}
      title={starred ? "Remove from favorites" : "Add to favorites"}
    >
      <Star fill={starred ? "currentColor" : "none"} />
    </Button>
  );
}

function ToolList({ items }: { items: readonly Tool[] }) {
  return (
    <ul className="grid overflow-hidden rounded-xl border bg-card text-card-foreground @min-[42rem]:grid-cols-2">
      {items.map((tool) => (
        <li key={tool.id} className="catalog-item flex min-w-0 items-center pr-2 odd:@min-[42rem]:border-r">
          <Link
            href={toolHref(tool)}
            className="group flex min-w-0 flex-1 self-stretch items-center gap-3 rounded-lg py-3.5 pr-2 pl-3 outline-offset-[-3px] hover:text-primary sm:pl-4"
          >
            <ToolIcon tool={tool} />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-sm leading-snug font-semibold">{tool.name}</span>
              <span className="text-[0.8125rem] leading-snug text-muted-foreground">
                {tool.description}
              </span>
            </div>
            <ChevronRight className="hidden size-4 shrink-0 text-muted-foreground group-hover:text-primary sm:block" aria-hidden="true" />
          </Link>
          <FavoriteButton tool={tool} />
        </li>
      ))}
    </ul>
  );
}

const filters = [
  { id: "", label: "All tools" },
  ...categories,
  { id: "favorites", label: "Favorites" },
];

const legacyFilters: Record<string, string> = {
  others: "formatters",
  decoders: "encoders",
  beautifiers: "formatters",
  minifiers: "formatters",
  validators: "inspectors",
  parsers: "inspectors",
};

export function Catalog() {
  const requested = useSearchParams()?.get("tab") ?? "";
  const filter = filters.some(({ id }) => id === requested)
    ? requested
    : Object.hasOwn(legacyFilters, requested)
      ? legacyFilters[requested]
      : "";
  const [query, setQuery] = useState("");
  const filterInput = useRef<HTMLInputElement>(null);
  const favorites = useFavorites();
  const candidates =
    filter === "favorites"
      ? tools.filter((tool) => favorites.includes(tool.id))
      : tools.filter((tool) => !filter || tool.category === filter);
  const results = searchTools(query, candidates);

  return (
    <section id="tools" className="@container scroll-mt-20" aria-label="Tools">
      <div className="mb-4 flex flex-col gap-3 @min-[54rem]:flex-row @min-[54rem]:items-center @min-[54rem]:justify-between">
        <nav className="flex flex-wrap gap-1" aria-label="Tool categories">
          {filters.map(({ id, label }) => (
            <Link
              key={id}
              href={id ? `/?tab=${id}` : "/"}
              scroll={false}
              className={cn(buttonVariants({ variant: "ghost" }), "filter-link")}
              aria-current={filter === id ? "true" : undefined}
            >
              {id === "favorites" && <Star data-icon="inline-start" />}
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <InputGroup className="max-w-xs @min-[54rem]:w-44">
            <InputGroupInput
              ref={filterInput}
              type="search"
              className="[&::-webkit-search-cancel-button]:appearance-none"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter tools"
              aria-label="Filter tools"
            />
            <InputGroupAddon><Search aria-hidden="true" /></InputGroupAddon>
            {query && (
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  size="icon-xs"
                  aria-label="Clear filter"
                  onClick={() => {
                    setQuery("");
                    filterInput.current?.focus();
                  }}
                >
                  <X />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
          <Badge variant="secondary" role="status" className="shrink-0">
            {results.length} {results.length === 1 ? "tool" : "tools"}
          </Badge>
        </div>
      </div>
      {results.length > 0 ? (
        <ToolList items={results} />
      ) : (
        <Empty className="border bg-card">
          <EmptyHeader>
            <EmptyTitle>
              {filter === "favorites" && !query ? "No favorites yet" : "No matching tools"}
            </EmptyTitle>
            <EmptyDescription>
              {filter === "favorites" && !query
                ? "Star a tool to save it here."
                : "Try a different search or category."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </section>
  );
}

export function CatalogFallback() {
  return (
    <section id="tools" className="@container scroll-mt-20" aria-label="Tools">
      <ToolList items={tools} />
    </section>
  );
}
