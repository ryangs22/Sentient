"use client";

import { useState, useSyncExternalStore } from "react";
import { Copy, FileText, LayoutGrid, Lock, RotateCcw, Share2 } from "lucide-react";
import { toast } from "sonner";
import { setWorkspaceSharing } from "@/actions/workspace";
import { useFetch } from "@/hooks/use-fetch";
import { useWorkspaceEditors } from "@/components/WorkspaceEditorsContext";
import { useUpgradeDialog } from "@/components/UpgradeDialog";
import { UPGRADE_REASONS, type LimitError } from "@/lib/plan-limits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

// `window` só existe no navegador, então lemos a origem do site pela API external-store do React,
// que renderiza "" no servidor e a origem real após a hidratação.
const noopSubscribe = () => () => {};
const getOrigin = () => window.location.origin;
const getServerOrigin = () => "";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function ShareDialog({
  workspaceId,
  workspaceName,
  initialShareToken,
  canShare,
  canExportPdf,
}: {
  workspaceId: string;
  workspaceName: string;
  initialShareToken: string | null;
  // Vem do plano do proprietário do workspace, verificado no servidor (o compartilhamento também é validado lá).
  canShare: boolean;
  canExportPdf: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [shareToken, setShareToken] = useState(initialShareToken);
  const [exporting, setExporting] = useState<"doc" | "canvas" | null>(null);
  const { canvasEditor, docEditor } = useWorkspaceEditors();
  const { fn: setSharingFn, loading } = useFetch(setWorkspaceSharing);
  const origin = useSyncExternalStore(noopSubscribe, getOrigin, getServerOrigin);
  const shareUrl = `${origin}/shared/${shareToken}`;

  const openUpgrade = useUpgradeDialog();

  // Fecha este modal primeiro: dois modais abertos ao mesmo tempo disputam o foco.
  const showUpgrade = (reason: LimitError) => {
    setOpen(false);
    openUpgrade(UPGRADE_REASONS[reason]);
  };

  const updateSharing = async (enabled: boolean) => {
    if (enabled && !canShare) return showUpgrade("sharing");
    const result = await setSharingFn(workspaceId, enabled);
    if (!result) return;
    if ("limit" in result) return showUpgrade(result.limit);
    setShareToken(result.shareToken);
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(shareUrl);
    toast.success("Link copiado");
  };

  // O exportador do próprio BlockNote gera um PDF de texto real a partir do documento atual.
  // Ambas as bibliotecas são carregadas apenas no clique, pois são muito pesadas para enviar junto com a página.
  const exportDoc = async () => {
    if (!docEditor) return;
    setExporting("doc");
    try {
      const [{ PDFExporter, pdfDefaultSchemaMappings }, { pdf }] = await Promise.all([
        import("@blocknote/xl-pdf-exporter/react-pdf"),
        import("@react-pdf/renderer"),
      ]);
      const exporter = new PDFExporter(docEditor.schema, pdfDefaultSchemaMappings);
      const pdfDocument = await exporter.toReactPDFDocument(docEditor.document);
      downloadBlob(await pdf(pdfDocument).toBlob(), `${workspaceName} - doc.pdf`);
    } catch {
      toast.error("Não foi possível exportar o documento");
    } finally {
      setExporting(null);
    }
  };

  // Renderiza o canvas em um PNG de alta resolução e o coloca em uma única página de PDF do mesmo tamanho.
  const exportCanvas = async () => {
    if (!canvasEditor) return;
    const shapeIds = [...canvasEditor.getCurrentPageShapeIds()];
    if (shapeIds.length === 0) {
      toast.error("O canvas está vazio");
      return;
    }

    setExporting("canvas");
    try {
      const { url, width, height } = await canvasEditor.toImageDataUrl(shapeIds, {
        format: "png",
        background: true,
        padding: 32,
        scale: 2,
      });
      const { jsPDF } = await import("jspdf");
      // O tamanho da página é metade dos pixels da imagem, para que o render 2x fique nítido ao dar zoom.
      const [pageWidth, pageHeight] = [width / 2, height / 2];
      const pdf = new jsPDF({
        orientation: pageWidth > pageHeight ? "landscape" : "portrait",
        unit: "px",
        format: [pageWidth, pageHeight],
        hotfixes: ["px_scaling"],
      });
      pdf.addImage(url, "PNG", 0, 0, pageWidth, pageHeight);
      pdf.save(`${workspaceName} - canvas.pdf`);
    } catch {
      toast.error("Não foi possível exportar o canvas");
    } finally {
      setExporting(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5">
          <Share2 className="size-4" />
          Compartilhar
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Compartilhar &ldquo;{workspaceName}&rdquo;</DialogTitle>
          <DialogDescription>
            Qualquer pessoa da sua organização já pode abrir este workspace.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="share-link" className="flex flex-col items-start gap-1">
              <span className="flex items-center gap-1.5">
                Link público
                {!canShare && <Lock className="size-3 text-muted-foreground" />}
              </span>
              <span className="text-xs font-normal text-muted-foreground">
                Qualquer pessoa com o link pode visualizar o documento e o canvas, sem precisar fazer login.
              </span>
            </Label>
            <Switch
              id="share-link"
              checked={shareToken !== null}
              onCheckedChange={updateSharing}
              disabled={loading ?? false}
            />
          </div>

          {shareToken && (
            <div className="flex items-center gap-2">
              <Input readOnly value={shareUrl} className="text-xs" />
              <Button variant="outline" size="icon" onClick={copyLink} aria-label="Copiar link">
                <Copy className="size-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => updateSharing(true)}
                disabled={loading ?? false}
                aria-label="Redefinir link"
                title="Redefinir link (o link antigo deixa de funcionar)"
              >
                <RotateCcw className="size-4" />
              </Button>
            </div>
          )}
        </div>

        <Separator />

        <div className="space-y-3">
          <Label className="flex items-center gap-1.5">
            Exportar como PDF
            {!canExportPdf && <Lock className="size-3 text-muted-foreground" />}
          </Label>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              className="gap-2"
              onClick={canExportPdf ? exportDoc : () => showUpgrade("pdfExport")}
              disabled={canExportPdf && (!docEditor || exporting !== null)}
            >
              <FileText className="size-4" />
              {exporting === "doc" ? "Exportando..." : "Documento"}
            </Button>
            <Button
              variant="outline"
              className="gap-2"
              onClick={canExportPdf ? exportCanvas : () => showUpgrade("pdfExport")}
              disabled={canExportPdf && (!canvasEditor || exporting !== null)}
            >
              <LayoutGrid className="size-4" />
              {exporting === "canvas" ? "Exportando..." : "Canvas"}
            </Button>
          </div>
          {canExportPdf && (!docEditor || !canvasEditor) && (
            <p className="text-xs text-muted-foreground">
              Mude para a visualização Ambos para exportar {!docEditor ? "o documento" : "o canvas"}.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}