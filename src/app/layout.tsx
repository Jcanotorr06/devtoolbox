import type { Metadata } from "next";
import "@fontsource-variable/bricolage-grotesque/wght.css";
import "@fontsource-variable/dm-sans/wght.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "@/styles/globals.css";
import { Shell } from "@/components/shell";

export const metadata: Metadata = {
  title: { default: "Dev Toolbox", template: "%s · Dev Toolbox" },
  description:
    "Free, open-source developer tools for formatting, converting, encoding, generating, and debugging.",
  applicationName: "Dev Toolbox",
  icons: { icon: "/favicon.ico", apple: "/icons/apple-icon-180x180.png" },
};

const initializeTheme = `try {
  const theme = localStorage.getItem("devtoolbox:theme") ?? (localStorage.getItem("theme") === "corporate" ? "light" : "dark");
  document.documentElement.dataset.theme = theme === "light" ? "light" : "dark";
} catch {}`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initializeTheme }} />
      </head>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
