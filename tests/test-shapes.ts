/**
 * test-shapes.ts — shapes 模块测试
 * 运行: npx tsx tests/test-shapes.ts
 */
import { RectShape, CircleShape, EllipseShape, LineShape, TextShape, GroupShape, Shape } from '../src/shapes';
import { assert, assertEqual, assertThrows, moduleSummary } from './test-utils';

console.log('=== Shapes Module Tests ===');

// RectShape
const rect = new RectShape('r1', 10, 20, 100, 50, '#eee');
assertEqual(rect.toSVG(), '<rect id="r1" x="10" y="20" width="100" height="50" fill="#eee"/>', 'RectShape: toSVG');

rect.move(5, 5);
assert(rect.x === 15 && rect.y === 25, 'RectShape: move updates coordinates');
// (x is private, verify via getPositionLabel)
assertEqual(rect.getPositionLabel(), '(15,25)', 'RectShape: getPositionLabel after move');

rect.scale(2);
assertEqual(rect.getTreeLabel(), 'x=30 y=50 w=200 h=100 fill=#eee', 'RectShape: scale multiplies all geometry');

// CircleShape
const circle = new CircleShape('c1', 100, 100, 20, 'red');
const oldVal = circle.set('cx', '200');
assertEqual(oldVal, '100', 'CircleShape: set returns old value');
assertEqual(circle.getTreeLabel(), 'cx=200 cy=100 r=20 fill=red', 'CircleShape: set updates attribute');

assertThrows(() => circle.set('width', '50'), 'unknown attribute', 'CircleShape: set rejects unknown attribute');

// EllipseShape
const ellipse = new EllipseShape('e1', 1, 2, 3, 4);
assertEqual(ellipse.toSVG(), '<ellipse id="e1" cx="1" cy="2" rx="3" ry="4"/>', 'EllipseShape: toSVG without fill');

// LineShape
const line = new LineShape('l1', 150, 100, 250, 100, 'black');
assertEqual(line.getTreeLabel(), '(150,100) -> (250,100) stroke=black', 'LineShape: tree label format');

// TextShape
const text = new TextShape('t1', 20, 40, 'My Diagram');
const oldText = text.set('text', 'My Diagram v2');
assertEqual(oldText, 'My Diagram', 'TextShape: set text returns old content');
assertEqual(text.getTreeLabel(), '(20,40) "My Diagram v2"', 'TextShape: tree label after set');

// GroupShape — Composite 递归操作
const flow = new GroupShape('flow');
const node1 = new GroupShape('node1');
const startRect = new RectShape('start', 120, 100, 160, 60, '#4a90d9');
const startLabel = new TextShape('start-label', 155, 135, '开始');
node1.addChild(startRect);
node1.addChild(startLabel);
flow.addChild(node1);

const arrow = new LineShape('arrow1', 280, 130, 520, 130, 'black');
flow.addChild(arrow);

const node2 = new GroupShape('node2');
const procRect = new RectShape('process', 520, 100, 160, 60, '#f5a623');
node2.addChild(procRect);
flow.addChild(node2);

// 容器 move：子图形随行
node2.move(0, 100);
assertEqual(procRect.getPositionLabel(), '(520,200)', 'GroupShape: recursive move propagates to children');

// 容器 scale：所有子孙几何属性缩放
flow.scale(0.5);
assertEqual(startRect.getTreeLabel(), 'x=60 y=50 w=80 h=30 fill=#4a90d9', 'GroupShape: recursive scale propagates');
assertEqual(arrow.getTreeLabel(), '(140,65) -> (260,65) stroke=black', 'GroupShape: scale propagates to line');

// isContainer
assert(!rect.isContainer(), 'RectShape: isContainer returns false');
assert(flow.isContainer(), 'GroupShape: isContainer returns true');

// unset
circle.set('fill', 'blue');
assert(circle.getTreeLabel().includes('fill=blue'), 'CircleShape: set fill works');
circle.unset('fill');
assert(!circle.getTreeLabel().includes('fill='), 'CircleShape: unset removes fill');

moduleSummary('Shapes');
