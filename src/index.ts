import * as readline from 'readline';

// REPL 入口：逐行读取用户输入，解析并分发命令
// 当前阶段：只搭建骨架，命令分发将在 cli 模块完成后接入

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  prompt: 'svg> '
});

console.log("svg-editor 0.1 — type 'help' for commands");
rl.prompt();

rl.on('line', (line: string) => {
  const input = line.trim();

  // 跳过空行和注释行（# 开头）
  if (input === '' || input.startsWith('#')) {
    rl.prompt();
    return;
  }

  // 占位：后续接入 CommandParser + CommandDispatcher
  console.log(`(received: ${input})`);
  rl.prompt();
});

rl.on('close', () => {
  console.log('bye');
  process.exit(0);
});
