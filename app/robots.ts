import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/dashboard",
          "/login",
          "/register",
          "/api/",
          "/pitch",
          "/prepare",
          "/preview",
        ],
      },
    ],
    sitemap: "https://uncertain.systems/sitemap.xml",
  };
}
