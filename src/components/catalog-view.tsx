"use client";

import { ArrowUpRight, Search, Star, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  categories,
  searchTools,
  type Tool,
  toolCategory,
  toolHref,
  tools,
} from "@/tools/catalog";
import { toggleFavorite, useFavorites } from "./preferences";
import { ToolIcon } from "./tool-icon";

export function FavoriteButton({ tool }: { tool: Tool }) {
  const starred = useFavorites().includes(tool.id);
  return (
    <button
      className="icon-button favorite-button"
      onClick={() => toggleFavorite(tool.id)}
      aria-pressed={starred}
      aria-label={`Favorite ${tool.name}`}
      title={starred ? "Remove from favorites" : "Add to favorites"}
    >
      <Star size={17} fill={starred ? "currentColor" : "none"} />
    </button>
  );
}

function ToolCard({ tool }: { tool: Tool }) {
  return (
    <article className="tool-card" data-tone={toolCategory(tool).tone}>
      <div className="card-top">
        <ToolIcon tool={tool} />
        <FavoriteButton tool={tool} />
      </div>
      <Link href={toolHref(tool)} className="card-link">
        <h3>{tool.name}</h3>
        <ArrowUpRight size={18} />
      </Link>
      <p>{tool.description}</p>
    </article>
  );
}

const filters = [
  { id: "", label: "All tools" },
  ...categories,
  { id: "favorites", label: "Favorites" },
];

export function Catalog() {
  const searchParams = useSearchParams();
  const legacyFilters: Record<string, string> = {
    others: "formatters",
    decoders: "encoders",
    beautifiers: "formatters",
    minifiers: "formatters",
    validators: "inspectors",
    parsers: "inspectors",
  };
  const requested = searchParams?.get("tab") ?? "";
  const filter = filters.some(({ id }) => id === requested)
    ? requested
    : Object.hasOwn(legacyFilters, requested)
      ? legacyFilters[requested]
      : "";
  const [query, setQuery] = useState("");
  const favorites = useFavorites();
  const candidates =
    filter === "favorites"
      ? tools.filter((tool) => favorites.includes(tool.id))
      : tools.filter((tool) => !filter || tool.category === filter);
  const results = searchTools(query, candidates);

  return (
    <section id="tools" className="catalog" aria-labelledby="catalog-heading">
      <div className="catalog-heading">
        <div>
          <h2 id="catalog-heading">Tool library</h2>
        </div>
        <div className="catalog-search">
          <Search size={17} />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter tools…"
            aria-label="Filter tools"
          />
          {query && (
            <button
              className="icon-button"
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear filter"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>
      <div className="catalog-controls">
        <nav className="filter-list" aria-label="Tool categories">
          {filters.map(({ id, label }) => (
            <Link
              key={id}
              href={id ? `/?tab=${id}` : "/"}
              scroll={false}
              className="filter-chip"
              aria-current={filter === id ? "true" : undefined}
            >
              {id === "favorites" && <Star size={13} />}
              {label}
            </Link>
          ))}
        </nav>
        <span className="result-count" role="status">
          {results.length} {results.length === 1 ? "tool" : "tools"}
        </span>
      </div>
      {results.length > 0 ? (
        <div className="tool-grid">
          {results.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      ) : (
        <p className="empty-state">
          {filter === "favorites" && !query
            ? "Star a tool to save it here."
            : "No tools match your search."}
        </p>
      )}
    </section>
  );
}

export function CatalogFallback() {
  return (
    <section id="tools" className="catalog" aria-labelledby="catalog-heading">
      <div className="catalog-heading">
        <h2 id="catalog-heading">Tool library</h2>
      </div>
      <div className="tool-grid">
        {tools.map((tool) => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </div>
    </section>
  );
}
