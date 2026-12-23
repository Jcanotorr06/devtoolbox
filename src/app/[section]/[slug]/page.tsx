import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FavoriteButton } from "@/components/catalog-view";
import { ToolIcon } from "@/components/tool-icon";
import { ToolWorkspace } from "@/components/tool-workspace";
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
    <div className="page-frame workspace">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Tool library</Link>
        <ChevronRight size={14} />
        <Link href={`/?tab=${category.id}#tools`}>{category.label}</Link>
      </nav>
      <header className="workspace-heading">
        <ToolIcon tool={tool} />
        <div>
          <h1>{tool.name}</h1>
          <p>{tool.description}</p>
        </div>
        <FavoriteButton tool={tool} />
      </header>
      <ToolWorkspace toolId={tool.id} />
    </div>
  );
}
