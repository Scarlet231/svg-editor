import { Command } from './Command';
import { SvgDocument } from '../document/SvgDocument';
import { GroupShape } from '../shapes';

/**
 * UngroupCommand — 解散容器
 * execute: document.ungroup(gid)，子图形提升到父级
 * undo: 重建容器，将子图形移回
 */
export class UngroupCommand implements Command {
  private childIds: string[] = [];
  private parentId: string | null = null;

  constructor(
    private document: SvgDocument,
    private gid: string
  ) {}

  execute(): string {
    const container = this.document.findById(this.gid);
    if (!container) {
      throw new Error(`no such shape: ${this.gid}`);
    }
    if (!container.isContainer()) {
      throw new Error(`not a container: ${this.gid}`);
    }
    if (!container.parent) {
      throw new Error(`cannot ungroup top-level container: ${this.gid}`);
    }

    this.parentId = container.parent.id;
    const group = container as GroupShape;
    this.childIds = group.getChildren().map(c => c.id);

    const promoted = this.document.ungroup(this.gid);
    return `g#${this.gid} ungrouped (${promoted.length} children promoted)`;
  }

  undo(): string {
    // 重建容器，放到原父级
    const newGroup = new GroupShape(this.gid);
    this.document.addShape(newGroup, this.parentId ?? undefined);

    // 将子图形移回容器
    for (const cid of this.childIds) {
      this.document.moveShapeToContainer(cid, this.gid);
    }

    return `g#${this.gid} restored`;
  }
}
