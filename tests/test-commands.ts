/**
 * test-commands.ts — commands 模块测试
 * 运行: npx tsx tests/test-commands.ts
 */
import { CommandManager, CreateCommand, DeleteCommand, MoveCommand, ScaleCommand, SetCommand, GroupCommand, AddtoCommand, FrontCommand, BackCommand } from '../src/commands';
import { ShapeFactory } from '../src/factory';
import { SvgDocument } from '../src/document';
import { assert, assertEqual, assertThrows, moduleSummary } from './test-utils';

console.log('=== Commands Module Tests ===');

const factory = new ShapeFactory();
const doc = new SvgDocument();
const cm = new CommandManager();

// create
doc.init(800, 600);
cm.lockDocument(); // init locks
assertEqual(cm.executeEdit(new CreateCommand(factory, doc, 'rect', 'bg', ['0', '0', '800', '600', '#ffffff'])), 'rect#bg created', 'Command: create rect output');
assertEqual(cm.executeEdit(new CreateCommand(factory, doc, 'circle', 'c1', ['100', '100', '20', 'red'])), 'circle#c1 created', 'Command: create circle output');
assertEqual(cm.executeEdit(new CreateCommand(factory, doc, 'rect', 'box', ['200', '80', '60', '60', '#3366ff'])), 'rect#box created', 'Command: create rect output');

// group
assertEqual(cm.executeEdit(new GroupCommand(doc, 'markers', ['c1', 'box'])), 'g#markers created with 2 children', 'Command: group output');

// move + undo + redo
assertEqual(cm.executeEdit(new MoveCommand(doc, 'c1', 30, 0)), 'circle#c1 moved to (130,100)', 'Command: move output');
assertEqual(cm.undo(), 'circle#c1 moved back to (100,100)', 'Command: undo move output');
assertEqual(cm.redo(), 'circle#c1 moved to (130,100)', 'Command: redo move output');

// set + undo
cm.executeEdit(new CreateCommand(factory, doc, 'text', 'title', ['20', '40', 'My Diagram']));
assertEqual(cm.executeEdit(new SetCommand(doc, 'title', 'text', 'My Diagram v2')), 'text#title updated: text="My Diagram v2"', 'Command: set output');
assertEqual(cm.undo(), 'text#title updated: text="My Diagram"', 'Command: undo set restores old value');

// group circular reference
assertThrows(() => cm.executeEdit(new GroupCommand(doc, 'bad', ['c1', 'markers'])), 'cannot group a container into its own descendant', 'Command: group circular ref throws');

// delete + undo (restored into container)
assertEqual(cm.executeEdit(new DeleteCommand(doc, 'box')), 'rect#box deleted', 'Command: delete output');
assertEqual(cm.undo(), 'rect#box restored into g#markers', 'Command: undo delete restores to original parent');

// save locks undo
cm.lockDocument();
assertThrows(() => cm.undo(), 'undo not allowed after io command', 'Command: undo locked after document command');

// edit unlocks
cm.executeEdit(new CreateCommand(factory, doc, 'rect', 'r2', ['10', '10', '20', '20']));
assert(cm.undo() !== undefined, 'Command: edit unlocks undo');

// scale + undo (precision)
doc.init(800, 600);
cm.lockDocument();
cm.executeEdit(new CreateCommand(factory, doc, 'rect', 'r1', ['10', '20', '100', '50', '#eee']));
cm.executeEdit(new ScaleCommand(doc, 'r1', 2));
assert(doc.findById('r1')?.getTreeLabel().includes('x=20 y=40 w=200 h=100'), 'Command: scale doubles geometry');
cm.undo();
assert(doc.findById('r1')?.getTreeLabel().includes('x=10 y=20 w=100 h=50'), 'Command: undo scale restores exact values');

// scale non-positive
assertThrows(() => new ScaleCommand(doc, 'r1', -1), 'scale factor must be positive', 'Command: scale negative throws');
assertThrows(() => new ScaleCommand(doc, 'r1', 0), 'scale factor must be positive', 'Command: scale zero throws');

// front / back + undo
doc.init(400, 300);
cm.lockDocument();
cm.executeEdit(new CreateCommand(factory, doc, 'rect', 'a', ['0', '0', '10', '10']));
cm.executeEdit(new CreateCommand(factory, doc, 'rect', 'b', ['0', '0', '10', '10']));
cm.executeEdit(new CreateCommand(factory, doc, 'rect', 'c', ['0', '0', '10', '10']));

cm.executeEdit(new FrontCommand(doc, 'a'));
assert(doc.getRootChildren()[2].id === 'a', 'Command: front moves shape to end');
cm.undo();
assert(doc.getRootChildren()[0].id === 'a', 'Command: undo front restores position');

cm.executeEdit(new BackCommand(doc, 'c'));
assert(doc.getRootChildren()[0].id === 'c', 'Command: back moves shape to start');
cm.undo();
assert(doc.getRootChildren()[2].id === 'c', 'Command: undo back restores position');

// addto + undo
doc.init(800, 600);
cm.lockDocument();
cm.executeEdit(new CreateCommand(factory, doc, 'g', 'g1', []));
cm.executeEdit(new CreateCommand(factory, doc, 'rect', 'r1', ['10', '20', '100', '50']));
assertEqual(cm.executeEdit(new AddtoCommand(doc, 'g1', 'r1')), 'rect#r1 added to g#g1', 'Command: addto output');
assert(doc.findById('r1')?.parent?.id === 'g1', 'Command: addto moves shape to container');
cm.undo();
assert(doc.findById('r1')?.parent === null, 'Command: undo addto moves shape back to root');

moduleSummary('Commands');
