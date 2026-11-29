/**
 * SimpleXmlParser — 轻量 XML 解析器（仅供 io 模块内部使用）
 *
 * 不依赖外部库，手写递归下降解析器，处理 SVG 所需的 XML 子集：
 * - XML 声明（跳过）
 * - 元素标签（开标签、自闭合标签、闭标签）
 * - 属性（key="value" 对）
 * - 文本内容（元素标签之间的文本）
 * - XML 实体转义（&amp; &lt; &gt; &quot; &apos;）
 *
 * 不处理：CDATA、注释、处理指令（SVG 不需要这些）
 */

export interface XmlNode {
  tagName: string;
  attributes: Map<string, string>;
  textContent: string;
  children: XmlNode[];
}

export class SimpleXmlParser {
  private pos = 0;
  private readonly input: string;

  constructor(input: string) {
    this.input = input;
  }

  parse(): XmlNode {
    this.skipXmlDeclaration();
    this.skipWhitespace();
    return this.parseElement();
  }

  // ---- 内部解析逻辑 ----

  private skipXmlDeclaration(): void {
    this.skipWhitespace();
    if (this.input.startsWith('<?xml', this.pos)) {
      const end = this.input.indexOf('?>', this.pos);
      if (end !== -1) {
        this.pos = end + 2;
      }
    }
  }

  private parseElement(): XmlNode {
    if (this.input[this.pos] !== '<') {
      throw new Error(`expected '<' at position ${this.pos}`);
    }
    this.pos++; // skip '<'

    const tagName = this.parseTagName();
    const attributes = this.parseAttributes();

    // 自闭合标签
    this.skipWhitespace();
    if (this.input[this.pos] === '/') {
      this.pos++;
      this.expectChar('>');
      return { tagName, attributes, textContent: '', children: [] };
    }

    this.expectChar('>');

    // 解析子元素和文本内容
    const children: XmlNode[] = [];
    let textContent = '';

    while (this.pos < this.input.length) {
      // 跳过元素间的空白
      const wsStart = this.pos;
      this.skipWhitespace();

      if (this.pos >= this.input.length) break;

      if (this.input[this.pos] === '<') {
        if (this.input[this.pos + 1] === '/') {
          // 闭标签
          this.pos += 2; // skip '</'
          const closeName = this.parseTagName();
          this.skipWhitespace();
          this.expectChar('>');
          if (closeName !== tagName) {
            throw new Error(`mismatched closing tag: expected </${tagName}>, got </${closeName}>`);
          }
          break;
        } else {
          // 子元素
          children.push(this.parseElement());
        }
      } else {
        // 文本内容
        const textStart = this.pos;
        while (this.pos < this.input.length && this.input[this.pos] !== '<') {
          this.pos++;
        }
        textContent = this.input.substring(textStart, this.pos).trim();
      }
    }

    return { tagName, attributes, textContent, children };
  }

  private parseTagName(): string {
    const start = this.pos;
    while (this.pos < this.input.length && /[a-zA-Z0-9_-]/.test(this.input[this.pos])) {
      this.pos++;
    }
    return this.input.substring(start, this.pos);
  }

  private parseAttributes(): Map<string, string> {
    const attrs = new Map<string, string>();

    while (this.pos < this.input.length) {
      this.skipWhitespace();

      if (this.input[this.pos] === '>' || this.input[this.pos] === '/') {
        break;
      }

      // 属性名
      const nameStart = this.pos;
      while (this.pos < this.input.length && /[a-zA-Z0-9:-]/.test(this.input[this.pos])) {
        this.pos++;
      }
      const name = this.input.substring(nameStart, this.pos);

      if (!name) break;

      this.skipWhitespace();
      if (this.input[this.pos] !== '=') break;
      this.pos++; // skip '='

      this.skipWhitespace();
      const quote = this.input[this.pos];
      if (quote !== '"' && quote !== "'") break;
      this.pos++; // skip opening quote

      const valueStart = this.pos;
      while (this.pos < this.input.length && this.input[this.pos] !== quote) {
        this.pos++;
      }
      const rawValue = this.input.substring(valueStart, this.pos);
      this.pos++; // skip closing quote

      attrs.set(name, this.unescapeXml(rawValue));
    }

    return attrs;
  }

  private skipWhitespace(): void {
    while (this.pos < this.input.length && /\s/.test(this.input[this.pos])) {
      this.pos++;
    }
  }

  private expectChar(ch: string): void {
    if (this.input[this.pos] !== ch) {
      throw new Error(`expected '${ch}' at position ${this.pos}, got '${this.input[this.pos] ?? 'EOF'}'`);
    }
    this.pos++;
  }

  private unescapeXml(s: string): string {
    return s
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'");
  }
}
