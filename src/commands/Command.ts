/**
 * Command — 命令接口（Command 模式的核心）
 *
 * 每条编辑命令封装为一个对象，自带 execute() 和 undo()。
 * CommandManager 通过两个栈管理 undo/redo。
 */
export interface Command {
  /** 执行命令，返回结果摘要供 CLI 输出 */
  execute(): string;
  /** 撤销命令，返回撤销摘要供 CLI 输出 */
  undo(): string;
}
