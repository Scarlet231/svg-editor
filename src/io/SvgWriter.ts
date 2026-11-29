import * as fs from 'fs';
import { SvgDocument } from '../document/SvgDocument';

/**
 * SvgWriter — 将 SvgDocument 序列化为 SVG 文件
 *
 * 职责单一：调用 document.toSVG() 生成 XML 文本，写入磁盘。
 */
export class SvgWriter {
  /**
   * 将文档保存为 SVG 文件
   * @throws cannot write file: X
   */
  static write(document: SvgDocument, filePath: string): void {
    try {
      const svg = document.toSVG();
      fs.writeFileSync(filePath, svg, 'utf-8');
    } catch (e) {
      throw new Error(`cannot write file: ${filePath}`);
    }
  }
}
