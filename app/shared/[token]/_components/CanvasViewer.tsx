"use client";

import { Tldraw, type Editor, type TLEditorSnapshot } from "tldraw";
import "tldraw/tldraw.css";
import { EntityTableShapeUtil } from "@/components/EntityTable/EntityTableShapeUtil";

const shapeUtils = [EntityTableShapeUtil];

// Canvas somente leitura a partir do último snapshot salvo no Postgres — usado pelo link público
// compartilhado, para nunca entrar na sala de sincronização em tempo real.
export function CanvasViewer({ snapshot }: { snapshot: TLEditorSnapshot | null }) {
  const handleMount = (editor: Editor) => {
    editor.updateInstanceState({ isReadonly: true });
    editor.zoomToFit();
  };

  // `isolate` mantém as camadas de z-index alto do tldraw dentro do canvas (veja CanvasEditor).
  return (
    <div className="isolate h-full">
      <Tldraw
        snapshot={snapshot ?? undefined}
        shapeUtils={shapeUtils}
        onMount={handleMount}
        colorScheme="dark"
        licenseKey={process.env.NEXT_PUBLIC_TLDRAW_LICENSE_KEY}
      />
    </div>
  );
}