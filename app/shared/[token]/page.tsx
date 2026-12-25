import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Block } from "@blocknote/core";
import type { TLEditorSnapshot } from "tldraw";
import { prisma } from "@/lib/prisma";
import { getEntitlements, workspaceOwnerId, workspaceOwnerSelect } from "@/lib/billing";
import { Badge } from "@/components/ui/badge";
import { DocViewer } from "@/components/DocEditorLoader";
import { CanvasViewer } from "./_components/CanvasViewer";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";

// Links compartilhados dependem do token para privacidade, então os mantemos fora dos mecanismos de busca.
export const metadata: Metadata = { robots: { index: false, follow: false } };

// Público, sem login: qualquer pessoa com o token vê uma cópia somente leitura do documento e do canvas.
export default async function SharedPage({ params }: PageProps<"/shared/[token]">) {
  const { token } = await params;

  const workspace = await prisma.workspace.findUnique({
    where: { shareToken: token },
    select: {
      name: true,
      ...workspaceOwnerSelect,
      doc: { select: { content: true } },
      canvas: { select: { content: true } },
    },
  });
  if (!workspace) notFound();
  // Os links param de funcionar se o plano do proprietário deixar de incluir compartilhamento (ex.: após cancelar).
  if (!(await getEntitlements(workspaceOwnerId(workspace))).publicSharing) notFound();

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-white/6 bg-background px-4">
        <Link href="/" className="flex size-8 items-center justify-center rounded-md transition-opacity hover:opacity-80">
          <Image src="/logos/cerebro.png" alt="Sentient" width={64} height={64} className="size-6 shrink-0 object-contain" />
        </Link>
        <span className="text-sm font-medium">{workspace.name}</span>
        <Badge variant="outline" className="border-white/15 text-xs font-normal text-muted-foreground">
          Somente leitura
        </Badge>
      </header>

      <ResizablePanelGroup orientation="horizontal" className="flex-1">
        <ResizablePanel defaultSize={40} minSize={20}>
          <div className="h-full overflow-y-auto pt-6">
            <DocViewer content={workspace.doc?.content as Block[] | null} />
          </div>
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={60} minSize={20}>
          <CanvasViewer snapshot={workspace.canvas?.content as TLEditorSnapshot | null} />
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}