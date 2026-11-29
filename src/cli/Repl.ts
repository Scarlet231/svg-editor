import * as readline from 'readline';
import { CommandParser } from './CommandParser';
import { CommandDispatcher, CommandContext } from './CommandDispatcher';

/**
 * Repl — 交互式命令行循环
 *
 * 职责：
 * - 逐行读取用户输入
 * - 调用 CommandParser 解析
 * - 检查文档就绪状态
 * - 调用 CommandDispatcher 分发
 * - 捕获异常并格式化错误输出（统一前缀 error:）
 */
export class Repl {
  private parser = new CommandParser();
  private dispatcher = new CommandDispatcher();
  private ctx = new CommandContext();

  /**
   * 启动 REPL
   */
  start(): void {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      prompt: 'svg> '
    });

    console.log("svg-editor 0.1 — type 'help' for commands");
    rl.prompt();

    rl.on('line', (line: string) => {
      try {
        const output = this.processLine(line);
        if (output) {
          console.log(output);
        }
      } catch (e) {
        console.log(`error: ${(e as Error).message}`);
      }
      rl.prompt();
    });

    rl.on('close', () => {
      console.log('bye');
      process.exit(0);
    });
  }

  /**
   * 处理一行输入（可被测试调用）
   * @returns 输出字符串，或 null（空行/注释）
   */
  processLine(line: string): string | null {
    const parsed = this.parser.parse(line);
    if (!parsed) {
      return null;
    }

    // 文档就绪检查：init/read/help 不需要前置文档
    const noDocRequired = ['init', 'read', 'help'];
    if (!this.ctx.documentReady && !noDocRequired.includes(parsed.command)) {
      throw new Error("no document. use 'init' or 'read' first");
    }

    return this.dispatcher.dispatch(
      parsed.command,
      parsed.args,
      parsed.containerId,
      this.ctx
    );
  }
}
