import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Dev Toolbox",
    short_name: "Dev Toolbox",
    description: "Everyday tools for developers",
    start_url: "/",
    display: "standalone",
    background_color: "#18141b",
    theme_color: "#18141b",
    icons: [
      {
        src: "/icons/android-icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
    ],
  };
}
