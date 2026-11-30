/**
 * test-factory.ts — factory 模块测试
 * 运行: npx tsx tests/test-factory.ts
 */
import { ShapeFactory } from '../src/factory';
import { RectShape, CircleShape, GroupShape } from '../src/shapes';
import { assert, assertEqual, assertThrows, moduleSummary } from './test-utils';

console.log('=== Factory Module Tests ===');

const factory = new ShapeFactory();

// 创建每种类型
const rect = factory.create('rect', 'r1', ['10', '20', '100', '50', '#eee']);
assert(rect instanceof RectShape, 'Factory: create rect returns RectShape');
assertEqual(rect.toSVG(), '<rect id="r1" x="10" y="20" width="100" height="50" fill="#eee"/>', 'Factory: rect SVG output');

const circle = factory.create('circle', 'c1', ['100', '100', '20', 'red']);
assertEqual(circle.toSVG(), '<circle id="c1" cx="100" cy="100" r="20" fill="red"/>', 'Factory: circle SVG output');

const ellipse = factory.create('ellipse', 'e1', ['1', '2', '3', '4']);
assertEqual(ellipse.toSVG(), '<ellipse id="e1" cx="1" cy="2" rx="3" ry="4"/>', 'Factory: ellipse SVG output');

const line = factory.create('line', 'l1', ['150', '100', '250', '100', 'black']);
assert(line.toSVG().includes('stroke="black"'), 'Factory: line with stroke');

const text = factory.create('text', 't1', ['20', '40', 'My Diagram']);
assertEqual(text.toSVG(), '<text id="t1" x="20" y="40">My Diagram</text>', 'Factory: text SVG output');

const group = factory.create('g', 'g1', []);
assert(group instanceof GroupShape, 'Factory: create g returns GroupShape');
assertEqual(group.toSVG(), '<g id="g1"/>', 'Factory: empty group SVG');

// 可选 fill/stroke 省略
const rectNoFill = factory.create('rect', 'r2', ['0', '0', '800', '600']);
assert(!rectNoFill.toSVG().includes('fill'), 'Factory: optional fill omitted in SVG');

const lineNoStroke = factory.create('line', 'l2', ['0', '0', '100', '100']);
assert(!lineNoStroke.toSVG().includes('stroke'), 'Factory: optional stroke omitted in SVG');

// 未知类型
assertThrows(() => factory.create('hexagon', 'h1', []), 'unknown shape type', 'Factory: unknown type throws');
assertThrows(() => factory.create('box', 'b1', ['10', '20', '100', '50', 'title']), 'unknown shape type', 'Factory: box not registered (plugin stage)');

// hasType
assert(factory.hasType('rect'), 'Factory: hasType returns true for rect');
assert(!factory.hasType('box'), 'Factory: hasType returns false for box');

// 插件注册
factory.register('custom', (id, _params) => new RectShape(id, 0, 0, 100, 100, 'blue'));
assert(factory.hasType('custom'), 'Factory: registered custom type available');
assert(factory.create('custom', 'x1', []).toSVG().includes('fill="blue"'), 'Factory: custom type creates correct shape');

// 参数不足
assertThrows(() => factory.create('rect', 'r3', ['10', '20']), 'requires', 'Factory: insufficient params throws');

moduleSummary('Factory');
