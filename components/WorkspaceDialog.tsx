"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { useRouter } from "next/navigation";
import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { useUpgradeDialog } from "./UpgradeDialog";
import { Textarea } from "./ui/textarea";
import { Button } from "./ui/button";
import { useFetch } from "@/hooks/use-fetch";
import { createWorkspace, updateWorkspace } from "@/actions/workspace";
import { UPGRADE_REASONS } from "@/lib/plan-limits";

type EditableWorkspace = {
  id: string;
  name: string;
  description: string | null;
};

type WorkspaceDialogProps = {
  trigger?: React.ReactNode;
  workspace?: EditableWorkspace;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

const WorkspaceDialog = ({
  trigger,
  workspace,
  open: controlledOpen,
  onOpenChange,
}: WorkspaceDialogProps) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean) => {
    if (controlledOpen === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {workspace ? "Editar Workspace" : "Criar um Workspace"}
          </DialogTitle>
        </DialogHeader>

        <WorkspaceForm
          key={workspace?.id ?? "new"}
          workspace={workspace}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
};

function WorkspaceForm({
  workspace,
  onDone,
}: {
  workspace?: EditableWorkspace;
  onDone: () => void;
}) {
  const [name, setName] = useState(workspace?.name ?? "");
  const [description, setDescription] = useState(workspace?.description ?? "");
  const router = useRouter();

  const openUpgrade = useUpgradeDialog();

  const { fn: createWorkspaceFn, loading: isCreating } = useFetch(createWorkspace);
  const { fn: updateWorkspaceFn, loading: isUpdating } = useFetch(updateWorkspace);
  const loading = Boolean(workspace ? isUpdating : isCreating);

  const handleSubmit = async () => {
    if (loading || !name.trim()) return;

    if (workspace) {
      const result = await updateWorkspaceFn(workspace.id, name, description);
      if (!result) return;
      onDone();
      return;
    }

    const result = await createWorkspaceFn(name, description);
    if (!result) return;
    onDone();
    if ("limit" in result) return openUpgrade(UPGRADE_REASONS[result.limit]);
    router.push(`/workspace/${result.workspace.id}`);
  };

  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="workspace-name">Nome</Label>
        <Input
          id="workspace-name"
          placeholder="Ex: Radar Semanal Empresarial"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
          autoFocus
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="workspace-description">
          Descrição <span className="text-muted-foreground">(opcional)</span>
        </Label>
        <Textarea
          id="workspace-description"
          placeholder="Para que serve este workspace?"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
        />
      </div>
      <DialogFooter>
        <Button onClick={handleSubmit} disabled={loading || !name.trim()}>
          {workspace
            ? loading
              ? "Salvando..."
              : "Salvar alterações"
            : loading
              ? "Criando..."
              : "Criar Workspace"}
        </Button>
      </DialogFooter>
    </>
  );
}

export default WorkspaceDialog;