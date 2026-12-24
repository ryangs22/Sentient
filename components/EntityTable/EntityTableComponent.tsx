import { useState } from "react";
import { useEditor, useIsEditing } from "tldraw";
import {
  HEADER_HEIGHT,
  ROW_HEIGHT,
  getTableHeight,
  newRow,
  type EntityRow,
  type EntityTableShape,
} from "@/components/EntityTable/EntityTableShape";

export function EntityTableComponent({ shape }: { shape: EntityTableShape }) {
  const editor = useEditor();
  // O estado de edição é um signal do tldraw; useIsEditing se inscreve nele para re-renderizar ao mudar.
  const isEditing = useIsEditing(shape.id);
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const { rows, tableName, w } = shape.props;
  // Calculado a partir das linhas, e não de props.h, que só atualiza ao redimensionar e pode ficar desatualizado.
  const height = getTableHeight(rows.length);

  const updateShape = (props: Partial<EntityTableShape["props"]>) =>
    editor.updateShape({ id: shape.id, type: "entity-table", props });
  const setRows = (next: EntityRow[]) => updateShape({ rows: next, h: getTableHeight(next.length) });
  const updateRow = (rowId: string, patch: Partial<EntityRow>) =>
    setRows(rows.map((r) => (r.id === rowId ? { ...r, ...patch } : r)));

  const addRow = () => {
    const row = newRow();
    setRows([...rows, row]);
    // Inicia a edição da nova linha imediatamente.
    setEditingRowId(row.id);
  };

  return (
    // Sem overflow-hidden aqui para que "+ Adicionar linha" possa renderizar abaixo da tabela; a div interna faz o recorte.
    <div
      // pointer-events sempre ativo: a ferramenta de seta precisa detectar a tabela para se conectar a ela.
      style={{ width: w, height, pointerEvents: "auto" }}
      className="relative text-left shadow-lg"
      // Bloqueia a propagação apenas durante a edição, para que o shape continue podendo ser selecionado e arrastado.
      onPointerDown={(e) => isEditing && e.stopPropagation()}
    >
      <div className="h-full overflow-hidden rounded-md border border-white/15 bg-card">
        <div
          style={{ height: HEADER_HEIGHT }}
          className="flex items-center bg-primary/15 px-2.5 text-sm font-semibold text-foreground"
        >
          {isEditing ? (
            <input
              value={tableName}
              onChange={(e) => updateShape({ tableName: e.target.value })}
              className="w-full bg-transparent outline-none"
              autoFocus
            />
          ) : (
            tableName
          )}
        </div>

        {rows.map((row) => {
          const isEditingRow = isEditing && editingRowId === row.id;
          const doneOnEnter = (e: React.KeyboardEvent) => e.key === "Enter" && setEditingRowId(null);
          return (
            <div
              key={row.id}
              style={{ height: ROW_HEIGHT }}
              className="flex items-center gap-1.5 border-t border-white/8 px-2.5 text-xs"
              onDoubleClick={() => isEditing && setEditingRowId(row.id)}
            >
              <KeyBadge label="PK" on={row.isPK} editing={isEditingRow} onToggle={() => updateRow(row.id, { isPK: !row.isPK })} />
              <KeyBadge label="FK" on={row.isFK} editing={isEditingRow} onToggle={() => updateRow(row.id, { isFK: !row.isFK })} />

              {isEditingRow ? (
                <>
                  <input
                    value={row.name}
                    onChange={(e) => updateRow(row.id, { name: e.target.value })}
                    onKeyDown={doneOnEnter}
                    className="min-w-0 flex-1 bg-transparent outline-none"
                    placeholder="nome_da_coluna"
                    autoFocus
                  />
                  <input
                    value={row.dataType}
                    onChange={(e) => updateRow(row.id, { dataType: e.target.value })}
                    onKeyDown={doneOnEnter}
                    className="w-24 shrink-0 bg-transparent text-right text-muted-foreground outline-none"
                    placeholder="tipo"
                  />
                  <button
                    onClick={() => setEditingRowId(null)}
                    title="Concluir edição da linha"
                    className="text-muted-foreground hover:text-foreground"
                  >
                    ✓
                  </button>
                  <button
                    onClick={() => setRows(rows.filter((r) => r.id !== row.id))}
                    title="Remover linha"
                    className="text-muted-foreground hover:text-destructive"
                  >
                    ×
                  </button>
                </>
              ) : (
                <>
                  <span className={`flex-1 truncate ${row.name ? "" : "italic text-muted-foreground/60"}`}>
                    {row.name || "coluna sem nome"}
                  </span>
                  <span className="text-muted-foreground">{row.dataType}</span>
                </>
              )}
            </div>
          );
        })}
      </div>

      {isEditing && (
        <button
          onClick={addRow}
          className="absolute inset-x-0 top-full mt-1 rounded-md border border-white/15 bg-card py-1 text-xs text-muted-foreground shadow-lg hover:bg-white/5 hover:text-foreground"
        >
          + Adicionar linha
        </button>
      )}
    </div>
  );
}

// Tag PK/FK: exibida apenas quando definida, e vira um botão de alternância enquanto a linha está sendo editada.
function KeyBadge({ label, on, editing, onToggle }: { label: "PK" | "FK"; on: boolean; editing: boolean; onToggle: () => void }) {
  const color = label === "PK" ? "bg-primary/20 text-primary" : "bg-accent text-accent-foreground";
  if (!editing) return on ? <span className={`rounded px-1 text-[10px] font-medium ${color}`}>{label}</span> : null;
  return (
    <button
      onClick={onToggle}
      title={label === "PK" ? "Alternar chave primária" : "Alternar chave estrangeira"}
      className={`rounded px-1 text-[10px] font-medium ${on ? color : "text-muted-foreground/40 hover:text-muted-foreground"}`}
    >
      {label}
    </button>
  );
}