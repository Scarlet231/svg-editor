import { Shape, GroupShape } from '../shapes';

/**
 * SvgDocument — 画布管理 + Shape 树根 + id 管理 + 父子关系维护
 *
 * 职责：
 * - 管理画布尺寸（width, height）
 * - 维护根级 Shape 列表（<svg> 的直接子元素）
 * - 管理全局 id 索引（唯一性校验 + 按 id 查找）
 * - 提供容器操作（group / ungroup / addto）
 * - 提供 z-order 操作（front / back）
 * - 提供序列化（toSVG）和显示（tree / show）
 *
 * 不负责：命令解析、undo/redo、文件 IO（这些分别在 cli / commands / io 模块）
 */
export class SvgDocument {
  private width: number;
  private height: number;
  private rootChildren: Shape[] = [];
  private idIndex: Map<string, Shape> = new Map();
  private filePath: string | null = null;

  constructor(width = 800, height = 600) {
    this.width = width;
    this.height = height;
  }

  // ==================== 画布管理 ====================

  init(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.rootChildren = [];
    this.idIndex.clear();
    this.filePath = null;
  }

  getCanvasWidth(): number {
    return this.width;
  }

  getCanvasHeight(): number {
    return this.height;
  }

  setCanvasSize(w: number, h: number): void {
    this.width = w;
    this.height = h;
  }

  getCanvasString(): string {
    return `${this.width}x${this.height}`;
  }

  // ==================== 文件路径 ====================

  getFilePath(): string | null {
    return this.filePath;
  }

  setFilePath(path: string): void {
    this.filePath = path;
  }

  // ==================== id 管理 ====================

  hasId(id: string): boolean {
    return this.idIndex.has(id);
  }

  findById(id: string): Shape | undefined {
    return this.idIndex.get(id);
  }

  /** 将 shape 及其所有子孙加入 id 索引 */
  private indexShape(shape: Shape): void {
    this.idIndex.set(shape.id, shape);
    if (shape instanceof GroupShape) {
      for (const child of shape.getChildren()) {
        this.indexShape(child);
      }
    }
  }

  /** 将 shape 及其所有子孙从 id 索引移除 */
  private unindexShape(shape: Shape): void {
    this.idIndex.delete(shape.id);
    if (shape instanceof GroupShape) {
      for (const child of shape.getChildren()) {
        this.unindexShape(child);
      }
    }
  }

  // ==================== 图形管理 ====================

  /**
   * 添加图形到文档
   * @param shape       要添加的图形
   * @param containerId 可选父容器 id；省略时挂到画布根
   * @throws id 已存在 / 容器不存在 / 目标不是容器
   */
  addShape(shape: Shape, containerId?: string): void {
    if (this.idIndex.has(shape.id)) {
      throw new Error(`id already exists: ${shape.id}`);
    }

    if (containerId) {
      const container = this.idIndex.get(containerId);
      if (!container) {
        throw new Error(`no such container: ${containerId}`);
      }
      if (!(container instanceof GroupShape)) {
        throw new Error(`not a container: ${containerId}`);
      }
      container.addChild(shape);
    } else {
      shape.setParent(null);
      this.rootChildren.push(shape);
    }

    this.indexShape(shape);
  }

  /**
   * 从文档中移除图形（容器则连同所有子孙）
   * @returns 被移除的 shape（含完整子树，供 undo 恢复）
   */
  removeShape(id: string): Shape {
    const shape = this.idIndex.get(id);
    if (!shape) {
      throw new Error(`no such shape: ${id}`);
    }

    this.detachShape(shape);
    this.unindexShape(shape);
    return shape;
  }

  /** 从当前父节点（或根列表）摘除 shape，但不清理 id 索引 */
  private detachShape(shape: Shape): void {
    const parent = shape.parent;
    if (parent) {
      parent.removeChild(shape);
    } else {
      const idx = this.rootChildren.indexOf(shape);
      if (idx >= 0) {
        this.rootChildren.splice(idx, 1);
      }
    }
  }

  /**
   * 把已有图形移入指定容器（addto 命令）
   * @throws shape 不存在 / 容器不存在 / 目标不是容器 / 循环引用
   */
  moveShapeToContainer(shapeId: string, containerId: string): void {
    const shape = this.idIndex.get(shapeId);
    if (!shape) {
      throw new Error(`no such shape: ${shapeId}`);
    }

    const container = this.idIndex.get(containerId);
    if (!container) {
      throw new Error(`no such container: ${containerId}`);
    }
    if (!(container instanceof GroupShape)) {
      throw new Error(`not a container: ${containerId}`);
    }

    // 循环引用检测：不能把 shape 移进它自己的子孙
    if (shape instanceof GroupShape && this.isDescendant(shape, container)) {
      throw new Error(`cannot move ${shapeId} into its own descendant: ${containerId}`);
    }

    this.detachShape(shape);
    container.addChild(shape);
  }

  // ==================== 容器操作 ====================

  /**
   * 新建容器并收入若干图形（group 命令）
   * 图形从各自原父容器摘出，保持相对顺序，新容器挂到根级
   * @throws id 已存在 / shape 不存在 / 循环引用（含容器与其子孙）
   */
  groupShapes(newGid: string, shapeIds: string[]): GroupShape {
    if (this.idIndex.has(newGid)) {
      throw new Error(`id already exists: ${newGid}`);
    }

    // 查找所有 shape
    const shapes: Shape[] = [];
    for (const sid of shapeIds) {
      const s = this.idIndex.get(sid);
      if (!s) {
        throw new Error(`no such shape: ${sid}`);
      }
      shapes.push(s);
    }

    // 循环引用检测：列表中任一 shape 是另一个的子孙 → 报错
    for (let i = 0; i < shapes.length; i++) {
      for (let j = 0; j < shapes.length; j++) {
        if (i !== j && this.isDescendant(shapes[i], shapes[j])) {
          // shapes[j] 是 shapes[i] 的子孙 → shapes[i] 是容器
          throw new Error(`cannot group a container into its own descendant: ${shapes[i].id}`);
        }
      }
    }

    // 创建新容器
    const group = new GroupShape(newGid);

    // 从各自原父容器摘出，加入新容器（保持相对顺序）
    for (const s of shapes) {
      this.detachShape(s);
      group.addChild(s);
    }

    // 新容器挂到根级
    this.rootChildren.push(group);
    this.idIndex.set(newGid, group);

    return group;
  }

  /**
   * 解散容器（ungroup 命令）
   * 子图形提升到原容器的父级，占据原容器的位置
   * @returns 被提升的子图形列表
   * @throws shape 不存在 / 不是容器 / 根级容器不可解散
   */
  ungroup(gid: string): Shape[] {
    const container = this.idIndex.get(gid);
    if (!container) {
      throw new Error(`no such shape: ${gid}`);
    }
    if (!(container instanceof GroupShape)) {
      throw new Error(`not a container: ${gid}`);
    }

    // 根级容器不可解散
    if (!container.parent) {
      throw new Error(`cannot ungroup top-level container: ${gid}`);
    }

    const children = [...container.getChildren()];
    const parent = container.parent;
    const containerIndex = parent!.indexOfChild(container);

    // 从父级移除容器
    parent!.removeChild(container);
    this.idIndex.delete(gid);

    // 子图形从容器摘出后插入到容器的原位置
    for (let i = 0; i < children.length; i++) {
      container.removeChild(children[i]); // 先从容器摘除
      parent!.addChildAt(children[i], containerIndex + i); // 再插入父级
    }

    return children;
  }

  // ==================== Z-order ====================

  /** 将图形移到同级最前（渲染在最上层） */
  bringToFront(id: string): void {
    const shape = this.idIndex.get(id);
    if (!shape) {
      throw new Error(`no such shape: ${id}`);
    }

    const parent = shape.parent;
    if (parent) {
      parent.bringChildToFront(shape);
    } else {
      const idx = this.rootChildren.indexOf(shape);
      if (idx >= 0) {
        this.rootChildren.splice(idx, 1);
        this.rootChildren.push(shape);
      }
    }
  }

  /** 将图形移到同级最后（渲染在最底层） */
  sendToBack(id: string): void {
    const shape = this.idIndex.get(id);
    if (!shape) {
      throw new Error(`no such shape: ${id}`);
    }

    const parent = shape.parent;
    if (parent) {
      parent.sendChildToBack(shape);
    } else {
      const idx = this.rootChildren.indexOf(shape);
      if (idx >= 0) {
        this.rootChildren.splice(idx, 1);
        this.rootChildren.unshift(shape);
      }
    }
  }

  // ==================== 显示 ====================

  /**
   * 生成结构树字符串（tree 命令）
   * @param rootId 可选，指定时只显示以该 id 为根的子树
   */
  getTreeString(rootId?: string): string {
    const lines: string[] = [];

    if (rootId) {
      const shape = this.idIndex.get(rootId);
      if (!shape) {
        throw new Error(`no such shape: ${rootId}`);
      }
      lines.push(this.formatTreeNode(shape));
      if (shape instanceof GroupShape) {
        this.appendTreeChildren(shape.getChildren(), '', lines);
      }
    } else {
      lines.push(`svg (${this.getCanvasString()})`);
      this.appendTreeChildren(this.rootChildren, '', lines);
    }

    return lines.join('\n');
  }

  private appendTreeChildren(children: readonly Shape[], prefix: string, lines: string[]): void {
    for (let i = 0; i < children.length; i++) {
      const isLast = i === children.length - 1;
      const child = children[i];
      const connector = isLast ? '└── ' : '├── ';
      lines.push(`${prefix}${connector}${this.formatTreeNode(child)}`);

      if (child instanceof GroupShape && child.getChildCount() > 0) {
        const childPrefix = prefix + (isLast ? '    ' : '│   ');
        this.appendTreeChildren(child.getChildren(), childPrefix, lines);
      }
    }
  }

  private formatTreeNode(shape: Shape): string {
    const label = shape.getTreeLabel();
    return label
      ? `${shape.getShapeType()}#${shape.id}  ${label}`
      : `${shape.getShapeType()}#${shape.id}`;
  }

  /**
   * 生成属性明细字符串（show 命令）
   */
  getShowString(id: string): string {
    const shape = this.idIndex.get(id);
    if (!shape) {
      throw new Error(`no such shape: ${id}`);
    }

    const parent = shape.parent;
    const parentStr = parent
      ? `parent=${parent.getShapeType()}#${parent.id}`
      : 'parent=(root)';

    const detail = shape.getShowDetail();
    return `${shape.getShapeType()}#${id}  ${parentStr}\n${detail}`;
  }

  // ==================== 序列化 ====================

  toSVG(): string {
    const childrenSVG = this.rootChildren
      .map(s => s.toSVG(2))
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${this.width}" height="${this.height}" viewBox="0 0 ${this.width} ${this.height}">\n${childrenSVG}\n</svg>`;
  }

  // ==================== 统计 ====================

  /** 计算文档中所有图形的总数（含嵌套子图形） */
  getElementCount(): number {
    let count = 0;
    for (const shape of this.rootChildren) {
      count += this.countShape(shape);
    }
    return count;
  }

  private countShape(shape: Shape): number {
    let count = 1;
    if (shape instanceof GroupShape) {
      for (const child of shape.getChildren()) {
        count += this.countShape(child);
      }
    }
    return count;
  }

  getRootChildren(): readonly Shape[] {
    return this.rootChildren;
  }

  // ==================== 辅助 ====================

  /** 将图形移到根级（从当前父容器摘出） */
  moveShapeToRoot(shapeId: string): void {
    const shape = this.idIndex.get(shapeId);
    if (!shape) {
      throw new Error(`no such shape: ${shapeId}`);
    }
    this.detachShape(shape);
    this.rootChildren.push(shape);
  }

  /** 获取图形在其父级中的索引位置 */
  getShapeIndex(id: string): number {
    const shape = this.idIndex.get(id);
    if (!shape) {
      throw new Error(`no such shape: ${id}`);
    }
    const parent = shape.parent;
    if (parent) {
      return parent.indexOfChild(shape);
    }
    return this.rootChildren.indexOf(shape);
  }

  /** 将图形移到其父级中的指定索引位置 */
  moveToIndex(id: string, index: number): void {
    const shape = this.idIndex.get(id);
    if (!shape) {
      throw new Error(`no such shape: ${id}`);
    }
    const parent = shape.parent;
    if (parent) {
      parent.removeChild(shape);
      parent.addChildAt(shape, index);
    } else {
      const idx = this.rootChildren.indexOf(shape);
      if (idx >= 0) {
        this.rootChildren.splice(idx, 1);
        this.rootChildren.splice(index, 0, shape);
      }
    }
  }

  /** 检查 descendant 是否是 ancestor 的子孙（不含自身） */
  private isDescendant(ancestor: Shape, descendant: Shape): boolean {
    if (ancestor === descendant) return false;

    if (ancestor instanceof GroupShape) {
      for (const child of ancestor.getChildren()) {
        if (child === descendant) return true;
        if (this.isDescendant(child, descendant)) return true;
      }
    }

    return false;
  }
}
