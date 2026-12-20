"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";

// Subscribe to a revision only. The normal page endpoint still determines
// which content and privileged fields this session is allowed to see.
export function usePortalUpdates(version?: string) {
  const router = useRouter();
  const latest = useRef(version);
  latest.current = version;
  const enabled = !!version;
  useEffect(() => {
    if (!enabled) return;
    const client = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    );
    let pending: ReturnType<typeof setTimeout> | undefined;
    let disposed = false,
      connected = false,
      checking = false,
      lastCheck = 0;
    function changed(next?: string) {
      if (disposed || document.hidden || !next || next === latest.current)
        return;
      clearTimeout(pending);
      pending = setTimeout(() => {
        if (!disposed && next !== latest.current) router.refresh();
      }, 200);
    }
    async function reconcile() {
      if (checking || disposed || document.hidden) return;
      checking = true;
      lastCheck = Date.now();
      try {
        const { data } = await client
          .from("portal_revision")
          .select("version")
          .eq("id", 1)
          .single();
        changed(data?.version);
      } finally {
        checking = false;
      }
    }
    const channel = client
      .channel("portal-updates")
      .on(
        "postgres_changes",
        { schema: "public", table: "portal_revision", event: "UPDATE" },
        (p) => changed(p.new.version),
      )
      .subscribe((status) => {
        connected = status === "SUBSCRIBED";
        if (connected) void reconcile();
      });
    const timer = setInterval(() => {
      if (!connected || Date.now() - lastCheck >= 60000) void reconcile();
    }, 15000);
    window.addEventListener("online", reconcile);
    window.addEventListener("pageshow", reconcile);
    document.addEventListener("visibilitychange", reconcile);
    return () => {
      disposed = true;
      clearInterval(timer);
      clearTimeout(pending);
      window.removeEventListener("online", reconcile);
      window.removeEventListener("pageshow", reconcile);
      document.removeEventListener("visibilitychange", reconcile);
      void client.removeChannel(channel);
    };
  }, [enabled, router]);
}
