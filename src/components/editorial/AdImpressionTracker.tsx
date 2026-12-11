"use client";

import React, { useEffect, useRef } from "react";

export function AdImpressionTracker({
  adId,
  children,
}: {
  adId: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const storageKey = `kowantara_ad_imp_${adId}`;
    try {
      if (sessionStorage.getItem(storageKey)) return;
    } catch {
      // Ignore storage errors
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        try {
          sessionStorage.setItem(storageKey, "1");
        } catch {
          // Ignore
        }
        fetch(`/api/ads/${encodeURIComponent(adId)}/impression`, {
          method: "POST",
        }).catch(() => {});
      },
      { threshold: 0.5 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [adId]);

  return <div ref={ref} className="w-full">{children}</div>;
}
