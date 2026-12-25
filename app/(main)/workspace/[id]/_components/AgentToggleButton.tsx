"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AgentChatPanel } from "./AgentChatPanel";
import { useWorkspaceEditors } from "@/components/WorkspaceEditorsContext";
import { useWorkspaceAgentChat } from "@/hooks/use-workspace-agent-chat";

// Controla o estado aberto/fechado do painel de chat do agente — precisa de um client boundary já que
// o page.tsx é um server component, então este componente reúne o botão e o painel que ele alterna. O chat
// em si é criado aqui (e não dentro do AgentChatPanel) e permanece montado mesmo fechado, para que
// fechar/reabrir o painel não apague a conversa.
export function AgentToggleButton({ workspaceId, initialPrompt }: { workspaceId: string; initialPrompt?: string }) {
  const [isOpen, setIsOpen] = useState(!!initialPrompt);
  const { canvasEditor, docEditor } = useWorkspaceEditors();
  const chat = useWorkspaceAgentChat(workspaceId, { canvasEditor, docEditor });
  const router = useRouter();
  const pathname = usePathname();
  const promptSent = useRef(false);

  // Um prompt vindo do dashboard é enviado assim que ambos os editores estão prontos, para que o agente veja ambas
  // as superfícies. Em seguida, ele é removido da URL para que um reload não o envie novamente.
  useEffect(() => {
    if (!initialPrompt || promptSent.current || !canvasEditor || !docEditor) return;
    promptSent.current = true;
    chat.sendMessage({ text: initialPrompt });
    router.replace(pathname, { scroll: false });
  }, [initialPrompt, canvasEditor, docEditor, chat, router, pathname]);

  return (
    <>
      <Button size="sm" className="gap-1.5" onClick={() => setIsOpen((v) => !v)}>
        {isOpen ? (
          <>
            <X className="size-4" />
            Fechar
          </>
        ) : (
          <>
            <Image
              src="/logos/cerebro.png"
              alt=""
              width={64}
              height={64}
              className="h-5 w-5.5 shrink-0 object-fill brightness-0"
            />
            Perguntar ao agente
          </>
        )}
      </Button>
      {isOpen && <AgentChatPanel chat={chat} isReady={!!canvasEditor || !!docEditor} />}
    </>
  );
}