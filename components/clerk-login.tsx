"use client";

import { SignIn } from "@clerk/nextjs";
import { useClerkReady } from "@/components/clerk-app-provider";

export default function ClerkLogin() {
  const clerkReady = useClerkReady();

  if (!clerkReady) {
    return (
      <div className="auth-pending-note">
        Clerk is not connected yet. Add the Clerk Publishable Key and Secret Key to the Cloudflare Worker before enabling email sign-in.
      </div>
    );
  }

  return (
    <div className="clerk-signin-wrap">
      <SignIn routing="hash" forceRedirectUrl="/" appearance={{ variables: { colorPrimary: "#318dc3", colorBackground: "#0d1926", colorForeground: "#f4f6f9", colorInput: "#091522", colorInputForeground: "#f4f6f9" } }} />
    </div>
  );
}
