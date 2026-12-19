"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { auth } from "@clerk/nextjs/server";
import { checkUser } from "@/actions/check-user";
import { canAccessWorkspace } from "@/lib/workspace-access";
import { scopeWhere } from "@/lib/workspace-scope";
import { prisma } from "@/lib/prisma";
import { WorkspaceStatus } from "@/lib/generated/prisma/enums";
import { getEntitlements, getWorkspaceOwnerId, workspaceOwnerSelect } from "@/lib/billing";
import { FREE_WORKSPACE_LIMIT, type LimitError } from "@/lib/plan-limits";

// Os workspaces são listados tanto no dashboard (recentes) quanto na página do quadro.
function revalidateWorkspaceLists() {
  revalidatePath("/dashboard");
  revalidatePath("/workspaces");
}

// Um workspace tem sempre exatamente um Doc + um Canvas, então ambos são criados na mesma
// transação do registro de Workspace — nunca ficando soltos sem o par. Limites de plano são
// retornados em vez de lançados como erro, já que o Next oculta mensagens de erro lançadas no cliente em produção.
export async function createWorkspace(
  name: string,
  description?: string
): Promise<{ workspace: { id: string } } | { limit: LimitError }> {
  const user = await checkUser();
  if (!user) throw new Error("Usuário não autenticado");

  const trimmedName = name.trim();
  if (!trimmedName) throw new Error("O nome do workspace é obrigatório");

  // Pertence à organização que estiver ativa; se não houver organização ativa, é um workspace pessoal.
  const { orgId } = await auth();
  const scope = scopeWhere(orgId, user.id);

  const { unlimitedWorkspaces } = await getEntitlements(orgId ?? user.clerkId);
  if (!unlimitedWorkspaces && (await prisma.workspace.count({ where: scope })) >= FREE_WORKSPACE_LIMIT) {
    return { limit: "workspaces" };
  }

  // Novos workspaces ficam no topo da coluna Planejamento (PLANNING).
  const top = await prisma.workspace.findFirst({
    where: { status: "PLANNING", ...scope },
    orderBy: { position: "asc" },
    select: { position: true },
  });

  const workspace = await prisma.workspace.create({
    data: {
      name: trimmedName,
      description: description?.trim() || null,
      creatorId: user.id,
      clerkOrgId: orgId ?? null,
      position: top ? top.position - 1 : 0,
      doc: { create: {} },
      canvas: { create: {} },
    },
  });

  revalidateWorkspaceLists();
  return { workspace: { id: workspace.id } };
}

// Deixar description como undefined mantém o valor atual (a edição rápida de nome no cabeçalho envia apenas o nome).
export async function updateWorkspace(workspaceId: string, name: string, description?: string) {
  if (!(await canAccessWorkspace(workspaceId))) throw new Error("Workspace não encontrado");

  const trimmedName = name.trim();
  if (!trimmedName) throw new Error("O nome do workspace é obrigatório");

  const workspace = await prisma.workspace.update({
    where: { id: workspaceId },
    data: {
      name: trimmedName,
      ...(description !== undefined && { description: description.trim() || null }),
    },
  });

  revalidateWorkspaceLists();
  revalidatePath(`/workspace/${workspaceId}`);
  return workspace;
}

// Qualquer membro da organização pode abrir e editar um workspace, mas apenas o criador ou um administrador da organização pode excluí-lo.
export async function deleteWorkspace(workspaceId: string) {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !(await canAccessWorkspace(workspaceId))) throw new Error("Workspace não encontrado");

  const workspace = await prisma.workspace.findUniqueOrThrow({
    where: { id: workspaceId },
    select: workspaceOwnerSelect,
  });
  const isCreator = workspace.creator.clerkId === userId;
  // orgRole descreve apenas a organização ativa, então só vale para um workspace dessa organização.
  const isOrgAdmin = orgRole === "org:admin" && workspace.clerkOrgId === orgId;
  if (!isCreator && !isOrgAdmin) {
    throw new Error("Apenas o criador ou um administrador da organização pode excluir este workspace");
  }

  // O doc e o canvas são excluídos em cascata junto com o workspace; os prompts do agente permanecem salvos para que o uso não seja zerado.
  await prisma.workspace.delete({ where: { id: workspaceId } });
  revalidateWorkspaceLists();
}

// Chamada após arrastar um card no quadro — o cliente já moveu o card visualmente, então não usa revalidatePath.
export async function moveWorkspace(workspaceId: string, status: WorkspaceStatus, position: number) {
  if (!Object.values(WorkspaceStatus).includes(status) || !Number.isFinite(position)) {
    throw new Error("Movimentação inválida");
  }
  if (!(await canAccessWorkspace(workspaceId))) throw new Error("Workspace não encontrado");

  await prisma.workspace.update({
    where: { id: workspaceId },
    data: { status, position },
  });
}

// Ativar o compartilhamento gera um novo token, então reativar nunca ressuscita um link antigo.
// Redefinir o link funciona da mesma forma: o link anterior deixa de funcionar.
export async function setWorkspaceSharing(
  workspaceId: string,
  enabled: boolean
): Promise<{ shareToken: string | null } | { limit: LimitError }> {
  if (!(await canAccessWorkspace(workspaceId))) throw new Error("Workspace não encontrado");

  if (enabled && !(await getEntitlements(await getWorkspaceOwnerId(workspaceId))).publicSharing) {
    return { limit: "sharing" };
  }

  const { shareToken } = await prisma.workspace.update({
    where: { id: workspaceId },
    data: { shareToken: enabled ? randomBytes(24).toString("base64url") : null },
    select: { shareToken: true },
  });

  revalidatePath(`/workspace/${workspaceId}`);
  return { shareToken };
}