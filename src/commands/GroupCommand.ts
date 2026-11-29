import { Command } from './Command';
import { SvgDocument } from '../document/SvgDocument';

/**
 * GroupCommand — 新建容器并收入若干图形
 * execute: groupShapes(newGid, shapeIds)
 * undo: 从容器摘出各图形放回原父级，删除容器
 */
export class GroupCommand implements Command {
  private originalParents: Map<string, string | null> = new Map();

  constructor(
    private document: SvgDocument,
    private newGid: string,
    private shapeIds: string[]
  ) {}

  execute(): string {
    // 存储各图形的原父级（供 undo 恢复）
    for (const sid of this.shapeIds) {
      const shape = this.document.findById(sid);
      if (shape) {
        this.originalParents.set(sid, shape.parent?.id ?? null);
      }
    }

    this.document.groupShapes(this.newGid, this.shapeIds);
    return `g#${this.newGid} created with ${this.shapeIds.length} children`;
  }

  undo(): string {
    // 从容器中摘出各图形，放回原父级
    for (const sid of this.shapeIds) {
      const originalParent = this.originalParents.get(sid) ?? null;
      const shape = this.document.removeShape(sid);
      this.document.addShape(shape, originalParent ?? undefined);
    }

    // 删除空容器
    this.document.removeShape(this.newGid);
    return `g#${this.newGid} dissolved`;
  }
}
