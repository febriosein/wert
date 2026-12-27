import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/alat", "/privacy", "/terms", "/bantuan", "/help"],
        disallow: ["/api/", "/u/", "/*?*"],
      },
    ],
  };
}
