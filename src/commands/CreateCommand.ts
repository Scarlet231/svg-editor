import { Command } from './Command';
import { ShapeFactory } from '../factory/ShapeFactory';
import { SvgDocument } from '../document/SvgDocument';
import { Shape } from '../shapes';

/**
 * CreateCommand — 创建图形
 * execute: 通过工厂创建图形并添加到文档
 * undo: 从文档移除图形（保留对象供 redo）
 */
export class CreateCommand implements Command {
  private shape: Shape | null = null;
  private containerId: string | undefined;

  constructor(
    private factory: ShapeFactory,
    private document: SvgDocument,
    private type: string,
    private id: string,
    private params: string[],
    containerId?: string
  ) {
    this.containerId = containerId;
  }

  execute(): string {
    if (this.shape) {
      // Redo: 重新添加已存储的 shape
      this.document.addShape(this.shape, this.containerId);
    } else {
      // 首次执行：通过工厂创建
      this.shape = this.factory.create(this.type, this.id, this.params);
      this.document.addShape(this.shape, this.containerId);
    }

    const containerStr = this.containerId ? ` in g#${this.containerId}` : '';
    return `${this.shape.getShapeType()}#${this.shape.id} created${containerStr}`;
  }

  undo(): string {
    if (!this.shape) throw new Error('nothing to undo');
    this.document.removeShape(this.id);
    return `${this.shape.getShapeType()}#${this.id} deleted`;
  }
}
