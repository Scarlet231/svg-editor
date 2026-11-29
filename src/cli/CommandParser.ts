/**
 * ParsedCommand — 解析后的命令结构
 */
export interface ParsedCommand {
  command: string;
  args: string[];
  containerId?: string;
}

/**
 * CommandParser — 命令行解析器
 *
 * 职责：
 * - 跳过空行和 # 注释
 * - 分词（支持双引号包裹的带空格参数）
 * - 提取 `in <containerId>` 子句（仅 create 命令）
 */
export class CommandParser {
  /**
   * 解析一行输入
   * @returns ParsedCommand 或 null（空行/注释）
   */
  parse(line: string): ParsedCommand | null {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      return null;
    }

    const tokens = this.tokenize(trimmed);
    if (tokens.length === 0) {
      return null;
    }

    const command = tokens[0];
    let args = tokens.slice(1);

    // 提取 `in <containerId>` 子句（仅 create 命令）
    let containerId: string | undefined;
    if (command === 'create' && args.length >= 2) {
      const lastIdx = args.length - 1;
      if (args[lastIdx - 1] === 'in') {
        containerId = args[lastIdx];
        args = args.slice(0, lastIdx - 1);
      }
    }

    return { command, args, containerId };
  }

  /**
   * 分词：按空格拆分，双引号内的空格保留
   * 例: create text t1 20 40 "My Diagram" → ["create", "text", "t1", "20", "40", "My Diagram"]
   */
  private tokenize(line: string): string[] {
    const tokens: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const ch = line[i];

      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ' ' && !inQuotes) {
        if (current) {
          tokens.push(current);
          current = '';
        }
      } else {
        current += ch;
      }
    }

    if (current) {
      tokens.push(current);
    }

    return tokens;
  }
}
