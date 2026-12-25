"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { SubscriptionDetailsButton, useSubscription } from "@clerk/nextjs/experimental";
import { getActivePromptUsage } from "@/actions/usage";
import { useUpgradeDialog } from "@/components/UpgradeDialog";

type Usage = Awaited<ReturnType<typeof getActivePromptUsage>>;

const USAGE_CHANGED_EVENT = "sentient:prompt-usage-changed";

// Chamado após uma resposta do agente, para que o contador no cabeçalho fique atualizado sem recarregar a página.
export function refreshPromptUsage() {
  window.dispatchEvent(new Event(USAGE_CHANGED_EVENT));
}

// Pílula do cabeçalho para o contexto atual (conta pessoal ou organização selecionada): nome do plano e
// prompts do agente neste mês. Planos gratuitos exibem o segmento de Upgrade; planos pagos abrem os detalhes
// da assinatura para membros com permissão de gerenciar cobrança. `upgradeOnlyWhenOut` oculta o segmento de
// Upgrade até que os prompts acabem, para espaços mais compactos como o cabeçalho do workspace.
export function PlanButton({ upgradeOnlyWhenOut = false }: { upgradeOnlyWhenOut?: boolean }) {
  const { orgId, has } = useAuth();
  const payerType = orgId ? "organization" : "user";
  const { data: subscription } = useSubscription({ for: payerType });
  const [usage, setUsage] = useState<Usage>(null);
  const openUpgrade = useUpgradeDialog();

  // Busca novamente ao alternar entre a conta pessoal e uma organização, e após respostas do agente.
  useEffect(() => {
    let cancelled = false;
    const load = () => getActivePromptUsage().then((next) => !cancelled && setUsage(next));
    load();
    window.addEventListener(USAGE_CHANGED_EVENT, load);
    return () => {
      cancelled = true;
      window.removeEventListener(USAGE_CHANGED_EVENT, load);
    };
  }, [orgId]);

  if (!usage) return null;

  const { used, limit, isPaid } = usage;
  const isOut = used >= limit;
  const planName =
    subscription?.subscriptionItems.find((item) => item.status === "active" && !item.plan.isDefault)?.plan.name ??
    "Gratuito";

  const upgrade = () =>
    openUpgrade({
      title: isOut ? "Você atingiu o limite de prompts do agente" : "Obtenha mais prompts do agente",
      description: `Você usou ${used} de ${limit} prompts neste mês. Faça upgrade para ter mais.`,
    });

  const usageButton = (
    <button
      type="button"
      title={`${used.toLocaleString()} de ${limit.toLocaleString()} prompts do agente usados neste mês`}
      onClick={isPaid ? undefined : upgrade}
      className="flex h-full items-center gap-2.5 px-3 transition-colors hover:bg-white/5"
    >
      <span className="font-medium text-foreground">{planName}</span>
      <span className="h-1 w-12 overflow-hidden rounded-full bg-white/10">
        <span
          className={`block h-full rounded-full ${isOut ? "bg-destructive" : "bg-primary"}`}
          style={{ width: `${Math.min(100, (used / limit) * 100)}%` }}
        />
      </span>
      <span className="text-muted-foreground tabular-nums">
        {used.toLocaleString()}/{limit.toLocaleString()}
      </span>
    </button>
  );

  const canManage = isPaid && (!orgId || has?.({ permission: "org:sys_billing:manage" }));

  return (
    <div className="flex h-8 items-center overflow-hidden rounded-full border border-white/10 bg-white/3 text-xs">
      {canManage ? <SubscriptionDetailsButton for={payerType}>{usageButton}</SubscriptionDetailsButton> : usageButton}
      {!isPaid && (!upgradeOnlyWhenOut || isOut) && (
        <button
          type="button"
          onClick={upgrade}
          className="h-full border-l border-white/10 px-3 font-medium text-primary transition-colors hover:bg-primary/10"
        >
          Fazer upgrade
        </button>
      )}
    </div>
  );
}