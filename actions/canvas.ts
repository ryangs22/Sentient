"use server";

import { canAccessWorkspace } from "@/lib/workspace-access";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/lib/generated/prisma/client";

// Chamada pelo cliente com debounce — mesmo raciocínio do saveDocContent: sem revalidatePath,
// pois a store do tldraw já é a fonte da verdade no cliente durante a sessão ativa.
export async function saveCanvasContent(workspaceId: string, content: Prisma.InputJsonValue) {
  if (!(await canAccessWorkspace(workspaceId))) throw new Error("Workspace não encontrado");

  await prisma.canvas.update({
    where: { workspaceId },
    data: { content },
  });
}