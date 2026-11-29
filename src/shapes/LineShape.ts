import { Shape } from './Shape';

/**
 * LineShape — 线段（叶子节点）
 *
 * 几何属性: x1, y1, x2, y2
 * 样式属性: stroke, stroke-width（fill 对 line 无视觉效果但 SVG 允许设置）
 */
export class LineShape extends Shape {
  private x1: number;
  private y1: number;
  private x2: number;
  private y2: number;

  constructor(id: string, x1: number, y1: number, x2: number, y2: number, stroke?: string) {
    super(id);
    this.x1 = x1;
    this.y1 = y1;
    this.x2 = x2;
    this.y2 = y2;
    if (stroke) this._stroke = stroke;
  }

  move(dx: number, dy: number): void {
    this.x1 += dx;
    this.y1 += dy;
    this.x2 += dx;
    this.y2 += dy;
  }

  scale(factor: number): void {
    this.x1 *= factor;
    this.y1 *= factor;
    this.x2 *= factor;
    this.y2 *= factor;
  }

  set(attr: string, value: string): string | undefined {
    switch (attr) {
      case 'x1': { const old = Shape.fmt(this.x1); this.x1 = Number(value); return old; }
      case 'y1': { const old = Shape.fmt(this.y1); this.y1 = Number(value); return old; }
      case 'x2': { const old = Shape.fmt(this.x2); this.x2 = Number(value); return old; }
      case 'y2': { const old = Shape.fmt(this.y2); this.y2 = Number(value); return old; }
      case 'fill':
      case 'stroke':
      case 'stroke-width':
        return this.setStyleAttr(attr, value);
      default:
        throw new Error(`unknown attribute: ${attr}`);
    }
  }

  toSVG(indent = 0): string {
    const pad = ' '.repeat(indent);
    const attrs = [
      `id="${this.id}"`,
      `x1="${Shape.fmt(this.x1)}"`,
      `y1="${Shape.fmt(this.y1)}"`,
      `x2="${Shape.fmt(this.x2)}"`,
      `y2="${Shape.fmt(this.y2)}"`,
    ];
    const style = this.getStyleAttrsSVG();
    if (style) attrs.push(style);
    return `${pad}<line ${attrs.join(' ')}/>`;
  }

  getShapeType(): string {
    return 'line';
  }

  getTreeLabel(): string {
    let label = `(${Shape.fmt(this.x1)},${Shape.fmt(this.y1)}) -> (${Shape.fmt(this.x2)},${Shape.fmt(this.y2)})`;
    if (this._stroke) label += ` stroke=${this._stroke}`;
    return label;
  }

  getPositionLabel(): string {
    return `(${Shape.fmt(this.x1)},${Shape.fmt(this.y1)})`;
  }

  getShowDetail(): string {
    const lines = [`  x1=${Shape.fmt(this.x1)} y1=${Shape.fmt(this.y1)} x2=${Shape.fmt(this.x2)} y2=${Shape.fmt(this.y2)}`];
    const styles = this.getStyleShowLines();
    if (styles) lines.push(styles);
    return lines.join('\n');
  }
}
