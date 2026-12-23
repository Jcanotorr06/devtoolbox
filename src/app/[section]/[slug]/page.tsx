import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FavoriteButton } from "@/components/catalog-view";
import { ToolIcon } from "@/components/tool-icon";
import { ToolWorkspace } from "@/components/tool-workspace";
import { Separator } from "@/components/ui/separator";
import { toolCategory, tools, toolSection } from "@/tools/catalog";

type Props = { params: Promise<{ section: string; slug: string }> };

export function generateStaticParams() {
  return tools.map((tool) => ({ section: toolSection(tool), slug: tool.slug }));
}

export const dynamicParams = false;

async function getTool(params: Props["params"]) {
  const { section, slug } = await params;
  const tool = tools.find(
    (item) => toolSection(item) === section && item.slug === slug,
  );
  if (!tool) notFound();
  return tool;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tool = await getTool(params);
  return { title: tool.name, description: tool.description };
}

export default async function ToolPage({ params }: Props) {
  const tool = await getTool(params);
  const category = toolCategory(tool);
  return (
    <div className="page-frame @container">
      <nav className="mb-5 flex items-center gap-2 text-sm text-muted-foreground" aria-label="Breadcrumb">
        <Link className="rounded-sm hover:text-primary hover:underline" href="/">Tool library</Link>
        <ChevronRight className="size-3.5" aria-hidden="true" />
        <Link className="rounded-sm hover:text-primary hover:underline" href={`/?tab=${category.id}#tools`}>{category.label}</Link>
      </nav>
      <header className="flex items-start gap-3 sm:gap-4">
        <ToolIcon tool={tool} />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-3xl leading-none font-semibold tracking-tight sm:text-5xl">{tool.name}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">{tool.description}</p>
        </div>
        <FavoriteButton tool={tool} />
      </header>
      <Separator className="my-5 sm:my-6" />
      <ToolWorkspace toolId={tool.id} />
    </div>
  );
}
