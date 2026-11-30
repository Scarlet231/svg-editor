/**
 * test-utils.ts — 测试断言工具
 *
 * 提供 assert / assertEqual / assertThrows 三个断言函数，
 * 以及模块级统计和全局汇总。
 */

let modulePassed = 0;
let moduleFailed = 0;
let totalPassed = 0;
let totalFailed = 0;
let failedDetails: string[] = [];

/** 重置当前模块计数 */
export function resetModule(): void {
  modulePassed = 0;
  moduleFailed = 0;
}

/** 断言条件为真 */
export function assert(condition: boolean, name: string): void {
  if (condition) {
    console.log(`  ✓ ${name}`);
    modulePassed++;
    totalPassed++;
  } else {
    console.log(`  ✗ ${name}`);
    moduleFailed++;
    totalFailed++;
    failedDetails.push(name);
  }
}

/** 断言两个字符串相等 */
export function assertEqual(actual: string, expected: string, name: string): void {
  if (actual === expected) {
    console.log(`  ✓ ${name}`);
    modulePassed++;
    totalPassed++;
  } else {
    console.log(`  ✗ ${name}`);
    console.log(`    expected: ${expected}`);
    console.log(`    actual:   ${actual}`);
    moduleFailed++;
    totalFailed++;
    failedDetails.push(name);
  }
}

/** 断言函数抛出异常且消息包含指定文本 */
export function assertThrows(fn: () => void, errorContains: string, name: string): void {
  try {
    fn();
    console.log(`  ✗ ${name} (expected error but none thrown)`);
    moduleFailed++;
    totalFailed++;
    failedDetails.push(name);
  } catch (e: any) {
    if (e.message.includes(errorContains)) {
      console.log(`  ✓ ${name}`);
      modulePassed++;
      totalPassed++;
    } else {
      console.log(`  ✗ ${name} (wrong error: ${e.message})`);
      moduleFailed++;
      totalFailed++;
      failedDetails.push(name);
    }
  }
}

/** 打印模块摘要 */
export function moduleSummary(moduleName: string): void {
  const total = modulePassed + moduleFailed;
  console.log(`\n  ${moduleName}: ${modulePassed}/${total} passed`);
  resetModule();
}

/** 打印全局摘要 */
export function globalSummary(): void {
  const total = totalPassed + totalFailed;
  console.log('\n=== Global Summary ===');
  console.log(`Total: ${totalPassed}/${total} passed, ${totalFailed} failed`);
  if (failedDetails.length > 0) {
    console.log('\nFailed tests:');
    failedDetails.forEach(d => console.log(`  - ${d}`));
  }
}

/** 获取失败数（供 run-all 判断退出码） */
export function getFailedCount(): number {
  return totalFailed;
}
