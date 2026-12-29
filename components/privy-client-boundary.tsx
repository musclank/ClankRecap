"use client";

import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { usePathname } from "next/navigation";

type ProviderProps = { appId?: string; children: ReactNode };
type ProviderComponent = ComponentType<ProviderProps>;

export default function PrivyClientBoundary({ appId, children }: ProviderProps) {
  const pathname = usePathname();
  const needsPrivy = pathname === "/login" || pathname.startsWith("/login/") || pathname === "/dashboard" || pathname.startsWith("/dashboard/") || pathname === "/swap" || pathname.startsWith("/swap/");
  const [Provider, setProvider] = useState<ProviderComponent | null>(null);

  useEffect(() => {
    if (!needsPrivy || Provider) return;
    let active = true;
    import("./privy-app-provider").then((module) => {
      if (active) setProvider(() => module.default);
    }).catch(() => {
      if (active) setProvider(null);
    });
    return () => { active = false; };
  }, [needsPrivy, Provider]);

  if (!needsPrivy) return <>{children}</>;
  if (!Provider) {
    return <div role="status" style={{ minHeight: "45vh", display: "flex", alignItems: "center", justifyContent: "center", color: "#586078", fontSize: 14 }}>Preparing secure wallet access…</div>;
  }
  return <Provider appId={appId}>{children}</Provider>;
}
