"use client";

import { useMemo, useRef } from "react";
import { useUser } from "@clerk/nextjs";
import {
  Tldraw,
  atom,
  computed,
  createTLCurrentUser,
  createUserId,
  getUserPreferences,
  UserRecordType,
  DefaultToolbar,
  DefaultToolbarContent,
  DefaultHelperButtons,
  inlineBase64AssetStore,
  defaultShapeUtils,
  defaultBindingUtils,
  type Editor,
  type TLEditorSnapshot,
  type TLComponents,
} from "tldraw";
import { useSync, useSyncDemo } from "@tldraw/sync";
import "tldraw/tldraw.css";
import { saveCanvasContent } from "@/actions/canvas";
import type { Prisma } from "@/lib/generated/prisma/client";
import { EntityTableShapeUtil } from "@/components/EntityTable/EntityTableShapeUtil";
import { AddEntityTableButton } from "@/components/EntityTable/AddEntityTableButton";
import { snapArrowBindingToRow } from "@/components/EntityTable/snapArrowToRow";
import { useWorkspaceEditors } from "@/components/WorkspaceEditorsContext";
import { colorForUser } from "@/lib/utils";

const SAVE_DEBOUNCE_MS = 1000;

const shapeUtils = [EntityTableShapeUtil];

// Nosso próprio servidor de sync (o Cloudflare Worker em tldraw-sync/). Sem ele, usa o servidor
// público de demonstração do tldraw: bom para testes, mas as salas são públicas e são apagadas.
const SYNC_URL = process.env.NEXT_PUBLIC_TLDRAW_SYNC_URL;

// Diferente do useSyncDemo, o useSync não adiciona as shapes nativas do tldraw sozinho.
// Criado uma única vez aqui: um novo array a cada render faria o useSync recriar a store em loop.
const syncShapeUtils = [...defaultShapeUtils, ...shapeUtils];

type SyncOptions = { roomId: string; users?: Parameters<typeof useSyncDemo>[0]["users"] };

// Escolhido uma vez no carregamento, para ser sempre o mesmo hook. Imagens ficam salvas na sala.
const useCanvasSync = SYNC_URL
  ? ({ roomId, users }: SyncOptions) =>
      useSync({
        uri: `${SYNC_URL}/connect/${roomId}`,
        assets: inlineBase64AssetStore,
        shapeUtils: syncShapeUtils,
        bindingUtils: defaultBindingUtils,
        users,
      })
  : ({ roomId, users }: SyncOptions) => useSyncDemo({ roomId, shapeUtils, users });

// Um canvas mais limpo de página única: sem painel de estilo, menu de páginas ou menu principal,
// e uma barra de ferramentas vertical à esquerda com o botão de adicionar tabela.
const components: TLComponents = {
  StylePanel: null,
  PageMenu: null,
  MainMenu: null,
  Toolbar: () => (
    <DefaultToolbar orientation="vertical">
      <AddEntityTableButton />
      <DefaultToolbarContent />
    </DefaultToolbar>
  ),
  // Afasta o botão "Voltar ao conteúdo" da barra horizontal superior e da barra vertical à esquerda.
  HelperButtons: (props) => (
    <div className="mt-2 ml-16 w-fit">
      <DefaultHelperButtons {...props} />
    </div>
  ),
};

export function CanvasEditor({
  workspaceId,
  initialSnapshot,
}: {
  workspaceId: string;
  initialSnapshot: TLEditorSnapshot | null;
}) {
  const saveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { setCanvasEditor } = useWorkspaceEditors();
  const { user } = useUser();

  // Exibe o nome e o avatar reais deste usuário no cursor para os outros colaboradores, em vez de "New User".
  // Memoizado em valores primitivos porque o useSync reconecta sempre que o objeto users muda.
  const userId = user?.id;
  const userName = user?.fullName ?? user?.username ?? "Anônimo";
  const userImageUrl = user?.imageUrl ?? "";
  const users = useMemo(() => {
    if (!userId) return undefined;
    return {
      currentUser: atom(
        "currentUser",
        UserRecordType.create({
          id: createUserId(userId),
          name: userName,
          color: colorForUser(userId),
          imageUrl: userImageUrl,
        })
      ),
    };
  }, [userId, userName, userImageUrl]);

  // A identidade do próprio editor (menu de pessoas, seu próprio cursor) é separada do que é sincronizado —
  // fixa o nome e a cor com os dados do Clerk também, mantendo as outras preferências do localStorage do tldraw.
  const currentUser = useMemo(() => {
    if (!userId) return undefined;
    return createTLCurrentUser({
      userPreferences: computed("clerkUserPreferences", () => ({
        ...getUserPreferences(),
        id: userId,
        name: userName,
        color: colorForUser(userId),
      })),
    });
  }, [userId, userName]);

  // O salvamento automático no Postgres abaixo também repopula uma sala que começa vazia.
  const store = useCanvasSync({ roomId: `sentient-${workspaceId}`, users });

  const handleMount = (editor: Editor) => {
    setCanvasEditor(editor);
    // Carrega o snapshot do Postgres apenas quando a sala está vazia, para que quem entra não sobrescreva
    // o que os outros colaboradores já desenharam.
    if (initialSnapshot && editor.getCurrentPageShapeIds().size === 0) {
      editor.loadSnapshot(initialSnapshot);
    }

    editor.store.listen(
      () => {
        if (saveTimeout.current) clearTimeout(saveTimeout.current);
        saveTimeout.current = setTimeout(() => {
          // getSnapshot() carrega estruturas internas não-planas (o schema é uma instância de classe, não JSON) que
          // ocasionalmente falham ao cruzar a fronteira de Server Action com erros de "opaque temporary reference" —
          // converter ida e volta via JSON remove essas instâncias e mantém apenas dados realmente planos.
          const plainSnapshot = JSON.parse(
            JSON.stringify(editor.getSnapshot())
          ) as Prisma.InputJsonValue;
          saveCanvasContent(workspaceId, plainSnapshot);
        }, SAVE_DEBOUNCE_MS);
      },
      { source: "user", scope: "document" }
    );

    // Setas desenhadas em uma tabela ERD encaixam na linha mais próxima (veja snapArrowToRow.ts).
    editor.store.listen(
      (entry) => {
        for (const record of Object.values(entry.changes.added)) {
          if (record.typeName === "binding" && record.type === "arrow") {
            snapArrowBindingToRow(editor, record);
          }
        }
      },
      { source: "user", scope: "all" }
    );

    // Limpa ao desmontar (ex.: ao alternar para a visualização Documento) para que nada mantenha um editor descartado.
    return () => setCanvasEditor(null);
  };

  return (
    // isolate mantém as camadas de z-index alto do tldraw dentro do canvas, para que modais renderizem acima delas.
    // Desce a barra de ferramentas para não colar nas ações rápidas superiores (! sobrescreve o tldraw.css).
    <div className="isolate h-full [&_.tlui-main-toolbar--vertical]:top-16!">
      <Tldraw
        store={store}
        user={currentUser}
        onMount={handleMount}
        components={components}
        colorScheme="dark"
        shapeUtils={shapeUtils}
        licenseKey={process.env.NEXT_PUBLIC_TLDRAW_LICENSE_KEY}
      />
    </div>
  );
}

export default CanvasEditor;