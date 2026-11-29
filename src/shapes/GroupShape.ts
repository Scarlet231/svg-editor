import { Shape } from './Shape';

/**
 * GroupShape — 容器节点（Composite 模式的 Composite）
 *
 * 本身也是一个 Shape，可以被当作叶子来操作（move/scale/delete）。
 * 内部持有 children 列表，操作时递归转发给每个子节点。
 * 可以无限嵌套（GroupShape 的 children 里可以包含另一个 GroupShape）。
 */
export class GroupShape extends Shape {
  private children: Shape[] = [];

  constructor(id: string) {
    super(id);
  }

  // ---- 子节点管理 ----

  getChildren(): readonly Shape[] {
    return this.children;
  }

  addChild(child: Shape): void {
    child.setParent(this);
    this.children.push(child);
  }

  addChildAt(child: Shape, index: number): void {
    child.setParent(this);
    this.children.splice(index, 0, child);
  }

  removeChild(child: Shape): void {
    const idx = this.children.indexOf(child);
    if (idx >= 0) {
      this.children.splice(idx, 1);
      child.setParent(null);
    }
  }

  indexOfChild(child: Shape): number {
    return this.children.indexOf(child);
  }

  getChildCount(): number {
    return this.children.length;
  }

  /** 把 child 移到同级最前（z-order 末尾 = 渲染在最上层） */
  bringChildToFront(child: Shape): void {
    const idx = this.children.indexOf(child);
    if (idx >= 0) {
      this.children.splice(idx, 1);
      this.children.push(child);
    }
  }

  /** 把 child 移到同级最后（z-order 开头 = 渲染在最底层） */
  sendChildToBack(child: Shape): void {
    const idx = this.children.indexOf(child);
    if (idx >= 0) {
      this.children.splice(idx, 1);
      this.children.unshift(child);
    }
  }

  // ---- Composite 操作：递归转发给子节点 ----

  move(dx: number, dy: number): void {
    for (const child of this.children) {
      child.move(dx, dy);
    }
  }

  scale(factor: number): void {
    for (const child of this.children) {
      child.scale(factor);
    }
  }

  set(attr: string, value: string): string | undefined {
    // 容器只能设置样式属性，没有几何属性
    switch (attr) {
      case 'fill':
      case 'stroke':
      case 'stroke-width':
        return this.setStyleAttr(attr, value);
      default:
        throw new Error(`unknown attribute: ${attr}`);
    }
  }

  // ---- 序列化 ----

  toSVG(indent = 0): string {
    const pad = ' '.repeat(indent);
    const attrs = [`id="${this.id}"`];
    const style = this.getStyleAttrsSVG();
    if (style) attrs.push(style);

    if (this.children.length === 0) {
      return `${pad}<g ${attrs.join(' ')}/>`;
    }

    const childIndent = indent + 2;
    const childrenSVG = this.children
      .map(c => c.toSVG(childIndent))
      .join('\n');
    return `${pad}<g ${attrs.join(' ')}>\n${childrenSVG}\n${pad}</g>`;
  }

  // ---- 显示信息 ----

  isContainer(): boolean {
    return true;
  }

  getShapeType(): string {
    return 'g';
  }

  getTreeLabel(): string {
    // 容器在 tree 中只显示 id，子节点由 tree 命令递归展示
    return '';
  }

  getShowDetail(): string {
    const lines = [`  type=container children=${this.children.length}`];
    const styles = this.getStyleShowLines();
    if (styles) lines.push(styles);
    return lines.join('\n');
  }
}
