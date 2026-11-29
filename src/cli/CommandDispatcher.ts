import { SvgDocument } from '../document/SvgDocument';
import { ShapeFactory } from '../factory/ShapeFactory';
import { CommandManager, Command, CreateCommand, DeleteCommand, MoveCommand, ScaleCommand, SetCommand, GroupCommand, UngroupCommand, AddtoCommand, FrontCommand, BackCommand } from '../commands';
import { SvgReader, SvgWriter } from '../io';

/**
 * CommandContext — 命令执行上下文
 * 持有所有命令共享的状态对象
 */
export class CommandContext {
  document: SvgDocument;
  factory: ShapeFactory;
  commandManager: CommandManager;
  documentReady = false;

  constructor() {
    this.document = new SvgDocument();
    this.factory = new ShapeFactory();
    this.commandManager = new CommandManager();
  }
}

type Handler = (args: string[], containerId: string | undefined, ctx: CommandContext) => string;

/**
 * CommandDispatcher — 命令分发器
 *
 * 用注册表把命令名映射到处理函数。
 * 这是作业允许的两处名字分派之一（命令名 → 实现）。
 */
export class CommandDispatcher {
  private handlers = new Map<string, Handler>();

  constructor() {
    this.registerBuiltins();
  }

  dispatch(command: string, args: string[], containerId: string | undefined, ctx: CommandContext): string {
    const handler = this.handlers.get(command);
    if (!handler) {
      throw new Error(`unknown command: ${command}. type 'help' for available commands`);
    }
    return handler(args, containerId, ctx);
  }

  private register(name: string, handler: Handler): void {
    this.handlers.set(name, handler);
  }

  private registerBuiltins(): void {
    // ---- 文档类命令 ----
    this.register('init', (args, _cid, ctx) => {
      const w = args[0] ? parseInt(args[0]) : 800;
      const h = args[1] ? parseInt(args[1]) : 600;
      ctx.document.init(w, h);
      ctx.commandManager.lockDocument();
      ctx.documentReady = true;
      return `canvas ${w}x${h} created`;
    });

    this.register('read', (args, _cid, ctx) => {
      if (!args[0]) throw new Error('read requires: <file.svg>');
      const filePath = args[0];
      const { document: newDoc, warnings } = SvgReader.read(filePath);

      // 转移状态到现有 document
      ctx.document.init(newDoc.getCanvasWidth(), newDoc.getCanvasHeight());
      for (const child of newDoc.getRootChildren()) {
        ctx.document.addShape(child);
      }
      ctx.document.setFilePath(filePath);

      ctx.commandManager.lockDocument();
      ctx.documentReady = true;

      const result = `read ${filePath} (${ctx.document.getElementCount()} elements)`;
      return warnings.length > 0 ? `${warnings.join('\n')}\n${result}` : result;
    });

    this.register('save', (args, _cid, ctx) => {
      let filePath: string;
      if (args[0]) {
        filePath = args[0];
        ctx.document.setFilePath(filePath);
      } else {
        const path = ctx.document.getFilePath();
        if (!path) {
          throw new Error("no file path. use 'save <file.svg>' or 'read' first");
        }
        filePath = path;
      }
      SvgWriter.write(ctx.document, filePath);
      ctx.commandManager.lockDocument();
      return `saved to ${filePath} (${ctx.document.getElementCount()} elements)`;
    });

    this.register('canvas', (args, _cid, ctx) => {
      if (args.length === 0) {
        return ctx.document.getCanvasString();
      }
      const w = parseInt(args[0]);
      const h = parseInt(args[1]);
      ctx.document.setCanvasSize(w, h);
      ctx.commandManager.lockDocument();
      return `canvas ${w}x${h}`;
    });

    // ---- 图形编辑类命令 ----
    this.register('create', (args, containerId, ctx) => {
      if (args.length < 2) throw new Error('create requires: <type> <id> [params]');
      const type = args[0];
      const id = args[1];
      const params = args.slice(2);
      const cmd = new CreateCommand(ctx.factory, ctx.document, type, id, params, containerId);
      return ctx.commandManager.executeEdit(cmd);
    });

    this.register('delete', (args, _cid, ctx) => {
      if (!args[0]) throw new Error('delete requires: <id>');
      const cmd = new DeleteCommand(ctx.document, args[0]);
      return ctx.commandManager.executeEdit(cmd);
    });

    this.register('move', (args, _cid, ctx) => {
      if (args.length < 3) throw new Error('move requires: <id> <dx> <dy>');
      const cmd = new MoveCommand(ctx.document, args[0], Number(args[1]), Number(args[2]));
      return ctx.commandManager.executeEdit(cmd);
    });

    this.register('scale', (args, _cid, ctx) => {
      if (args.length < 2) throw new Error('scale requires: <id> <factor>');
      const cmd = new ScaleCommand(ctx.document, args[0], Number(args[1]));
      return ctx.commandManager.executeEdit(cmd);
    });

    this.register('set', (args, _cid, ctx) => {
      if (args.length < 3) throw new Error('set requires: <id> <attr> <value>');
      const cmd = new SetCommand(ctx.document, args[0], args[1], args[2]);
      return ctx.commandManager.executeEdit(cmd);
    });

    this.register('group', (args, _cid, ctx) => {
      if (args.length < 2) throw new Error('group requires: <newGid> <id1> [id2 ...]');
      const cmd = new GroupCommand(ctx.document, args[0], args.slice(1));
      return ctx.commandManager.executeEdit(cmd);
    });

    this.register('ungroup', (args, _cid, ctx) => {
      if (!args[0]) throw new Error('ungroup requires: <gid>');
      const cmd = new UngroupCommand(ctx.document, args[0]);
      return ctx.commandManager.executeEdit(cmd);
    });

    this.register('addto', (args, _cid, ctx) => {
      if (args.length < 2) throw new Error('addto requires: <gid> <id>');
      const cmd = new AddtoCommand(ctx.document, args[0], args[1]);
      return ctx.commandManager.executeEdit(cmd);
    });

    this.register('front', (args, _cid, ctx) => {
      if (!args[0]) throw new Error('front requires: <id>');
      const cmd = new FrontCommand(ctx.document, args[0]);
      return ctx.commandManager.executeEdit(cmd);
    });

    this.register('back', (args, _cid, ctx) => {
      if (!args[0]) throw new Error('back requires: <id>');
      const cmd = new BackCommand(ctx.document, args[0]);
      return ctx.commandManager.executeEdit(cmd);
    });

    // ---- 显示类命令 ----
    this.register('tree', (args, _cid, ctx) => {
      return ctx.document.getTreeString(args[0]);
    });

    this.register('show', (args, _cid, ctx) => {
      if (!args[0]) throw new Error('show requires: <id>');
      return ctx.document.getShowString(args[0]);
    });

    this.register('help', (_args, _cid, _ctx) => {
      return [
        'Commands:',
        '  init [w] [h]              New canvas (default 800x600)',
        '  read <file.svg>           Read SVG file',
        '  save [file.svg]           Save to file',
        '  canvas [w] [h]            Show/set canvas size',
        '  create <type> <id> [params] [in <container>]  Create shape',
        '  delete <id>               Delete shape',
        '  move <id> <dx> <dy>       Move shape',
        '  scale <id> <factor>       Scale shape',
        '  set <id> <attr> <value>   Set attribute',
        '  group <gid> <id1> <id2>…  Group shapes',
        '  ungroup <gid>             Ungroup container',
        '  addto <gid> <id>          Move shape to container',
        '  front <id>                Bring to front',
        '  back <id>                 Send to back',
        '  tree [id]                 Show tree',
        '  show <id>                 Show details',
        '  undo                      Undo last edit',
        '  redo                      Redo',
        '  help                      Show this help',
      ].join('\n');
    });

    // ---- 撤销重做 ----
    this.register('undo', (_args, _cid, ctx) => {
      return ctx.commandManager.undo();
    });

    this.register('redo', (_args, _cid, ctx) => {
      return ctx.commandManager.redo();
    });
  }
}
