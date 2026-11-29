import { Command } from './Command';
import { SvgDocument } from '../document/SvgDocument';

/**
 * BackCommand — 调整 z-order 到同级最后
 * execute: sendToBack
 * undo: 恢复原索引位置
 */
export class BackCommand implements Command {
  private originalIndex: number = -1;

  constructor(
    private document: SvgDocument,
    private id: string
  ) {}

  execute(): string {
    const shape = this.document.findById(this.id);
    if (!shape) {
      throw new Error(`no such shape: ${this.id}`);
    }

    this.originalIndex = this.document.getShapeIndex(this.id);
    this.document.sendToBack(this.id);

    return `${shape.getShapeType()}#${this.id} sent to back`;
  }

  undo(): string {
    this.document.moveToIndex(this.id, this.originalIndex);
    return `${this.document.findById(this.id)?.getShapeType()}#${this.id} restored position`;
  }
}
