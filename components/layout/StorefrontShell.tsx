"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { NewsletterSection } from "@/components/layout/NewsletterSection";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { UtilityBar } from "@/components/layout/UtilityBar";

interface StorefrontShellProps {
  readonly children: ReactNode;
}

export function StorefrontShell({ children }: StorefrontShellProps) {
  const pathname = usePathname();
  const { lines, isHydrated, catalogAvailable } = useCart();
  const router = useRouter();
  const previousPath = useRef(pathname);

  // Next keeps layouts mounted across links. Retry a failed shell read when
  // navigating so a recovered product page can use its cart immediately.
  useEffect(() => {
    if (previousPath.current !== pathname && !catalogAvailable) router.refresh();
    previousPath.current = pathname;
  }, [catalogAvailable, pathname, router]);

  const usesCheckoutShell =
    pathname === "/checkout" && isHydrated && lines.length > 0;

  if (usesCheckoutShell) return children;

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <UtilityBar />
      <SiteHeader />
      {children}
      <NewsletterSection />
      <SiteFooter />
    </>
  );
}
