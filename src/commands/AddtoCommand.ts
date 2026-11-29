import { Command } from './Command';
import { SvgDocument } from '../document/SvgDocument';

/**
 * AddtoCommand — 把已有图形移入容器
 * execute: moveShapeToContainer(shapeId, gid)
 * undo: 移回原父级
 */
export class AddtoCommand implements Command {
  private originalParentId: string | null = null;

  constructor(
    private document: SvgDocument,
    private gid: string,
    private shapeId: string
  ) {}

  execute(): string {
    const shape = this.document.findById(this.shapeId);
    if (!shape) {
      throw new Error(`no such shape: ${this.shapeId}`);
    }

    this.originalParentId = shape.parent?.id ?? null;
    this.document.moveShapeToContainer(this.shapeId, this.gid);

    return `${shape.getShapeType()}#${this.shapeId} added to g#${this.gid}`;
  }

  undo(): string {
    if (this.originalParentId) {
      this.document.moveShapeToContainer(this.shapeId, this.originalParentId);
    } else {
      this.document.moveShapeToRoot(this.shapeId);
    }

    const shape = this.document.findById(this.shapeId);
    return `${shape?.getShapeType()}#${this.shapeId} moved back`;
  }
}
