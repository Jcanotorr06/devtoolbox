import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page-frame workspace">
      <h1>Page not found</h1>
      <p className="muted">This URL doesn’t match a Dev Toolbox page.</p>
      <Link className="button primary-button" href="/">
        Browse tools
      </Link>
    </div>
  );
}
