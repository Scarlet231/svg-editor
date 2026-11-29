import { Shape } from './Shape';

/**
 * CircleShape — 圆形（叶子节点）
 *
 * 几何属性: cx, cy, r
 * 样式属性: fill, stroke, stroke-width（继承自 Shape）
 */
export class CircleShape extends Shape {
  private cx: number;
  private cy: number;
  private r: number;

  constructor(id: string, cx: number, cy: number, r: number, fill?: string) {
    super(id);
    this.cx = cx;
    this.cy = cy;
    this.r = r;
    if (fill) this._fill = fill;
  }

  move(dx: number, dy: number): void {
    this.cx += dx;
    this.cy += dy;
  }

  scale(factor: number): void {
    this.cx *= factor;
    this.cy *= factor;
    this.r *= factor;
  }

  set(attr: string, value: string): string | undefined {
    switch (attr) {
      case 'cx': { const old = Shape.fmt(this.cx); this.cx = Number(value); return old; }
      case 'cy': { const old = Shape.fmt(this.cy); this.cy = Number(value); return old; }
      case 'r': { const old = Shape.fmt(this.r); this.r = Number(value); return old; }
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
      `cx="${Shape.fmt(this.cx)}"`,
      `cy="${Shape.fmt(this.cy)}"`,
      `r="${Shape.fmt(this.r)}"`,
    ];
    const style = this.getStyleAttrsSVG();
    if (style) attrs.push(style);
    return `${pad}<circle ${attrs.join(' ')}/>`;
  }

  getShapeType(): string {
    return 'circle';
  }

  getTreeLabel(): string {
    let label = `cx=${Shape.fmt(this.cx)} cy=${Shape.fmt(this.cy)} r=${Shape.fmt(this.r)}`;
    if (this._fill) label += ` fill=${this._fill}`;
    return label;
  }

  getPositionLabel(): string {
    return `(${Shape.fmt(this.cx)},${Shape.fmt(this.cy)})`;
  }

  getShowDetail(): string {
    const lines = [`  cx=${Shape.fmt(this.cx)} cy=${Shape.fmt(this.cy)} r=${Shape.fmt(this.r)}`];
    const styles = this.getStyleShowLines();
    if (styles) lines.push(styles);
    return lines.join('\n');
  }
}
