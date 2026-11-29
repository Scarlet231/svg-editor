import { Command } from './Command';
import { SvgDocument } from '../document/SvgDocument';

/**
 * MoveCommand — 平移图形（增量）
 * 叶子图形报绝对位置，容器报 delta
 * undo: 反向移动
 */
export class MoveCommand implements Command {
  constructor(
    private document: SvgDocument,
    private id: string,
    private dx: number,
    private dy: number
  ) {}

  execute(): string {
    const shape = this.document.findById(this.id);
    if (!shape) {
      throw new Error(`no such shape: ${this.id}`);
    }

    shape.move(this.dx, this.dy);

    if (shape.isContainer()) {
      return `${shape.getShapeType()}#${this.id} moved by (${this.dx},${this.dy})`;
    }
    return `${shape.getShapeType()}#${this.id} moved to ${shape.getPositionLabel()}`;
  }

  undo(): string {
    const shape = this.document.findById(this.id);
    if (!shape) {
      throw new Error(`no such shape: ${this.id}`);
    }

    shape.move(-this.dx, -this.dy);

    if (shape.isContainer()) {
      return `${shape.getShapeType()}#${this.id} moved back by (${-this.dx},${-this.dy})`;
    }
    return `${shape.getShapeType()}#${this.id} moved back to ${shape.getPositionLabel()}`;
  }
}
