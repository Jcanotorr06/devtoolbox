import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="page-frame flex flex-col items-start gap-4">
      <h1 className="font-display text-4xl font-semibold tracking-tight">Page not found</h1>
      <p className="text-muted-foreground">This URL doesn’t match a Dev Toolbox page.</p>
      <Button nativeButton={false} render={<Link href="/" />}>
        Browse tools
      </Button>
    </div>
  );
}
