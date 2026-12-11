"use client";

import React, { useState } from "react";
import { Node, mergeAttributes } from "@tiptap/core";
import {
  ReactNodeViewRenderer,
  NodeViewWrapper,
  type NodeViewProps,
} from "@tiptap/react";
import { Trash2, Tag } from "lucide-react";

function EditorialFigureView({
  node,
  updateAttributes,
  deleteNode,
  selected,
}: NodeViewProps) {
  const { src, alt, caption, width = "normal" } = node.attrs as {
    src: string;
    alt?: string;
    caption?: string;
    width?: "normal" | "wide" | "full";
  };
  const [editingAlt, setEditingAlt] = useState(false);

  const widthClass =
    width === "full"
      ? "sm:-mx-20"
      : width === "wide"
        ? "sm:-mx-10"
        : "";

  return (
    <NodeViewWrapper
      as="figure"
      data-type="editorial-figure"
      data-width={width}
      className={`group relative my-7 transition-all ${widthClass} ${
        selected ? "ring-2 ring-[#111111] ring-offset-4" : ""
      }`}
    >
      {/* Floating Medium-style Width & SEO Alt Controls */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        <div className="inline-flex border border-[#e5e5e5] bg-white text-[11px] font-semibold shadow-sm">
          {(
            [
              { id: "normal", label: "Normal" },
              { id: "wide", label: "Lebar" },
              { id: "full", label: "Penuh" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => updateAttributes({ width: opt.id })}
              className={`px-2.5 py-1 transition-colors ${
                width === opt.id
                  ? "bg-[#111111] text-white"
                  : "text-[#525252] hover:bg-[#f4f4f4]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setEditingAlt((v) => !v)}
            className={`inline-flex items-center gap-1 border px-2 py-1 text-[11px] font-medium shadow-sm ${
              editingAlt
                ? "border-[#111111] bg-[#111111] text-white"
                : "border-[#e5e5e5] bg-white text-[#525252] hover:border-[#111111]"
            }`}
            title="Edit Alt Text SEO"
          >
            <Tag className="h-3 w-3" /> Alt SEO
          </button>
          <button
            type="button"
            onClick={deleteNode}
            className="border border-[#e5e5e5] bg-white p-1 text-red-600 shadow-sm hover:border-red-600 hover:bg-red-50"
            title="Hapus gambar"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {editingAlt && (
        <div className="mb-2 flex items-center gap-2 border border-[#e5e5e5] bg-[#fafafa] px-3 py-2">
          <span className="text-[11px] font-semibold text-[#525252]">
            Alt Text:
          </span>
          <input
            type="text"
            value={alt || ""}
            onChange={(e) => updateAttributes({ alt: e.target.value })}
            placeholder="Deskripsi gambar untuk Google Images & aksesibilitas..."
            className="flex-1 bg-transparent text-xs text-[#111111] outline-none"
          />
        </div>
      )}

      <img
        src={src}
        alt={alt || ""}
        className="w-full object-cover"
        draggable={false}
      />

      <figcaption className="mt-2">
        <input
          type="text"
          value={caption || ""}
          onChange={(e) => updateAttributes({ caption: e.target.value })}
          placeholder="Tulis keterangan foto / sumber (opsional)..."
          className="w-full bg-transparent text-center font-sans text-xs text-[#737373] outline-none placeholder:text-[#b5b5b5]"
        />
      </figcaption>
    </NodeViewWrapper>
  );
}

export const EditorialFigure = Node.create({
  name: "editorialFigure",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: { default: null },
      alt: { default: "" },
      caption: { default: "" },
      width: { default: "normal" },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'figure[data-type="editorial-figure"]',
        getAttrs: (el) => {
          const dom = el as HTMLElement;
          const img = dom.querySelector("img");
          const cap = dom.querySelector("figcaption");
          return {
            src: img?.getAttribute("src") || null,
            alt: img?.getAttribute("alt") || "",
            caption: cap?.textContent || "",
            width: dom.getAttribute("data-width") || "normal",
          };
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    const { src, alt, caption, width = "normal" } = HTMLAttributes;
    const children: unknown[] = [
      ["img", { src, alt: alt || "", loading: "lazy" }],
    ];
    if (caption) {
      children.push(["figcaption", {}, caption]);
    }
    return [
      "figure",
      mergeAttributes({
        "data-type": "editorial-figure",
        "data-width": width,
      }),
      ...children,
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(EditorialFigureView);
  },
});
