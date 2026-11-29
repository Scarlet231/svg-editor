import { Command } from './Command';
import { SvgDocument } from '../document/SvgDocument';

/**
 * FrontCommand — 调整 z-order 到同级最前
 * execute: bringToFront
 * undo: 恢复原索引位置
 */
export class FrontCommand implements Command {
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
    this.document.bringToFront(this.id);

    return `${shape.getShapeType()}#${this.id} brought to front`;
  }

  undo(): string {
    this.document.moveToIndex(this.id, this.originalIndex);
    return `${this.document.findById(this.id)?.getShapeType()}#${this.id} restored position`;
  }
}
