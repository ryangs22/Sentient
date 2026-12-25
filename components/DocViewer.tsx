"use client";

import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/mantine";
import "@blocknote/mantine/style.css";
import type { Block } from "@blocknote/core";
import { sentientDarkTheme } from "@/lib/blocknote-theme";

// Documento somente leitura a partir da cópia JSON salva — usado pelo link público compartilhado.
export function DocViewer({ content }: { content: Block[] | null }) {
  const editor = useCreateBlockNote({ initialContent: content?.length ? content : undefined });
  return <BlockNoteView editor={editor} editable={false} theme={sentientDarkTheme} />;
}