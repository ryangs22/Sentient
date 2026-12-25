import { WorkspaceEditorsProvider } from "@/components/WorkspaceEditorsContext";
import { workspaceOwnerSelect } from "@/lib/billing";
// TODO: reativar quando components/ShareDialog.tsx for criado:
// import { getEntitlements, workspaceOwnerId, workspaceOwnerSelect } from "@/lib/billing";
// import { ShareDialog } from "@/components/ShareDialog";
import { prisma } from "@/lib/prisma";
import { canAccessWorkspace } from "@/lib/workspace-access";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import React from "react";
import { EditableWorkspaceName } from "./_components/EditableWorkspaceName";
import { Button } from "@/components/ui/button";
import { PlanButton } from "@/components/PlanButton";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import CanvasEditor from "./_components/CanvasEditor";
import { TLEditorSnapshot } from "tldraw";
import { Block } from "@blocknote/core";
import { DocEditor } from "@/components/DocEditorLoader";
import { AgentToggleButton } from "./_components/AgentToggleButton";

type ViewMode = "doc" | "canvas" | "both";

function parseViewMode(value: string | string[] | undefined): ViewMode {
  return value === "doc" || value === "canvas" ? value : "both";
}

const WorkspacePage = async ({
  params,
  searchParams,
}: PageProps<"/workspace/[id]">) => {
  const { id } = await params;
  const { view: viewParam, prompt } = await searchParams;
  const view = parseViewMode(viewParam);

  // 404 em vez de 403 para que pessoas externas não consigam saber se um ID de workspace existe.
  if (!(await canAccessWorkspace(id))) notFound();

  const workspace = await prisma.workspace.findUnique({
    where: { id },
    select: {
      name: true,
      shareToken: true,
      ...workspaceOwnerSelect,
      doc: { select: { content: true, yjsState: true } },
      canvas: { select: { content: true } },
    },
  });
  if (!workspace) notFound();

  // TODO: reativar junto com <ShareDialog />:
  // const entitlements = await getEntitlements(workspaceOwnerId(workspace));

  const showDoc = view === "doc" || view === "both";
  const showCanvas = view === "canvas" || view === "both";

  return (
    // Permite que a UI do cabeçalho (painel do agente, modal de Compartilhar) acesse os editores ativos de doc e canvas.
    <WorkspaceEditorsProvider>
      <div className="flex h-dvh flex-col overflow-hidden">
        {/* Logo (voltar para o dashboard) e nome à esquerda, seletor de visualização centralizado, ações à direita. */}
        <header className="flex h-14 shrink-0 items-center border-b border-white/6 bg-background px-4">
          <div className="flex flex-1 items-center gap-3">
            <Link
              href="/dashboard"
              className="flex size-8 items-center justify-center rounded-md transition-opacity hover:opacity-80"
            >
              <Image
                src="/logos/cerebro.png"
                alt="Voltar para o dashboard"
                width={80}
                height={80}
                priority
                className="size-8.5 rounded-md object-contain scale-125"
              />
            </Link>
            <EditableWorkspaceName workspaceId={id} initialName={workspace.name} />
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/3 p-1">
            {(["doc", "both", "canvas"] as const).map((mode) => (
              <Button
                key={mode}
                asChild
                variant={view === mode ? "secondary" : "ghost"}
                size="sm"
                className="capitalize"
              >
                <Link href={mode === "both" ? `/workspace/${id}` : `/workspace/${id}?view=${mode}`}>
                  {mode === "doc" ? "Documento" : mode === "both" ? "Ambos" : "Canvas"}
                </Link>
              </Button>
            ))}
          </div>

          <div className="flex flex-1 items-center justify-end gap-2">
            <PlanButton upgradeOnlyWhenOut />
            {/* <ShareDialog
              workspaceId={id}
              workspaceName={workspace.name}
              initialShareToken={workspace.shareToken}
              canShare={entitlements.publicSharing}
              canExportPdf={entitlements.pdfExport}
            /> */}
            <AgentToggleButton
              workspaceId={id}
              initialPrompt={typeof prompt === "string" ? prompt : undefined}
            />
          </div>
        </header>

        {/* A key cria um novo grupo de painéis para cada visualização, evitando que um layout antigo seja aplicado aos novos painéis. */}
        <ResizablePanelGroup key={view} orientation="horizontal" className="flex-1">
          {showDoc && (
            <ResizablePanel defaultSize={35} minSize={20}>
              <DocEditor
                key={id}
                workspaceId={id}
                initialContent={workspace.doc?.content as Block[] | null}
                initialState={
                  workspace.doc?.yjsState ? Buffer.from(workspace.doc.yjsState).toString("base64") : null
                }
              />
            </ResizablePanel>
          )}
          {showDoc && showCanvas && <ResizableHandle withHandle />}

          {showCanvas && (
            <ResizablePanel defaultSize={75} minSize={20}>
              <CanvasEditor
                workspaceId={id}
                initialSnapshot={workspace.canvas?.content as TLEditorSnapshot | null}
              />
            </ResizablePanel>
          )}
        </ResizablePanelGroup>
      </div>
    </WorkspaceEditorsProvider>
  );
};

export default WorkspacePage;