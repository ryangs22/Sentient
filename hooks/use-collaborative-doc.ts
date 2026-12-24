"use client";

import { useEffect, useState } from "react";
import * as Y from "yjs";
import { SupabaseYjsProvider } from "@/lib/supabase-yjs-provider";
import { fromBase64 } from "@/lib/base64";

// Cria o documento Yjs compartilhado para um workspace e o conecta ao Realtime. Retorna null até
// que o provider esteja pronto, para que o editor só seja montado com o estado salvo + o mais recente dos participantes.
export function useCollaborativeDoc(workspaceId: string, initialState: string | null) {
  const [collab, setCollab] = useState<{ doc: Y.Doc; provider: SupabaseYjsProvider } | null>(
    null
  );
  // Apenas o primeiro estado salvo importa — atualizações posteriores do servidor (ex.: após renomear)
  // não devem reconectar o editor.
  const [savedState] = useState(initialState);

  useEffect(() => {
    // Um documento Yjs: dados compartilhados que fazem merge das edições de todos sem conflitos.
    const doc = new Y.Doc();

    // Começa a partir do que estava salvo no Postgres (enviado pelo servidor em base64).
    if (savedState) Y.applyUpdate(doc, fromBase64(savedState));

    // Entra no canal do documento. O callback roda assim que sincronizamos e entrega o doc ao editor.
    const provider = new SupabaseYjsProvider(doc, workspaceId, () => setCollab({ doc, provider }));

    // Quando o editor fecha (ou o workspace muda): sai do canal e libera o documento.
    return () => {
      provider.destroy();
      doc.destroy();
    };
  }, [workspaceId, savedState]);

  return collab;
}