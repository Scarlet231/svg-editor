import { Command } from './Command';
import { SvgDocument } from '../document/SvgDocument';
import { Shape } from '../shapes';

/**
 * DeleteCommand — 删除图形（容器则连同子孙）
 * execute: 从文档移除图形，存储对象和原父级信息
 * undo: 将图形重新添加到原父级
 */
export class DeleteCommand implements Command {
  private shape: Shape | null = null;
  private originalParentId: string | null = null;

  constructor(
    private document: SvgDocument,
    private id: string
  ) {}

  execute(): string {
    const shape = this.document.findById(this.id);
    if (!shape) {
      throw new Error(`no such shape: ${this.id}`);
    }

    this.originalParentId = shape.parent?.id ?? null;
    this.shape = this.document.removeShape(this.id);
    return `${this.shape.getShapeType()}#${this.id} deleted`;
  }

  undo(): string {
    if (!this.shape) throw new Error('nothing to undo');
    this.document.addShape(this.shape, this.originalParentId ?? undefined);

    const parentStr = this.originalParentId
      ? ` into ${this.shape.parent?.getShapeType()}#${this.originalParentId}`
      : '';
    return `${this.shape.getShapeType()}#${this.id} restored${parentStr}`;
  }
}
