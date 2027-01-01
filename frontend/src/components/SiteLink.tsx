"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { localizePath, splitPath } from "@/lib/language";

// A link to another page of the site, given by its Hebrew address: from a page
// under /en it leads to the English one.
export default function SiteLink({ href, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const { language } = splitPath(usePathname());
  return <Link href={localizePath(href, language)} {...props} />;
}

// The open page by its Hebrew address, and a way to move to another the same way.
export function useSitePath() {
  const router = useRouter();
  const { language, path } = splitPath(usePathname());
  return { path, goTo: (href: string) => router.push(localizePath(href, language)) };
}
