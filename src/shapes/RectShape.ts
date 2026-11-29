import { Shape } from './Shape';

/**
 * RectShape — 矩形（叶子节点）
 *
 * 几何属性: x, y, width, height
 * 样式属性: fill, stroke, stroke-width（继承自 Shape）
 */
export class RectShape extends Shape {
  private x: number;
  private y: number;
  private width: number;
  private height: number;

  constructor(id: string, x: number, y: number, width: number, height: number, fill?: string) {
    super(id);
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    if (fill) this._fill = fill;
  }

  move(dx: number, dy: number): void {
    this.x += dx;
    this.y += dy;
  }

  scale(factor: number): void {
    this.x *= factor;
    this.y *= factor;
    this.width *= factor;
    this.height *= factor;
  }

  set(attr: string, value: string): string | undefined {
    switch (attr) {
      case 'x': { const old = Shape.fmt(this.x); this.x = Number(value); return old; }
      case 'y': { const old = Shape.fmt(this.y); this.y = Number(value); return old; }
      case 'width': { const old = Shape.fmt(this.width); this.width = Number(value); return old; }
      case 'height': { const old = Shape.fmt(this.height); this.height = Number(value); return old; }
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
      `x="${Shape.fmt(this.x)}"`,
      `y="${Shape.fmt(this.y)}"`,
      `width="${Shape.fmt(this.width)}"`,
      `height="${Shape.fmt(this.height)}"`,
    ];
    const style = this.getStyleAttrsSVG();
    if (style) attrs.push(style);
    return `${pad}<rect ${attrs.join(' ')}/>`;
  }

  getShapeType(): string {
    return 'rect';
  }

  getTreeLabel(): string {
    let label = `x=${Shape.fmt(this.x)} y=${Shape.fmt(this.y)} w=${Shape.fmt(this.width)} h=${Shape.fmt(this.height)}`;
    if (this._fill) label += ` fill=${this._fill}`;
    return label;
  }

  getPositionLabel(): string {
    return `(${Shape.fmt(this.x)},${Shape.fmt(this.y)})`;
  }

  getShowDetail(): string {
    const lines = [`  x=${Shape.fmt(this.x)} y=${Shape.fmt(this.y)} w=${Shape.fmt(this.width)} h=${Shape.fmt(this.height)}`];
    const styles = this.getStyleShowLines();
    if (styles) lines.push(styles);
    return lines.join('\n');
  }
}
