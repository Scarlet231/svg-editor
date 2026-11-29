import { Shape } from './Shape';

/**
 * TextShape — 文字（叶子节点）
 *
 * 几何属性: x, y
 * 文本内容: content（SVG 中是元素的子文本，不是属性）
 * 样式属性: fill, stroke, stroke-width（继承自 Shape）
 *
 * set 的特殊属性 "text" 用于修改文本内容
 */
export class TextShape extends Shape {
  private x: number;
  private y: number;
  private content: string;

  constructor(id: string, x: number, y: number, content: string) {
    super(id);
    this.x = x;
    this.y = y;
    this.content = content;
  }

  move(dx: number, dy: number): void {
    this.x += dx;
    this.y += dy;
  }

  scale(factor: number): void {
    this.x *= factor;
    this.y *= factor;
    // 注意：font-size 不缩放（本阶段不管理 font-size）
  }

  set(attr: string, value: string): string | undefined {
    switch (attr) {
      case 'x': { const old = Shape.fmt(this.x); this.x = Number(value); return old; }
      case 'y': { const old = Shape.fmt(this.y); this.y = Number(value); return old; }
      case 'text': { const old = this.content; this.content = value; return old; }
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
    ];
    const style = this.getStyleAttrsSVG();
    if (style) attrs.push(style);
    return `${pad}<text ${attrs.join(' ')}>${this.escapeXML(this.content)}</text>`;
  }

  getShapeType(): string {
    return 'text';
  }

  getTreeLabel(): string {
    return `(${Shape.fmt(this.x)},${Shape.fmt(this.y)}) "${this.content}"`;
  }

  getPositionLabel(): string {
    return `(${Shape.fmt(this.x)},${Shape.fmt(this.y)})`;
  }

  getShowDetail(): string {
    const lines = [`  x=${Shape.fmt(this.x)} y=${Shape.fmt(this.y)}`, `  text="${this.content}"`];
    const styles = this.getStyleShowLines();
    if (styles) lines.push(styles);
    return lines.join('\n');
  }

  private escapeXML(s: string): string {
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
