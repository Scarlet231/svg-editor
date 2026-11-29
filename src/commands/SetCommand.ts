import { Command } from './Command';
import { SvgDocument } from '../document/SvgDocument';

/**
 * SetCommand — 设置属性
 * execute: shape.set(attr, value)，存储旧值
 * undo: 恢复旧值（旧值为 undefined 时 unset）
 */
export class SetCommand implements Command {
  private oldValue: string | undefined;

  constructor(
    private document: SvgDocument,
    private id: string,
    private attr: string,
    private value: string
  ) {}

  execute(): string {
    const shape = this.document.findById(this.id);
    if (!shape) {
      throw new Error(`no such shape: ${this.id}`);
    }

    this.oldValue = shape.set(this.attr, this.value);
    return `${shape.getShapeType()}#${this.id} updated: ${this.attr}="${this.value}"`;
  }

  undo(): string {
    const shape = this.document.findById(this.id);
    if (!shape) {
      throw new Error(`no such shape: ${this.id}`);
    }

    if (this.oldValue === undefined) {
      shape.unset(this.attr);
      return `${shape.getShapeType()}#${this.id} updated: ${this.attr}=(unset)`;
    }
    shape.set(this.attr, this.oldValue);
    return `${shape.getShapeType()}#${this.id} updated: ${this.attr}="${this.oldValue}"`;
  }
}
