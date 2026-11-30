/**
 * test-io.ts — io 模块测试
 * 运行: npx tsx tests/test-io.ts
 */
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { SvgWriter } from '../src/io/SvgWriter';
import { SvgReader } from '../src/io/SvgReader';
import { SvgDocument } from '../src/document';
import { RectShape, CircleShape, TextShape, LineShape, GroupShape } from '../src/shapes';
import { assert, assertEqual, assertThrows, moduleSummary } from './test-utils';

console.log('=== IO Module Tests ===');

const TMP = path.join(os.tmpdir(), 'svg-editor-test');

// Save to file
const doc = new SvgDocument(800, 600);
doc.addShape(new RectShape('bg', 0, 0, 800, 600, '#ffffff'));
doc.addShape(new TextShape('title', 20, 40, 'My Diagram'));
doc.addShape(new CircleShape('c1', 100, 100, 20, 'red'));
doc.addShape(new RectShape('box', 200, 80, 60, 60, '#3366ff'));
doc.groupShapes('markers', ['c1', 'box']);

SvgWriter.write(doc, `${TMP}_save.svg`);
assert(fs.existsSync(`${TMP}_save.svg`), 'IO: save creates file');

// Read back (round-trip)
const { document: readDoc, warnings: w1 } = SvgReader.read(`${TMP}_save.svg`);
assert(w1.length === 0, 'IO: read back has no warnings (all ids present)');
assert(readDoc.getElementCount() === 5, 'IO: read back element count matches');
assertEqual(readDoc.getCanvasString(), '800x600', 'IO: read back canvas size matches');

// Round-trip tree consistency
assertEqual(readDoc.getTreeString(), doc.getTreeString(), 'IO: round-trip tree matches exactly');

// Read file with missing id (auto-assign + warning)
const otherSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
  <rect x="0" y="0" width="400" height="300" fill="#ffffff"/>
  <text id="t1" x="10" y="290">imported</text>
  <circle id="c1" cx="50" cy="50" r="10"/>
  <g id="g1">
    <rect id="r2" x="0" y="0" width="10" height="10"/>
    <circle id="c2" cx="5" cy="5" r="2"/>
  </g>
  <ellipse id="e1" cx="1" cy="2" rx="3" ry="4"/>
</svg>`;
fs.writeFileSync(`${TMP}_other.svg`, otherSvg);

const { document: otherDoc, warnings: w2 } = SvgReader.read(`${TMP}_other.svg`);
assert(w2.length === 1, 'IO: read with missing id produces 1 warning');
assert(w2[0].includes('assigned id rect1'), 'IO: warning message format correct');
assert(otherDoc.hasId('rect1'), 'IO: auto-assigned id rect1 exists');
assertEqual(otherDoc.getTreeString(), `svg (400x300)
├── rect#rect1  x=0 y=0 w=400 h=300 fill=#ffffff
├── text#t1  (10,290) "imported"
├── circle#c1  cx=50 cy=50 r=10
├── g#g1
│   ├── rect#r2  x=0 y=0 w=10 h=10
│   └── circle#c2  cx=5 cy=5 r=2
└── ellipse#e1  cx=1 cy=2 rx=3 ry=4`, 'IO: other.svg tree matches assignment spec');

// Read non-existent file
assertThrows(() => SvgReader.read(path.join(os.tmpdir(), 'svg-editor-nonexistent-file.svg')), 'cannot read file', 'IO: read non-existent file throws');

// Save empty document
const emptyDoc = new SvgDocument(100, 100);
SvgWriter.write(emptyDoc, `${TMP}_empty.svg`);
const { document: readEmpty } = SvgReader.read(`${TMP}_empty.svg`);
assert(readEmpty.getElementCount() === 0, 'IO: empty document round-trip');

// Clean up
fs.unlinkSync(`${TMP}_save.svg`);
fs.unlinkSync(`${TMP}_other.svg`);
fs.unlinkSync(`${TMP}_empty.svg`);

moduleSummary('IO');
