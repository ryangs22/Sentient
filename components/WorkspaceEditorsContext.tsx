"use client";

import { createContext, ReactNode, useContext, useState } from "react";
import type { Editor } from "tldraw";
import type { BlockNoteEditor } from "@blocknote/core";

// Compartilha os editores ativos de canvas (tldraw) e doc (BlockNote) com a UI do cabeçalho que fica fora
// dos seus painéis — o painel de chat do agente controla o canvas, e o modal de Compartilhar exporta ambos.
// Cada editor fica como null enquanto seu painel não estiver montado (ex.: a visualização apenas Documento não tem canvas).
const WorkspaceEditorsContext = createContext<{
  canvasEditor: Editor | null;
  setCanvasEditor: (editor: Editor | null) => void;
  docEditor: BlockNoteEditor | null;
  setDocEditor: (editor: BlockNoteEditor | null) => void;
} | null>(null);

export function WorkspaceEditorsProvider({ children }: { children: ReactNode }) {
  const [canvasEditor, setCanvasEditor] = useState<Editor | null>(null);
  const [docEditor, setDocEditor] = useState<BlockNoteEditor | null>(null);

  return (
    <WorkspaceEditorsContext.Provider value={{ canvasEditor, setCanvasEditor, docEditor, setDocEditor }}>
      {children}
    </WorkspaceEditorsContext.Provider>
  );
}

export function useWorkspaceEditors() {
  const ctx = useContext(WorkspaceEditorsContext);
  if (!ctx) throw new Error("useWorkspaceEditors deve ser usado dentro de um WorkspaceEditorsProvider");
  return ctx;
}