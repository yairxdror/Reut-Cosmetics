import type { NextConfig } from "next";

const isGithubPagesBuild = process.env.GITHUB_PAGES === "true";
const isFirebaseHostingBuild = process.env.FIREBASE_HOSTING === "true";
const isStaticExport = isGithubPagesBuild || isFirebaseHostingBuild;
const basePath = isGithubPagesBuild ? "/Reut-Cosmetics" : "";

const nextConfig: NextConfig = {
  // The site has a root layout per language, so the page for a wrong address
  // can't belong to either (see app/global-not-found.tsx).
  experimental: { globalNotFound: true },
  ...(isStaticExport && {
    output: "export",
  }),
  ...(isGithubPagesBuild && {
    basePath,
    assetPrefix: basePath,
  }),
  images: {
    unoptimized: isStaticExport,
  },
  // Development only. By default `next dev` keeps just 5 compiled pages and
  // drops any page idle for 60s, recompiling it on the next visit. In the
  // Docker dev container (webpack + polling over Docker Desktop's Windows
  // file share) such a recompile can take up to a minute, and the browser's
  // main JS bundle request waits on it — the page then sits there without
  // ever becoming interactive. The site has ~10 routes; keep them all
  // compiled for the whole session instead.
  onDemandEntries: {
    maxInactiveAge: 8 * 60 * 60 * 1000,
    pagesBufferLength: 30,
  },
  env: {
    // Exposed to the browser so the service worker (a plain static file,
    // registered by absolute URL) can be found under the GitHub Pages
    // subpath the same way every other asset is.
    NEXT_PUBLIC_BASE_PATH: basePath,
    // A Firebase static build must use same-origin API requests even when a
    // developer's ignored .env.local points at localhost.
    NEXT_PUBLIC_DEPLOY_TARGET: isFirebaseHostingBuild ? "firebase" : "default",
  },
};

export default nextConfig;
