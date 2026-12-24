"use client";

import type { Block } from "@blocknote/core";
import { useCreateBlockNote } from "@blocknote/react";
import React, { useEffect } from "react";
import { useWorkspaceEditors } from "./WorkspaceEditorsContext";
import { sentientDarkTheme } from "@/lib/blacknote-theme";
import { BlockNoteView } from "@blocknote/mantine";
import "@blocknote/mantine/style.css";
import type { Prisma } from "@/lib/generated/prisma/client";
import { saveDocContent } from "@/actions/doc";

const SAVE_DEBOUNCE_MS = 1000;

type DocEditorProps = {
  workspaceId: string;
  initialContent: Block[] | null;
};

export const DocEditor = ({ workspaceId, initialContent }: DocEditorProps) => {
  // O BlockNote rejeita um array vazio como conteúdo inicial, então passamos undefined como valor padrão.
  const editor = useCreateBlockNote({
    initialContent: initialContent?.length ? initialContent : undefined,
  });

  // Disponibiliza o editor ativo no contexto para que o modal de Compartilhar possa exportá-lo.
  const { setDocEditor } = useWorkspaceEditors();
  useEffect(() => {
    setDocEditor(editor);
    return () => setDocEditor(null);
  }, [editor, setDocEditor]);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout> | undefined;

    const save = () => {
      timeout = undefined;
      const content = JSON.parse(JSON.stringify(editor.document)) as Prisma.InputJsonValue;
      saveDocContent(workspaceId, content);
    };

    const unsubscribe = editor.onChange(() => {
      clearTimeout(timeout);
      timeout = setTimeout(save, SAVE_DEBOUNCE_MS);
    });

    return () => {
      unsubscribe();
      if (timeout) {
        clearTimeout(timeout);
        save();
      }
    };
  }, [editor, workspaceId]);

  return (
    <div className="h-full overflow-y-auto pt-6">
      <BlockNoteView editor={editor} theme={sentientDarkTheme} />
    </div>
  );
};