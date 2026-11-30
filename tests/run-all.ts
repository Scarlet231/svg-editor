/**
 * run-all.ts — 统一测试入口
 * 运行: npx tsx tests/run-all.ts  或  npm test
 *
 * 依次执行所有模块测试，最后输出全局汇总。
 * 退出码: 0 = 全部通过, 1 = 有失败
 */
import { globalSummary, getFailedCount } from './test-utils';

// 依次运行每个模块的测试
// 每个 test-*.ts 文件在 import 时即执行测试
console.log('╔══════════════════════════════════════╗');
console.log('║   SVG Editor — Full Test Suite      ║');
console.log('╚══════════════════════════════════════╝\n');

import './test-shapes';
console.log();
import './test-factory';
console.log();
import './test-document';
console.log();
import './test-io';
console.log();
import './test-commands';
console.log();
import './test-cli';

globalSummary();

const failed = getFailedCount();
if (failed > 0) {
  console.log(`\n❌ ${failed} test(s) failed.`);
  process.exit(1);
} else {
  console.log('\n✅ All tests passed!');
  process.exit(0);
}
