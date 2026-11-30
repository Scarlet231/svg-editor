/**
 * test-cli.ts — cli 模块端到端测试
 * 运行: npx tsx tests/test-cli.ts
 *
 * 通过 Repl.processLine() 模拟用户输入，验证命令解析、分发、输出格式。
 */
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { Repl } from '../src/cli/Repl';
import { assert, assertEqual, assertThrows, moduleSummary } from './test-utils';

console.log('=== CLI End-to-End Tests ===');

const CLI_SAVE = path.join(os.tmpdir(), 'svg-cli-test.svg');

// 辅助：创建一个新的 Repl 实例
function newRepl(): Repl {
  return new Repl();
}

// 辅助：执行命令序列，返回输出数组
function runSequence(repl: Repl, commands: string[]): string[] {
  return commands.map(cmd => {
    const result = repl.processLine(cmd);
    return result ?? '';
  });
}

// ---- Test 1: 作业第 6 节完整 transcript ----
console.log('\n  [Section 6 transcript]');
const repl1 = newRepl();
const cmds1 = [
  'init 800 600',
  'create rect bg 0 0 800 600 #ffffff',
  'create text title 20 40 "My Diagram"',
  'create circle c1 100 100 20 red',
  'create rect box 200 80 60 60 #3366ff',
  'group markers c1 box',
  'tree',
  'move c1 30 0',
  'undo',
  'redo',
];
const out1 = runSequence(repl1, cmds1);

assertEqual(out1[0], 'canvas 800x600 created', 'CLI: init output');
assertEqual(out1[1], 'rect#bg created', 'CLI: create rect output');
assertEqual(out1[2], 'text#title created', 'CLI: create text output');
assertEqual(out1[3], 'circle#c1 created', 'CLI: create circle output');
assertEqual(out1[4], 'rect#box created', 'CLI: create rect output');
assertEqual(out1[5], 'g#markers created with 2 children', 'CLI: group output');
assertEqual(out1[8], 'circle#c1 moved back to (100,100)', 'CLI: undo move output');
assertEqual(out1[9], 'circle#c1 moved to (130,100)', 'CLI: redo move output');

// tree output
const expectedTree = `svg (800x600)
├── rect#bg  x=0 y=0 w=800 h=600 fill=#ffffff
├── text#title  (20,40) "My Diagram"
└── g#markers
    ├── circle#c1  cx=100 cy=100 r=20 fill=red
    └── rect#box  x=200 y=80 w=60 h=60 fill=#3366ff`;
assertEqual(out1[6], expectedTree, 'CLI: tree matches assignment format');

// ---- Test 2: 作业 6.1 两节点流程图 ----
console.log('\n  [Section 6.1 two-node flowchart]');
const repl2 = newRepl();
const out2 = runSequence(repl2, [
  'init 800 600',
  'create g flowchart',
  'create g node1 in flowchart',
  'create rect start 120 100 160 60 #4a90d9 in node1',
  'create text start-label 155 135 "开始" in node1',
  'create g node2 in flowchart',
  'create rect process 520 100 160 60 #f5a623 in node2',
  'create text process-label 545 135 "处理数据" in node2',
  'create line arrow1 280 130 520 130 black in flowchart',
  'tree',
]);

assertEqual(out2[1], 'g#flowchart created', 'CLI: create g at root');
assertEqual(out2[2], 'g#node1 created in g#flowchart', 'CLI: create g in container');
assertEqual(out2[3], 'rect#start created in g#node1', 'CLI: create rect in container');
assertEqual(out2[4], 'text#start-label created in g#node1', 'CLI: create text in container');

const expectedFlowTree = `svg (800x600)
└── g#flowchart
    ├── g#node1
    │   ├── rect#start  x=120 y=100 w=160 h=60 fill=#4a90d9
    │   └── text#start-label  (155,135) "开始"
    ├── g#node2
    │   ├── rect#process  x=520 y=100 w=160 h=60 fill=#f5a623
    │   └── text#process-label  (545,135) "处理数据"
    └── line#arrow1  (280,130) -> (520,130) stroke=black`;
assertEqual(out2[9], expectedFlowTree, 'CLI: flowchart tree matches assignment 6.1');

// 容器 move
assertEqual(repl2.processLine('move node2 0 100'), 'g#node2 moved by (0,100)', 'CLI: move container output format');
assertEqual(repl2.processLine('undo'), 'g#node2 moved back by (0,-100)', 'CLI: undo move container output format');

// ---- Test 3: 边界情况 ----
console.log('\n  [Boundary cases]');
const repl3 = newRepl();

// 未 init 就执行命令
assertThrows(() => repl3.processLine('create rect r1 10 20 100 50'), 'no document', 'CLI: no document error');

// init 后测试各种错误
repl3.processLine('init 800 600');
repl3.processLine('create rect r1 10 20 100 50');

// id 已存在
assertThrows(() => repl3.processLine('create rect r1 10 20 100 50'), 'id already exists', 'CLI: duplicate id error');

// 未知图形类型
assertThrows(() => repl3.processLine('create hexagon h1'), 'unknown shape type', 'CLI: unknown shape type error');

// id 不存在
assertThrows(() => repl3.processLine('move r9 10 20'), 'no such shape', 'CLI: no such shape error');

// scale 非正数
assertThrows(() => repl3.processLine('scale r1 -1'), 'scale factor must be positive', 'CLI: scale negative error');

// 未知属性
assertThrows(() => repl3.processLine('set r1 unknownattr value'), 'unknown attribute', 'CLI: unknown attribute error');

// ungroup 叶子图形
assertThrows(() => repl3.processLine('ungroup r1'), 'not a container', 'CLI: ungroup non-container error');

// 未知命令
assertThrows(() => repl3.processLine('unknowncmd'), 'unknown command', 'CLI: unknown command error');

// save 后 undo 锁定
repl3.processLine(`save ${CLI_SAVE}`);
assertThrows(() => repl3.processLine('undo'), 'undo not allowed after io command', 'CLI: undo locked after save');

// canvas 显示
assertEqual(repl3.processLine('canvas') ?? '', '800x600', 'CLI: canvas display output');

// # 注释跳过
assert(repl3.processLine('# this is a comment') === null, 'CLI: comment returns null');

// 空行跳过
assert(repl3.processLine('') === null, 'CLI: empty line returns null');

// help 显示
const helpOutput = repl3.processLine('help') ?? '';
assert(helpOutput.includes('create'), 'CLI: help includes create');
assert(helpOutput.includes('undo'), 'CLI: help includes undo');

// 清理
try { fs.unlinkSync(CLI_SAVE); } catch {}

moduleSummary('CLI');
