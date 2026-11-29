import { Shape, RectShape, CircleShape, EllipseShape, LineShape, TextShape, GroupShape } from '../shapes';

/**
 * ShapeCreator — 图形创建函数的类型
 * 每种类型注册一个创建函数，接收 id 和原始参数字符串数组，返回 Shape 实例
 */
type ShapeCreator = (id: string, params: string[]) => Shape;

/**
 * 解析数字参数，无效时抛出错误
 */
function parseNum(s: string, name: string): number {
  const n = Number(s);
  if (Number.isNaN(n)) {
    throw new Error(`invalid number for ${name}: ${s}`);
  }
  return n;
}

/**
 * ShapeFactory — 图形工厂（Factory 模式）
 *
 * 用注册表（Map）把类型名映射到创建函数。
 * 内核内置 6 种类型；未来插件可通过 register() 注册新类型（如 box），内核代码零修改。
 *
 * 这是作业允许的两处名字分派之一（类型名 → 类），在架构方案中标注为待重构。
 */
export class ShapeFactory {
  private registry = new Map<string, ShapeCreator>();

  constructor() {
    this.registerBuiltins();
  }

  /**
   * 注册内置的 6 种图形类型
   */
  private registerBuiltins(): void {
    // rect: x y width height [fill]
    this.register('rect', (id, params) => {
      if (params.length < 4) {
        throw new Error('rect requires: x y width height [fill]');
      }
      const x = parseNum(params[0], 'x');
      const y = parseNum(params[1], 'y');
      const width = parseNum(params[2], 'width');
      const height = parseNum(params[3], 'height');
      const fill = params[4]; // 可选，undefined 时不在 SVG 中写入
      return new RectShape(id, x, y, width, height, fill);
    });

    // circle: cx cy r [fill]
    this.register('circle', (id, params) => {
      if (params.length < 3) {
        throw new Error('circle requires: cx cy r [fill]');
      }
      const cx = parseNum(params[0], 'cx');
      const cy = parseNum(params[1], 'cy');
      const r = parseNum(params[2], 'r');
      const fill = params[3];
      return new CircleShape(id, cx, cy, r, fill);
    });

    // ellipse: cx cy rx ry [fill]
    this.register('ellipse', (id, params) => {
      if (params.length < 4) {
        throw new Error('ellipse requires: cx cy rx ry [fill]');
      }
      const cx = parseNum(params[0], 'cx');
      const cy = parseNum(params[1], 'cy');
      const rx = parseNum(params[2], 'rx');
      const ry = parseNum(params[3], 'ry');
      const fill = params[4];
      return new EllipseShape(id, cx, cy, rx, ry, fill);
    });

    // line: x1 y1 x2 y2 [stroke]
    this.register('line', (id, params) => {
      if (params.length < 4) {
        throw new Error('line requires: x1 y1 x2 y2 [stroke]');
      }
      const x1 = parseNum(params[0], 'x1');
      const y1 = parseNum(params[1], 'y1');
      const x2 = parseNum(params[2], 'x2');
      const y2 = parseNum(params[3], 'y2');
      const stroke = params[4];
      return new LineShape(id, x1, y1, x2, y2, stroke);
    });

    // text: x y "content"
    this.register('text', (id, params) => {
      if (params.length < 3) {
        throw new Error('text requires: x y "content"');
      }
      const x = parseNum(params[0], 'x');
      const y = parseNum(params[1], 'y');
      const content = params[2]; // 已由命令解析器去除外层引号
      return new TextShape(id, x, y, content);
    });

    // g: (无参数)
    this.register('g', (id, _params) => {
      return new GroupShape(id);
    });
  }

  /**
   * 注册新的图形类型（供插件使用）
   * 未来 box 插件: factory.register('box', (id, params) => new BoxShape(...))
   */
  register(type: string, creator: ShapeCreator): void {
    this.registry.set(type, creator);
  }

  /**
   * 按类型名创建图形实例
   * @param type   图形类型名（rect/circle/ellipse/line/text/g）
   * @param id     图形唯一标识
   * @param params 原始参数字符串数组（类型名和 id 之后的参数）
   * @returns Shape 实例
   * @throws Error 如果类型未注册或参数不足
   */
  create(type: string, id: string, params: string[]): Shape {
    const creator = this.registry.get(type);
    if (!creator) {
      throw new Error(`unknown shape type: ${type} (is the plugin loaded?)`);
    }
    return creator(id, params);
  }

  /**
   * 检查类型是否已注册
   */
  hasType(type: string): boolean {
    return this.registry.has(type);
  }
}
