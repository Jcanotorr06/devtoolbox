import {
  ArrowDown,
  ArrowUpRight,
  Braces,
  Check,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Catalog, CatalogFallback } from "@/components/catalog-view";
import { repository, tools } from "@/tools/catalog";

export default function HomePage() {
  return (
    <div className="page-frame home">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h1 id="hero-title">
            Everyday tools <br />
            for <em>developers.</em>
          </h1>
          <p>
            Format, convert, generate, and debug in one place. Free, open
            source, and built for your daily workflow.
          </p>
          <div className="hero-actions">
            <a className="button primary-button" href="#tools">
              Browse tools <ArrowDown size={16} />
            </a>
            <a className="text-link" href={repository}>
              View source <ArrowUpRight size={16} />
            </a>
          </div>
        </div>
        <div className="hero-visual">
          <div className="mini-editor">
            <div className="mini-top">
              <Braces size={16} />
              <Link
                href="/tools/json-formatter"
                className="mini-editor-link"
                aria-label="toolbox.json, open in JSON Formatter"
              >
                toolbox.json
              </Link>
              <span className="mini-open">
                <ArrowUpRight size={15} />
              </span>
            </div>
            <div className="mini-code" aria-hidden="true">
              <span>
                <i>1</i>
                <b>{"{"}</b>
              </span>
              <span>
                <i>2</i>
                {"  "}
                <b>&quot;toolkit&quot;</b>
                {": "}
                <strong>&quot;Dev Toolbox&quot;</strong>
                {","}
              </span>
              <span>
                <i>3</i>
                {"  "}
                <b>&quot;tools&quot;</b>
                {": "}
                <em>{tools.length}</em>
                {","}
              </span>
              <span>
                <i>4</i>
                {"  "}
                <b>&quot;openSource&quot;</b>
                {": "}
                <em>true</em>
              </span>
              <span>
                <i>5</i>
                <b>{"}"}</b>
              </span>
            </div>
            <div className="mini-bottom" aria-hidden="true">
              <Check size={13} />
              <span>Valid JSON</span>
              <span>UTF-8</span>
            </div>
          </div>
        </div>
      </section>
      <Suspense fallback={<CatalogFallback />}>
        <Catalog />
      </Suspense>
      <footer className="site-footer">
        <span>
          <ShieldCheck size={16} /> Tool inputs stay in your browser. Temporary
          Email uses Maildrop.
        </span>
        <a href={repository}>
          Open source <ArrowUpRight size={14} />
        </a>
      </footer>
    </div>
  );
}
