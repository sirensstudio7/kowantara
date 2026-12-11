"use client";

import React, { useState, useCallback } from "react";
import { useEditor, EditorContent, BubbleMenu, FloatingMenu } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import LinkExtension from "@tiptap/extension-link";
import Underline from "@tiptap/extension-underline";
import Highlight from "@tiptap/extension-highlight";
import ImageExtension from "@tiptap/extension-image";
import Youtube from "@tiptap/extension-youtube";
import Table from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import CharacterCount from "@tiptap/extension-character-count";
import Typography from "@tiptap/extension-typography";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Highlighter,
  Link as LinkIcon,
  Heading2,
  Heading3,
  Quote,
  List,
  ListOrdered,
  Minus,
  Image as ImageIcon,
  Youtube as YoutubeIcon,
  Table as TableIcon,
  Plus,
  X,
} from "lucide-react";
import { MediaPickerModal, MediaItem } from "@/components/admin/MediaPickerModal";
import { EditorialFigure } from "./EditorialFigureExtension";

interface MediumEditorProps {
  initialContent?: unknown;
  initialHtml?: string;
  onChange: (payload: {
    json: unknown;
    html: string;
    wordCount: number;
  }) => void;
  placeholder?: string;
}

export function MediumEditor({
  initialContent,
  initialHtml,
  onChange,
  placeholder = "Tulis cerita Anda di sini... Sorot teks untuk memformat, atau klik tombol (+) pada baris baru untuk menyisipkan gambar, kutipan, atau video.",
}: MediumEditorProps) {
  const [plusExpanded, setPlusExpanded] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [linkPromptOpen, setLinkPromptOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [youtubePromptOpen, setYoutubePromptOpen] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState("");

  const hasValidDoc =
    initialContent &&
    typeof initialContent === "object" &&
    "type" in (initialContent as Record<string, unknown>);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      Placeholder.configure({
        placeholder,
      }),
      Underline,
      Highlight.configure({ multicolor: false }),
      Typography,
      CharacterCount,
      LinkExtension.configure({
        openOnClick: false,
        HTMLAttributes: {
          rel: "noopener noreferrer",
          target: "_blank",
        },
      }),
      ImageExtension.configure({
        allowBase64: false,
        HTMLAttributes: {
          class: "editorial-inline-image",
        },
      }),
      EditorialFigure,
      Youtube.configure({
        controls: true,
        nocookie: true,
      }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: hasValidDoc
      ? (initialContent as Record<string, unknown>)
      : initialHtml || "",
    editorProps: {
      attributes: {
        class: "editorial-prose focus:outline-none",
      },
    },
    onUpdate: ({ editor: ed }) => {
      const words = ed.storage.characterCount?.words?.() ?? 0;
      onChange({
        json: ed.getJSON(),
        html: ed.getHTML(),
        wordCount: words,
      });
    },
  });

  const handleInsertMedia = useCallback(
    (media: MediaItem) => {
      if (!editor) return;
      editor
        .chain()
        .focus()
        .insertContent({
          type: "editorialFigure",
          attrs: {
            src: media.url,
            alt: media.alt || media.originalName,
            caption: media.caption || "",
            width: "normal",
          },
        })
        .run();
      setPlusExpanded(false);
    },
    [editor]
  );

  const applyLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor) return;
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      const normalized =
        trimmed.startsWith("http://") ||
        trimmed.startsWith("https://") ||
        trimmed.startsWith("/")
          ? trimmed
          : `https://${trimmed}`;
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: normalized })
        .run();
    }
    setLinkUrl("");
    setLinkPromptOpen(false);
  };

  const applyYoutube = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor || !youtubeUrl.trim()) return;
    editor.commands.setYoutubeVideo({
      src: youtubeUrl.trim(),
      width: 640,
      height: 360,
    });
    setYoutubeUrl("");
    setYoutubePromptOpen(false);
    setPlusExpanded(false);
  };

  if (!editor) {
    return (
      <div className="min-h-[420px] animate-pulse bg-[#fafafa] p-6 text-sm text-[#a3a3a3]">
        Menyiapkan editor Medium...
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Medium-Style Selection Bubble Toolbar */}
      <BubbleMenu
        editor={editor}
        tippyOptions={{ duration: 120, placement: "top" }}
        className="flex items-center gap-0.5 rounded-md bg-[#1a1a1a] px-1.5 py-1 text-white shadow-xl"
      >
        {linkPromptOpen ? (
          <form onSubmit={applyLink} className="flex items-center gap-1 px-1">
            <input
              type="text"
              autoFocus
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://..."
              className="w-48 bg-transparent text-xs text-white placeholder-neutral-400 outline-none"
            />
            <button
              type="submit"
              className="rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-[#111111]"
            >
              OK
            </button>
            <button
              type="button"
              onClick={() => setLinkPromptOpen(false)}
              className="p-1 text-neutral-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </form>
        ) : (
          <>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleBold().run()}
              className={`rounded p-1.5 hover:bg-white/15 ${
                editor.isActive("bold") ? "text-emerald-400" : "text-white"
              }`}
              title="Tebal (Ctrl+B)"
            >
              <Bold className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleItalic().run()}
              className={`rounded p-1.5 hover:bg-white/15 ${
                editor.isActive("italic") ? "text-emerald-400" : "text-white"
              }`}
              title="Miring (Ctrl+I)"
            >
              <Italic className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleUnderline().run()}
              className={`rounded p-1.5 hover:bg-white/15 ${
                editor.isActive("underline") ? "text-emerald-400" : "text-white"
              }`}
              title="Garis Bawah"
            >
              <UnderlineIcon className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleHighlight().run()}
              className={`rounded p-1.5 hover:bg-white/15 ${
                editor.isActive("highlight") ? "text-amber-300" : "text-white"
              }`}
              title="Sorot"
            >
              <Highlighter className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setLinkUrl(editor.getAttributes("link").href || "");
                setLinkPromptOpen(true);
              }}
              className={`rounded p-1.5 hover:bg-white/15 ${
                editor.isActive("link") ? "text-emerald-400" : "text-white"
              }`}
              title="Sisipkan Tautan"
            >
              <LinkIcon className="h-3.5 w-3.5" />
            </button>

            <span className="mx-1 h-4 w-px bg-white/20" />

            <button
              type="button"
              onClick={() =>
                editor.chain().focus().toggleHeading({ level: 2 }).run()
              }
              className={`rounded p-1.5 hover:bg-white/15 ${
                editor.isActive("heading", { level: 2 })
                  ? "text-emerald-400"
                  : "text-white"
              }`}
              title="Subjudul H2"
            >
              <Heading2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                editor.chain().focus().toggleHeading({ level: 3 }).run()
              }
              className={`rounded p-1.5 hover:bg-white/15 ${
                editor.isActive("heading", { level: 3 })
                  ? "text-emerald-400"
                  : "text-white"
              }`}
              title="Subjudul H3"
            >
              <Heading3 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
              className={`rounded p-1.5 hover:bg-white/15 ${
                editor.isActive("blockquote") ? "text-emerald-400" : "text-white"
              }`}
              title="Kutipan Editorial"
            >
              <Quote className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </BubbleMenu>

      {/* Medium-Style Floating (+) Block Inserter on Empty Line */}
      <FloatingMenu
        editor={editor}
        tippyOptions={{ duration: 100, placement: "left" }}
        className="flex items-center gap-1.5 -ml-2"
      >
        <button
          type="button"
          onClick={() => setPlusExpanded((v) => !v)}
          className={`flex h-8 w-8 items-center justify-center rounded-full border border-[#111111]/30 bg-white text-[#111111] shadow-sm transition-transform hover:border-[#111111] ${
            plusExpanded ? "rotate-45" : ""
          }`}
          title="Sisipkan blok konten"
        >
          <Plus className="h-4 w-4" />
        </button>

        {plusExpanded && (
          <div className="flex items-center gap-1 rounded-full border border-[#e5e5e5] bg-white px-2 py-1 shadow-md">
            <button
              type="button"
              onClick={() => setMediaOpen(true)}
              className="rounded-full p-1.5 text-[#111111] hover:bg-[#f4f4f4]"
              title="Sisipkan Gambar"
            >
              <ImageIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setYoutubePromptOpen(true)}
              className="rounded-full p-1.5 text-[#111111] hover:bg-[#f4f4f4]"
              title="Sematkan Video YouTube"
            >
              <YoutubeIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                editor.chain().focus().toggleHeading({ level: 2 }).run();
                setPlusExpanded(false);
              }}
              className="rounded-full p-1.5 text-[#111111] hover:bg-[#f4f4f4]"
              title="Subjudul H2"
            >
              <Heading2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                editor.chain().focus().toggleBlockquote().run();
                setPlusExpanded(false);
              }}
              className="rounded-full p-1.5 text-[#111111] hover:bg-[#f4f4f4]"
              title="Kutipan (Pull Quote)"
            >
              <Quote className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                editor.chain().focus().toggleBulletList().run();
                setPlusExpanded(false);
              }}
              className="rounded-full p-1.5 text-[#111111] hover:bg-[#f4f4f4]"
              title="Daftar Poin"
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                editor.chain().focus().toggleOrderedList().run();
                setPlusExpanded(false);
              }}
              className="rounded-full p-1.5 text-[#111111] hover:bg-[#f4f4f4]"
              title="Daftar Bernomor"
            >
              <ListOrdered className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                editor.chain().focus().setHorizontalRule().run();
                setPlusExpanded(false);
              }}
              className="rounded-full p-1.5 text-[#111111] hover:bg-[#f4f4f4]"
              title="Garis Pemisah"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                editor
                  .chain()
                  .focus()
                  .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                  .run();
                setPlusExpanded(false);
              }}
              className="rounded-full p-1.5 text-[#111111] hover:bg-[#f4f4f4]"
              title="Sisipkan Tabel 3×3"
            >
              <TableIcon className="h-4 w-4" />
            </button>
          </div>
        )}
      </FloatingMenu>

      {/* Subtle Quick-Insert Strip for Desktop/Touch Convenience */}
      <div className="mb-5 flex flex-wrap items-center gap-1 border-y border-[#efefef] py-2 text-[#525252]">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={`px-2 py-1 text-xs font-medium hover:bg-[#f4f4f4] ${
            editor.isActive("heading", { level: 2 }) ? "bg-[#111111] text-white" : ""
          }`}
        >
          H2
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={`px-2 py-1 text-xs font-medium hover:bg-[#f4f4f4] ${
            editor.isActive("heading", { level: 3 }) ? "bg-[#111111] text-white" : ""
          }`}
        >
          H3
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`p-1.5 hover:bg-[#f4f4f4] ${
            editor.isActive("bold") ? "bg-[#111111] text-white" : ""
          }`}
          title="Tebal"
        >
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`p-1.5 hover:bg-[#f4f4f4] ${
            editor.isActive("italic") ? "bg-[#111111] text-white" : ""
          }`}
          title="Miring"
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`p-1.5 hover:bg-[#f4f4f4] ${
            editor.isActive("blockquote") ? "bg-[#111111] text-white" : ""
          }`}
          title="Kutipan"
        >
          <Quote className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`p-1.5 hover:bg-[#f4f4f4] ${
            editor.isActive("bulletList") ? "bg-[#111111] text-white" : ""
          }`}
          title="Poin"
        >
          <List className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`p-1.5 hover:bg-[#f4f4f4] ${
            editor.isActive("orderedList") ? "bg-[#111111] text-white" : ""
          }`}
          title="Nomor"
        >
          <ListOrdered className="h-3.5 w-3.5" />
        </button>
        <span className="mx-1 h-4 w-px bg-[#e5e5e5]" />
        <button
          type="button"
          onClick={() => setMediaOpen(true)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium hover:bg-[#f4f4f4]"
        >
          <ImageIcon className="h-3.5 w-3.5" /> Gambar
        </button>
        <button
          type="button"
          onClick={() => setYoutubePromptOpen(true)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium hover:bg-[#f4f4f4]"
        >
          <YoutubeIcon className="h-3.5 w-3.5" /> YouTube
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium hover:bg-[#f4f4f4]"
        >
          <Minus className="h-3.5 w-3.5" /> Pemisah
        </button>
      </div>

      {/* Main Medium Writing Canvas */}
      <EditorContent editor={editor} />

      {/* YouTube URL Modal */}
      {youtubePromptOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={applyYoutube}
            className="w-full max-w-md border border-[#e5e5e5] bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold">
                Sematkan Video YouTube
              </h3>
              <button
                type="button"
                onClick={() => setYoutubePromptOpen(false)}
              >
                <X className="h-4 w-4 text-[#737373]" />
              </button>
            </div>
            <p className="mt-1 text-xs text-[#737373]">
              Tempel tautan video YouTube (mis. https://www.youtube.com/watch?v=...)
            </p>
            <input
              type="url"
              required
              autoFocus
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="mt-4 w-full border border-[#e5e5e5] px-3 py-2 text-sm outline-none focus:border-[#111111]"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setYoutubePromptOpen(false)}
                className="border border-[#e5e5e5] px-4 py-2 text-xs font-medium"
              >
                Batal
              </button>
              <button
                type="submit"
                className="bg-[#111111] px-4 py-2 text-xs font-semibold text-white"
              >
                Sematkan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Media Library Picker */}
      <MediaPickerModal
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onSelect={handleInsertMedia}
      />
    </div>
  );
}
