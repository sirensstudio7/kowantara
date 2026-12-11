"use client";

import React, { useState } from "react";
import { Link2, Check } from "lucide-react";

interface ShareButtonsProps {
  title: string;
  url: string;
}

export function ShareButtons({ title, url }: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);

  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(`${title} — ${url}`);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const iconBtnClass =
    "inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)]";

  return (
    <div className="flex items-center gap-2">
      <span className="editorial-kicker mr-1">Bagikan</span>

      {/* WhatsApp */}
      <a
        href={`https://wa.me/?text=${encodedText}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Bagikan ke WhatsApp"
        title="Bagikan ke WhatsApp"
        className={iconBtnClass}
      >
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12.031 2C6.504 2 2.008 6.494 2.008 12.02c0 1.766.462 3.49 1.339 5.01L2 22l5.107-1.339a9.97 9.97 0 0 0 4.924 1.298h.004c5.524 0 10.02-4.494 10.02-10.02C22.055 6.494 17.558 2 12.031 2zm5.839 14.234c-.246.693-1.44 1.326-1.99 1.41-.513.076-1.179.108-1.903-.12-.438-.139-1.001-.325-1.724-.637-3.035-1.31-5.016-4.364-5.168-4.566-.151-.202-1.233-1.64-1.233-3.129 0-1.488.78-2.219 1.057-2.521.277-.302.604-.378.806-.378.201 0 .403.002.579.01.186.009.435-.071.68.518.252.605.856 2.093.931 2.244.076.151.126.327.025.529-.101.202-.151.327-.302.504-.151.176-.318.393-.454.528-.151.151-.309.315-.133.617.176.302.784 1.294 1.684 2.096 1.158 1.033 2.134 1.353 2.436 1.504.302.151.479.126.655-.076.176-.202.756-.882.957-1.184.202-.302.403-.252.68-.151.277.101 1.763.832 2.065.983.302.151.504.227.579.353.076.126.076.731-.17 1.424z" />
        </svg>
      </a>

      {/* X / Twitter */}
      <a
        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Bagikan ke X"
        title="Bagikan ke X"
        className={iconBtnClass}
      >
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      </a>

      {/* Facebook */}
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Bagikan ke Facebook"
        title="Bagikan ke Facebook"
        className={iconBtnClass}
      >
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
          <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4z" />
        </svg>
      </a>

      {/* Copy Link */}
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? "Tautan disalin" : "Salin tautan"}
        title={copied ? "Tautan disalin" : "Salin tautan"}
        className={
          copied
            ? "inline-flex h-8 w-8 items-center justify-center rounded-full border border-emerald-600 bg-emerald-600 text-white transition-colors"
            : iconBtnClass
        }
      >
        {copied ? (
          <Check className="h-3.5 w-3.5" />
        ) : (
          <Link2 className="h-3.5 w-3.5" />
        )}
      </button>
    </div>
  );
}
