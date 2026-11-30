/**
 * test-document.ts — document 模块测试
 * 运行: npx tsx tests/test-document.ts
 */
import { SvgDocument } from '../src/document';
import { RectShape, CircleShape, TextShape, GroupShape } from '../src/shapes';
import { assert, assertEqual, assertThrows, moduleSummary } from './test-utils';

console.log('=== Document Module Tests ===');

const doc = new SvgDocument();

// init + addShape
doc.init(800, 600);
doc.addShape(new RectShape('bg', 0, 0, 800, 600, '#ffffff'));
doc.addShape(new TextShape('title', 20, 40, 'My Diagram'));
doc.addShape(new CircleShape('c1', 100, 100, 20, 'red'));
doc.addShape(new RectShape('box', 200, 80, 60, 60, '#3366ff'));
assert(doc.getElementCount() === 4, 'Document: element count after init+addShape');

// tree display
const expectedTree = `svg (800x600)
├── rect#bg  x=0 y=0 w=800 h=600 fill=#ffffff
├── text#title  (20,40) "My Diagram"
├── circle#c1  cx=100 cy=100 r=20 fill=red
└── rect#box  x=200 y=80 w=60 h=60 fill=#3366ff`;
assertEqual(doc.getTreeString(), expectedTree, 'Document: tree display format');

// group
doc.groupShapes('markers', ['c1', 'box']);
assertEqual(doc.getTreeString(), `svg (800x600)
├── rect#bg  x=0 y=0 w=800 h=600 fill=#ffffff
├── text#title  (20,40) "My Diagram"
└── g#markers
    ├── circle#c1  cx=100 cy=100 r=20 fill=red
    └── rect#box  x=200 y=80 w=60 h=60 fill=#3366ff`, 'Document: group moves shapes into container');

// show
assertEqual(doc.getShowString('c1'), `circle#c1  parent=g#markers
  cx=100 cy=100 r=20
  fill=red`, 'Document: show format with parent info');

// group circular reference
assertThrows(() => doc.groupShapes('bad', ['c1', 'markers']), 'cannot group a container into its own descendant', 'Document: group circular ref detected');

// addShape with container (in clause)
doc.addShape(new GroupShape('node1'));
doc.addShape(new RectShape('start', 120, 100, 160, 60, '#4a90d9'), 'node1');
doc.addShape(new TextShape('label', 155, 135, '开始'), 'node1');
assert(doc.findById('start')?.parent?.id === 'node1', 'Document: addShape with container sets parent');

// addShape errors
assertThrows(() => doc.addShape(new RectShape('bg', 0, 0, 10, 10)), 'id already exists', 'Document: duplicate id throws');
assertThrows(() => doc.addShape(new RectShape('r3', 0, 0, 10, 10), 'nonexistent'), 'no such container', 'Document: addShape to nonexistent container throws');
assertThrows(() => doc.addShape(new RectShape('r4', 0, 0, 10, 10), 'start'), 'not a container', 'Document: addShape to non-container throws');

// moveShapeToContainer
doc.moveShapeToContainer('title', 'node1');
assert(doc.findById('title')?.parent?.id === 'node1', 'Document: moveShapeToContainer changes parent');

// ungroup root container (should fail)
assertThrows(() => doc.ungroup('markers'), 'cannot ungroup top-level container', 'Document: ungroup root container throws');

// ungroup nested container
doc.moveShapeToContainer('markers', 'node1'); // make markers nested
const children = doc.ungroup('markers');
assert(children.length === 2, 'Document: ungroup returns children');
assert(!doc.hasId('markers'), 'Document: ungroup removes container from index');
assert(doc.findById('c1')?.parent?.id === 'node1', 'Document: ungroup promotes children to parent');

// front / back
doc.bringToFront('bg');
const rootAfterFront = doc.getRootChildren().map(s => s.id);
assert(rootAfterFront[rootAfterFront.length - 1] === 'bg', 'Document: bringToFront moves to end');

doc.sendToBack('bg');
const rootAfterBack = doc.getRootChildren().map(s => s.id);
assert(rootAfterBack[0] === 'bg', 'Document: sendToBack moves to start');

// toSVG
const svg = doc.toSVG();
assert(svg.startsWith('<?xml version="1.0"'), 'Document: toSVG starts with XML declaration');
assert(svg.includes('<svg xmlns="http://www.w3.org/2000/svg"'), 'Document: toSVG has svg root element');

// delete with subtree
doc.addShape(new GroupShape('g1'));
doc.addShape(new RectShape('r1', 0, 0, 10, 10), 'g1');
doc.addShape(new CircleShape('c2', 5, 5, 2), 'g1');
const beforeCount = doc.getElementCount();
doc.removeShape('g1');
assert(doc.getElementCount() === beforeCount - 3, 'Document: delete removes container and all descendants');
assert(!doc.hasId('c2'), 'Document: delete removes descendant ids from index');

moduleSummary('Document');
