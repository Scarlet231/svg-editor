import * as fs from 'fs';
import { SvgDocument } from '../document/SvgDocument';
import { Shape, RectShape, CircleShape, EllipseShape, LineShape, TextShape, GroupShape } from '../shapes';
import { SimpleXmlParser, XmlNode } from './SimpleXmlParser';

/**
 * SvgReader — 解析 SVG 文件并构建 SvgDocument
 *
 * 职责：
 * - 读取 SVG 文件内容
 * - 解析 XML 结构（使用 SimpleXmlParser）
 * - 将 XML 元素转换为 Shape 对象
 * - 缺 id 的元素自动分配（标签名+序号）并打印警告
 * - 返回 { document, warnings }
 */
export class SvgReader {
  private warnings: string[] = [];
  private usedIds: Set<string> = new Set();
  private idCounters: Map<string, number> = new Map();

  /**
   * 读取并解析 SVG 文件
   * @returns { document, warnings }
   * @throws cannot read file: X
   */
  static read(filePath: string): { document: SvgDocument; warnings: string[] } {
    let content: string;
    try {
      content = fs.readFileSync(filePath, 'utf-8');
    } catch (e) {
      throw new Error(`cannot read file: ${filePath}`);
    }

    const reader = new SvgReader();
    const document = reader.parseContent(content);
    document.setFilePath(filePath);
    return { document, warnings: reader.warnings };
  }

  private parseContent(content: string): SvgDocument {
    const parser = new SimpleXmlParser(content);
    const root = parser.parse();

    if (root.tagName !== 'svg') {
      throw new Error(`invalid SVG file: root element is <${root.tagName}>, expected <svg>`);
    }

    const width = parseInt(root.attributes.get('width') || '800');
    const height = parseInt(root.attributes.get('height') || '600');

    const document = new SvgDocument(width, height);

    for (const child of root.children) {
      const shape = this.parseElement(child);
      if (shape) {
        document.addShape(shape);
      }
    }

    return document;
  }

  /**
   * 将 XML 节点转换为 Shape 对象
   * 使用注册表式分派（与 ShapeFactory 一致的设计）
   */
  private parseElement(node: XmlNode): Shape | null {
    const tag = node.tagName.toLowerCase();
    const id = this.ensureId(node);

    switch (tag) {
      case 'rect':
        return this.parseRect(node, id);
      case 'circle':
        return this.parseCircle(node, id);
      case 'ellipse':
        return this.parseEllipse(node, id);
      case 'line':
        return this.parseLine(node, id);
      case 'text':
        return this.parseText(node, id);
      case 'g':
        return this.parseGroup(node, id);
      default:
        // 未知元素跳过
        return null;
    }
  }

  // ---- id 管理 ----

  private ensureId(node: XmlNode): string {
    const tag = node.tagName.toLowerCase();
    const explicitId = node.attributes.get('id');

    if (explicitId) {
      this.usedIds.add(explicitId);
      return explicitId;
    }

    // 自动分配: 标签名+序号
    let count = (this.idCounters.get(tag) || 0) + 1;
    let id = `${tag}${count}`;
    while (this.usedIds.has(id)) {
      count++;
      id = `${tag}${count}`;
    }
    this.idCounters.set(tag, count);
    this.usedIds.add(id);
    this.warnings.push(`warning: assigned id ${id} to unnamed <${tag}>`);
    return id;
  }

  // ---- 各类型解析 ----

  private parseRect(node: XmlNode, id: string): RectShape {
    const x = parseFloat(node.attributes.get('x') || '0');
    const y = parseFloat(node.attributes.get('y') || '0');
    const width = parseFloat(node.attributes.get('width') || '0');
    const height = parseFloat(node.attributes.get('height') || '0');
    const fill = node.attributes.get('fill');
    const shape = new RectShape(id, x, y, width, height, fill);
    this.applyStyleAttrs(shape, node);
    return shape;
  }

  private parseCircle(node: XmlNode, id: string): CircleShape {
    const cx = parseFloat(node.attributes.get('cx') || '0');
    const cy = parseFloat(node.attributes.get('cy') || '0');
    const r = parseFloat(node.attributes.get('r') || '0');
    const fill = node.attributes.get('fill');
    const shape = new CircleShape(id, cx, cy, r, fill);
    this.applyStyleAttrs(shape, node);
    return shape;
  }

  private parseEllipse(node: XmlNode, id: string): EllipseShape {
    const cx = parseFloat(node.attributes.get('cx') || '0');
    const cy = parseFloat(node.attributes.get('cy') || '0');
    const rx = parseFloat(node.attributes.get('rx') || '0');
    const ry = parseFloat(node.attributes.get('ry') || '0');
    const fill = node.attributes.get('fill');
    const shape = new EllipseShape(id, cx, cy, rx, ry, fill);
    this.applyStyleAttrs(shape, node);
    return shape;
  }

  private parseLine(node: XmlNode, id: string): LineShape {
    const x1 = parseFloat(node.attributes.get('x1') || '0');
    const y1 = parseFloat(node.attributes.get('y1') || '0');
    const x2 = parseFloat(node.attributes.get('x2') || '0');
    const y2 = parseFloat(node.attributes.get('y2') || '0');
    const stroke = node.attributes.get('stroke');
    const shape = new LineShape(id, x1, y1, x2, y2, stroke);
    this.applyStyleAttrs(shape, node);
    return shape;
  }

  private parseText(node: XmlNode, id: string): TextShape {
    const x = parseFloat(node.attributes.get('x') || '0');
    const y = parseFloat(node.attributes.get('y') || '0');
    const content = node.textContent || '';
    const shape = new TextShape(id, x, y, content);
    this.applyStyleAttrs(shape, node);
    return shape;
  }

  private parseGroup(node: XmlNode, id: string): GroupShape {
    const group = new GroupShape(id);
    this.applyStyleAttrs(group, node);

    for (const childNode of node.children) {
      const childShape = this.parseElement(childNode);
      if (childShape) {
        group.addChild(childShape);
      }
    }

    return group;
  }

  // ---- 样式属性 ----

  private applyStyleAttrs(shape: Shape, node: XmlNode): void {
    const stroke = node.attributes.get('stroke');
    if (stroke) shape.set('stroke', stroke);
    const strokeWidth = node.attributes.get('stroke-width');
    if (strokeWidth) shape.set('stroke-width', strokeWidth);
    // fill 在构造函数中已处理，但如果 XML 中有 fill 而构造函数没接受，
    // 需要确保设置（line/g 的 fill 不在构造函数参数中）
    const fill = node.attributes.get('fill');
    if (fill && !node.attributes.has('id')) {
      // 对于有构造函数已处理 fill 的类型，不重复设置
    }
    // 简化：直接对所有类型确保 fill 被设置
    if (fill) {
      // 检查是否已在构造函数中设置
      // RectShape/CircleShape/EllipseShape 构造函数接受 fill 参数
      // LineShape/TextShape/GroupShape 构造函数不接受 fill
      // 但 applyStyleAttrs 在构造函数之后调用，set 会覆盖
      // 为了避免覆盖构造函数已设置的 fill，我们只对没有在构造函数中接受 fill 的类型设置
      // 实际上，构造函数已经设置了 fill，这里再 set 一次也是设置同样的值，无副作用
      // 所以直接 set 即可
      shape.set('fill', fill);
    }
  }
}
