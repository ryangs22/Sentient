"use server";

import { auth } from "@clerk/nextjs/server";
import { getPromptUsage } from "@/lib/billing";

// Uso exibido no cabeçalho: a organização selecionada ou a conta pessoal.
export async function getActivePromptUsage() {
  const { userId, orgId } = await auth();
  if (!userId) return null;
  return getPromptUsage(orgId ?? userId);
}