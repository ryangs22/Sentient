"use client";

import { createWorkspace } from "@/actions/workspace";
import { Button } from "@/components/ui/button";
import { MicButton } from "@/components/MicButton";
import { useUpgradeDialog } from "@/components/UpgradeDialog";
import { useFetch } from "@/hooks/use-fetch";
import { UPGRADE_REASONS } from "@/lib/plan-limits";
import { submitOnEnter } from "@/lib/utils";
import { ArrowUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const MAX_NAME_LENGTH = 48;

const EXAMPLE_PROMPTS = [
  "Projetar o banco de dados de um blog e documentar cada tabela",
  "Mapear um fluxo de onboarding de usuários",
  "Planejar a arquitetura de um aplicativo de chat",
];

const PLACEHOLDER_EXAMPLES = [
  "Ex.: Projetar o banco de dados de um app de delivery e documentar...",
  "Ex.: Estruturar o fluxo de autenticação com login social e permissões...",
  "Ex.: Criar o roadmap de lançamento de um micro-SaaS em 4 semanas...",
  "Ex.: Modelar um sistema de agendamentos com notificações automáticas...",
  "Ex.: Definir a arquitetura de APIs e filas para processamento de pagamentos...",
  "Ex.: Planejar a estrutura de um painel financeiro com relatórios e metas...",
  "Ex.: Mapear a jornada de checkout e recuperação de carrinho de um e-commerce...",
  "Ex.: Organizar o escopo técnico e as telas de um CRM para equipes comerciais...",
  "Ex.: Desenhar o fluxo de upload, processamento e busca de documentos com IA...",
  "Ex.: Desenhe o diagrama de arquitetura de um sistema de reservas e escreva a spec da API...",
  "Ex.: Mapeie no canvas o fluxo de estados de um pedido e documente as regras de negócio...",
  "Ex.: Crie um mapa mental das entidades do meu SaaS e gere a documentação do schema...",
  "Ex.: Esboce a topologia de microservices com mensageria e documente os contratos de eventos...",
];

// "desenhar schema de blog: users, posts..." -> "Desenhar schema de blog: users, posts", cortado na palavra.
function nameFromPrompt(prompt: string) {
  const firstLine = prompt.trim().split("\n")[0];
  const name =
    firstLine.length <= MAX_NAME_LENGTH
      ? firstLine
      : firstLine.slice(0, MAX_NAME_LENGTH).replace(/\s+\S*$/, "");
  const clean = name.replace(/[\s.,:;!?-]+$/, "");
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

// Cria um workspace a partir do prompt e abre ele; o agente do workspace envia o prompt
// como sua primeira mensagem (veja AgentToggleButton).
export function DashboardPrompt() {
  const [prompt, setPrompt] = useState("");
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const router = useRouter();
  const { fn: createWorkspaceFn, loading } = useFetch(createWorkspace);
  const openUpgrade = useUpgradeDialog();
  const busy = loading ?? false;

  useEffect(() => {
    if (prompt.length > 0) return;

    let swapTimeout: ReturnType<typeof setTimeout>;
    const interval = setInterval(() => {
      setIsTransitioning(true);
      swapTimeout = setTimeout(() => {
        setPlaceholderIndex((prev) => (prev + 1) % PLACEHOLDER_EXAMPLES.length);
        setIsTransitioning(false);
      }, 250);
    }, 3500);

    return () => {
      clearInterval(interval);
      clearTimeout(swapTimeout);
    };
  }, [prompt]);

  const handleSubmit = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || busy) return;
    const result = await createWorkspaceFn(nameFromPrompt(trimmed), trimmed);
    if (!result) return;
    if ("limit" in result) return openUpgrade(UPGRADE_REASONS[result.limit]);
    router.push(`/workspace/${result.workspace.id}?prompt=${encodeURIComponent(trimmed)}`);
  };

  return (
    <section className="topo-bg relative mx-auto mb-14 w-full max-w-5xl overflow-hidden rounded-3xl border border-white/8 px-6 py-12 text-center shadow-2xl shadow-black/40">
      <div className="pointer-events-none absolute inset-0 bg-radial-[ellipse_70%_60%_at_50%_35%] from-primary/12 via-transparent to-background/60" />

      <div className="relative z-10">
        <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">O que vamos planejar hoje?</h2>
        <p className="mt-2 text-muted-foreground">Descreva a ideia e o agente monta o documento e o canvas para você.</p>

        <div className="mx-auto mt-7 max-w-3xl rounded-3xl border border-white/12 bg-card/85 p-3 text-left shadow-2xl shadow-black/40 backdrop-blur transition focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10">
          <div className="relative">
            {prompt.length === 0 && (
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-2 top-1 select-none text-base leading-6 text-muted-foreground/70 transition-all duration-300 ${
                  isTransitioning ? "-translate-y-1 opacity-0" : "translate-y-0 opacity-100"
                }`}
              >
                {PLACEHOLDER_EXAMPLES[placeholderIndex]}
              </span>
            )}

            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={submitOnEnter(handleSubmit)}
              rows={2}
              disabled={busy}
              autoFocus
              className="field-sizing-content relative z-10 max-h-60 min-h-14 w-full resize-none bg-transparent px-2 pt-1 text-base leading-6 outline-none"
            />
          </div>

          <div className="mt-1 flex items-center justify-between gap-2 pl-2">
            <span className="text-xs text-muted-foreground/70">Shift + Enter para nova linha</span>
            <div className="flex items-center gap-1.5">
              <MicButton value={prompt} onChange={setPrompt} disabled={busy} className="rounded-full" />
              <Button
                size="icon"
                onClick={handleSubmit}
                disabled={!prompt.trim() || busy}
                aria-label="Criar workspace"
                className="rounded-full shadow-lg shadow-primary/25"
              >
                <ArrowUp className="size-4" />
              </Button>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-4 flex max-w-3xl flex-wrap justify-center gap-2">
          {EXAMPLE_PROMPTS.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => setPrompt(example)}
              disabled={busy}
              className="rounded-full border border-white/10 bg-background/70 px-3.5 py-1.5 text-xs text-muted-foreground backdrop-blur transition-colors hover:border-primary/40 hover:text-foreground"
            >
              {example}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}