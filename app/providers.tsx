// app/providers.ts
"use client";
import posthog from "posthog-js";
import { PostHogProvider } from "posthog-js/react";
import PostHogPageView from "./PostHogPageView";

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;

if (typeof window !== "undefined" && key) {
  posthog.init(key, {
    person_profiles: "identified_only",
    api_host: "/ingest",
    ui_host: "https://eu.posthog.com",
  });
}
export function CSPostHogProvider({ children }: { children: React.ReactNode }) {
  if (!key) return children;
  return (
    <PostHogProvider client={posthog}>
      <PostHogPageView />
      {children}
    </PostHogProvider>
  );
}
