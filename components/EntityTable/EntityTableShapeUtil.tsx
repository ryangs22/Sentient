import { HTMLContainer, Rectangle2d, ShapeUtil, resizeBox, type TLResizeInfo } from "tldraw";
import { TABLE_WIDTH, entityTableProps, getTableHeight, type EntityTableShape } from "@/components/EntityTable/EntityTableShape";
import { EntityTableComponent } from "@/components/EntityTable/EntityTableComponent";

export class EntityTableShapeUtil extends ShapeUtil<EntityTableShape> {
  static override type = "entity-table" as const;
  static override props = entityTableProps;

  getDefaultProps(): EntityTableShape["props"] {
    return { w: TABLE_WIDTH, h: getTableHeight(0), tableName: "nova_tabela", rows: [] };
  }

  getGeometry(shape: EntityTableShape) {
    return new Rectangle2d({ width: shape.props.w, height: getTableHeight(shape.props.rows.length), isFilled: true });
  }

  // Apenas a largura é redimensionável: a altura é ajustada automaticamente para caber as linhas (veja getTableHeight).
  override canResize() {
    return true;
  }

  override onResize(shape: EntityTableShape, info: TLResizeInfo<EntityTableShape>) {
    const resized = resizeBox(shape, info, { minWidth: TABLE_WIDTH });
    return { ...resized, props: { ...resized.props, h: getTableHeight(shape.props.rows.length) } };
  }

  override canEdit() {
    return true;
  }

  // Permite conectar setas à tabela; o encaixe em uma linha acontece em snapArrowToRow.ts.
  override canBind() {
    return true;
  }

  component(shape: EntityTableShape) {
    return (
      <HTMLContainer>
        <EntityTableComponent shape={shape} />
      </HTMLContainer>
    );
  }

  getIndicatorPath(shape: EntityTableShape) {
    const path = new Path2D();
    path.rect(0, 0, shape.props.w, getTableHeight(shape.props.rows.length));
    return path;
  }
}