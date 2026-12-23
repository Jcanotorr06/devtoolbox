import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Dev Toolbox",
    short_name: "Dev Toolbox",
    description: "Everyday tools for developers",
    start_url: "/",
    display: "standalone",
    background_color: "#101317",
    theme_color: "#101317",
    icons: [
      {
        src: "/icons/android-icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
    ],
  };
}
