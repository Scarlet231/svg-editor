import type { GroupShape } from './GroupShape';

/**
 * Shape — 所有图形的抽象基类（Composite 模式的 Component）
 *
 * 定义了叶子图形和容器共用的接口：move / scale / set / toSVG
 * 子类通过多态各自实现，调用者不需要区分类型。
 */
export abstract class Shape {
  private readonly _id: string;
  private _parent: GroupShape | null = null;

  // 样式属性（所有图形共有，SVG 规范允许在任何元素上设置）
  protected _fill?: string;
  protected _stroke?: string;
  protected _strokeWidth?: string;

  constructor(id: string) {
    this._id = id;
  }

  get id(): string {
    return this._id;
  }

  get parent(): GroupShape | null {
    return this._parent;
  }

  setParent(parent: GroupShape | null): void {
    this._parent = parent;
  }

  // ---- Composite 操作：每个子类各自实现 ----
  abstract move(dx: number, dy: number): void;
  abstract scale(factor: number): void;
  abstract set(attr: string, value: string): string | undefined;
  abstract toSVG(indent?: number): string;

  // ---- 显示信息：供 tree / show 命令使用 ----
  abstract getShapeType(): string;
  abstract getTreeLabel(): string;
  abstract getShowDetail(): string;

  // ---- 样式属性辅助方法（子类共享） ----

  /** 尝试设置样式属性，返回旧值；如果不是样式属性则抛异常 */
  protected setStyleAttr(attr: string, value: string): string | undefined {
    switch (attr) {
      case 'fill': { const old = this._fill; this._fill = value; return old; }
      case 'stroke': { const old = this._stroke; this._stroke = value; return old; }
      case 'stroke-width': { const old = this._strokeWidth; this._strokeWidth = value; return old; }
      default: throw new Error(`unknown attribute: ${attr}`);
    }
  }

  /** 生成 SVG 标签中的样式属性字符串 */
  protected getStyleAttrsSVG(): string {
    const parts: string[] = [];
    if (this._fill) parts.push(`fill="${this._fill}"`);
    if (this._stroke) parts.push(`stroke="${this._stroke}"`);
    if (this._strokeWidth) parts.push(`stroke-width="${this._strokeWidth}"`);
    return parts.join(' ');
  }

  /** 生成 tree 显示用的样式标签（如 fill=red stroke=black） */
  protected getStyleLabel(): string {
    const parts: string[] = [];
    if (this._fill) parts.push(`fill=${this._fill}`);
    if (this._stroke) parts.push(`stroke=${this._stroke}`);
    if (this._strokeWidth) parts.push(`stroke-width=${this._strokeWidth}`);
    return parts.join(' ');
  }

  /** 生成 show 用的样式详情（每行一个属性，缩进 2 空格） */
  protected getStyleShowLines(): string {
    const lines: string[] = [];
    if (this._fill) lines.push(`  fill=${this._fill}`);
    if (this._stroke) lines.push(`  stroke=${this._stroke}`);
    if (this._strokeWidth) lines.push(`  stroke-width=${this._strokeWidth}`);
    return lines.join('\n');
  }

  /** 检查是否设置了任何样式属性 */
  protected hasStyles(): boolean {
    return !!(this._fill || this._stroke || this._strokeWidth);
  }

  // ---- 容器判断（供 Command 层格式化输出） ----
  isContainer(): boolean {
    return false;
  }

  // ---- 位置标签（供 move 命令输出） ----
  // 叶子图形返回 (x,y) 格式；容器返回空串（容器用 delta 格式）
  getPositionLabel(): string {
    return '';
  }

  // ---- 移除样式属性（供 SetCommand undo） ----
  unset(attr: string): void {
    switch (attr) {
      case 'fill': this._fill = undefined; break;
      case 'stroke': this._stroke = undefined; break;
      case 'stroke-width': this._strokeWidth = undefined; break;
      default: throw new Error(`cannot unset attribute: ${attr}`);
    }
  }

  // ---- 数字格式化 ----
  protected static fmt(n: number): string {
    if (Number.isInteger(n)) return String(n);
    return parseFloat(n.toFixed(4)).toString();
  }
}
