"use server";

import * as Y from "yjs";
import { canAccessWorkspace } from "@/lib/workspace-access";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/lib/generated/prisma/client";

export async function saveDocContent(
  workspaceId: string,
  yjsState: string,
  content: Prisma.InputJsonValue
) {
  if (!(await canAccessWorkspace(workspaceId))) throw new Error("Workspace não encontrado");

  const incoming = Buffer.from(yjsState, "base64");

  // Faz merge com o estado armazenado em vez de sobrescrevê-lo, com a linha bloqueada,
  // para que dois colaboradores salvando ao mesmo tempo não percam as edições um do outro.
  await prisma.$transaction(async (tx) => {
    // Lê o estado salvo. FOR UPDATE bloqueia a linha, fazendo um segundo salvamento aguardar este terminar.
    const [row] = await tx.$queryRaw<{ yjsState: Uint8Array | null }[]>`
      SELECT "yjsState" FROM "Doc" WHERE "workspaceId" = ${workspaceId} FOR UPDATE`;

    // Faz o merge dos dois estados. O Yjs mantém todas as edições de ambos; nada é perdido.
    const merged = row?.yjsState ? Y.mergeUpdates([row.yjsState, incoming]) : incoming;

    await tx.doc.update({
      where: { workspaceId },
      data: { yjsState: Uint8Array.from(merged), content },
    });
  });
}