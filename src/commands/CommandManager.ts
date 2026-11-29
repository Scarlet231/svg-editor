import { Command } from './Command';

/**
 * CommandManager — undo/redo 栈管理
 *
 * 维护两个栈（undo 和 redo）和一个锁定标志。
 * - 编辑命令通过 executeEdit 执行：压入 undo 栈，清空 redo 栈，解锁
 * - 文档命令通过 executeDocument 执行：清空两个栈，上锁
 * - undo: 从 undo 栈弹出，调用 undo()，压入 redo 栈
 * - redo: 从 redo 栈弹出，调用 execute()，压入 undo 栈
 * - 锁定状态下 undo/redo 报错
 */
export class CommandManager {
  private undoStack: Command[] = [];
  private redoStack: Command[] = [];
  private locked = false;

  /** 执行编辑命令（create/move/delete/scale/set/group/ungroup/addto/front/back） */
  executeEdit(command: Command): string {
    const result = command.execute();
    this.undoStack.push(command);
    this.redoStack = [];
    this.locked = false;
    return result;
  }

  /** 执行文档命令（init/read/save/canvas），清空历史并上锁 */
  executeDocument(command: Command): string {
    const result = command.execute();
    this.locked = true;
    this.undoStack = [];
    this.redoStack = [];
    return result;
  }

  /** 撤销上一次编辑命令 */
  undo(): string {
    if (this.locked) {
      throw new Error('undo not allowed after io command');
    }
    if (this.undoStack.length === 0) {
      throw new Error('nothing to undo');
    }
    const command = this.undoStack.pop()!;
    const result = command.undo();
    this.redoStack.push(command);
    return result;
  }

  /** 重做被撤销的命令 */
  redo(): string {
    if (this.locked) {
      throw new Error('redo not allowed after io command');
    }
    if (this.redoStack.length === 0) {
      throw new Error('nothing to redo');
    }
    const command = this.redoStack.pop()!;
    const result = command.execute();
    this.undoStack.push(command);
    return result;
  }

  /** 文档命令后锁定 undo/redo（清空栈 + 上锁），不执行任何 Command */
  lockDocument(): void {
    this.locked = true;
    this.undoStack = [];
    this.redoStack = [];
  }

  isLocked(): boolean {
    return this.locked;
  }

  canUndo(): boolean {
    return !this.locked && this.undoStack.length > 0;
  }

  canRedo(): boolean {
    return !this.locked && this.redoStack.length > 0;
  }
}
