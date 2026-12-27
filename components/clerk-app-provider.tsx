"use client";

import { ClerkProvider } from "@clerk/nextjs";
import { createContext, useContext, type ReactNode } from "react";

const ClerkReadyContext = createContext(false);

export function useClerkReady() {
  return useContext(ClerkReadyContext);
}

export default function ClerkAppProvider({
  publishableKey,
  children
}: {
  publishableKey?: string;
  children: ReactNode;
}) {
  const ready = Boolean(publishableKey);
  return (
    <ClerkReadyContext.Provider value={ready}>
      {ready ? <ClerkProvider publishableKey={publishableKey!}>{children}</ClerkProvider> : children}
    </ClerkReadyContext.Provider>
  );
}
