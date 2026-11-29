import { Command } from './Command';
import { SvgDocument } from '../document/SvgDocument';

/**
 * ScaleCommand — 等比缩放
 * factor 同乘到图形的全部几何属性，容器递归传播
 * undo: scale(1/factor)
 */
export class ScaleCommand implements Command {
  constructor(
    private document: SvgDocument,
    private id: string,
    private factor: number
  ) {
    if (factor <= 0) {
      throw new Error('scale factor must be positive');
    }
  }

  execute(): string {
    const shape = this.document.findById(this.id);
    if (!shape) {
      throw new Error(`no such shape: ${this.id}`);
    }

    shape.scale(this.factor);
    return `${shape.getShapeType()}#${this.id} scaled by ${this.factor}`;
  }

  undo(): string {
    const shape = this.document.findById(this.id);
    if (!shape) {
      throw new Error(`no such shape: ${this.id}`);
    }

    shape.scale(1 / this.factor);
    return `${shape.getShapeType()}#${this.id} scaled back by ${1 / this.factor}`;
  }
}
