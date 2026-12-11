"use client";

import React, { useEffect, useState } from "react";
import { Eye } from "lucide-react";
import { formatViewCount } from "@/lib/reading-time";

interface ArticleViewTrackerProps {
  slug: string;
  initialViews: number;
}

export function ArticleViewTracker({
  slug,
  initialViews,
}: ArticleViewTrackerProps) {
  const [views, setViews] = useState(initialViews);

  useEffect(() => {
    const storageKey = `kowantara_viewed_${slug}`;
    try {
      if (sessionStorage.getItem(storageKey)) return;
      sessionStorage.setItem(storageKey, "1");
    } catch {
      // Proceed even if sessionStorage is unavailable
    }

    fetch(`/api/articles/${encodeURIComponent(slug)}/view`, {
      method: "POST",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.viewCount === "number") {
          setViews(data.viewCount);
        }
      })
      .catch(() => {});
  }, [slug]);

  return (
    <span className="inline-flex items-center gap-1">
      <Eye className="h-3 w-3" />
      <span>{formatViewCount(views)} DIBACA</span>
    </span>
  );
}
