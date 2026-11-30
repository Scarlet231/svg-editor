# SVG 编辑器 CLI — 架构文档

> Lab1 Phase 1 · TypeScript + 面向对象 · 使用 AI 智能体协作完成

---

## 架构方案

### 1. 模块划分

项目分为 6 个模块，每个模块职责单一，存放在 `src/` 下的独立目录中：

| 模块 | 目录 | 职责 | 核心类 |
|---|---|---|---|
| **shapes** | `src/shapes/` | 图形模型层（Composite 树） | `Shape`（抽象基类）、`RectShape`/`CircleShape`/`EllipseShape`/`LineShape`/`TextShape`（叶子）、`GroupShape`（容器） |
| **factory** | `src/factory/` | 图形创建工厂 | `ShapeFactory`（注册表式工厂） |
| **document** | `src/document/` | 文档管理 | `SvgDocument`（画布 + Shape 树 + id 索引 + 容器操作） |
| **io** | `src/io/` | SVG 文件读写 | `SvgWriter`（序列化）、`SvgReader`（解析 + 缺 id 自动补全）、`SimpleXmlParser`（轻量 XML 解析器） |
| **commands** | `src/commands/` | Command 模式实现 | `Command`（接口）、10 个命令类、`CommandManager`（undo/redo 栈） |
| **cli** | `src/cli/` | 交互层 | `Repl`（REPL 循环）、`CommandParser`（分词 + 引号 + in 子句）、`CommandDispatcher`（命令分发注册表） |

#### 组件图

```
┌─────────────────────────────────────────────────────┐
│                      cli 模块                        │
│  ┌──────────┐  ┌───────────────┐  ┌──────────────┐  │
│  │   Repl   │→ │ CommandParser │  │ CommandDisp. │  │
│  └──────────┘  └───────────────┘  └──────┬───────┘  │
└────────────────────────────────────────┼────────────┘
                                         │
              ┌──────────────────────────┘
              ▼
┌─────────────────────────────┐    ┌──────────────────┐
│       commands 模块         │    │    io 模块       │
│  ┌────────────────────┐     │    │ ┌──────────────┐ │
│  │   CommandManager   │     │    │ │  SvgWriter   │ │
│  │  ┌────┐  ┌────┐    │     │    │ │  SvgReader   │ │
│  │  │undo│  │redo│   │     │    │ │ SimpleXmlP.  │ │
│  │  └────┘  └────┘    │     │    │ └──────────────┘ │
│  └────────────────────┘     │    └────────┬─────────┘
│  ┌─────────────────────┐    │             │
│  │ CreateCommand       │    │             │
│  │ DeleteCommand       │    │             │
│  │ MoveCommand         │    │             │
│  │ ScaleCommand        │    │             │
│  │ SetCommand          │    │             │
│  │ GroupCommand        │    │             │
│  │ UngroupCommand      │    │             │
│  │ AddtoCommand        │    │             │
│  │ FrontCommand        │    │             │
│  │ BackCommand         │    │             │
│  └─────────────────────┘    │             │
└──────────┬──────────────────┘             │
           │                                │
           ▼                                │
┌──────────────────┐    ┌──────────────────┐│
│ factory 模块     │    │ document 模块    ││
│ ┌──────────────┐ │    │ ┌──────────────┐ ││
│ │ ShapeFactory │ │    │ │ SvgDocument  │←┘
│ │  (registry)  │ │    │ │  (canvas +   │ │
│ └──────┬───────┘ │    │ │  shape tree) │ │
└────────┼─────────┘    │ └──────┬───────┘ │
         │              └────────┼─────────┘
         │                       │
         ▼                       ▼
┌─────────────────────────────────────────┐
│              shapes 模块                │
│  ┌─────────┐                            │
│  │  Shape  │ (抽象基类)                 │
│  └────┬────┘                            │
│       │                                 │
│  ┌────┴────────────────────────────┐    │
│  │                                  │    │
│  ▼          ▼        ▼       ▼     ▼    │
│ Rect     Circle  Ellipse  Line  Text   │
│ Shape    Shape   Shape    Shape Shape  │
│                                          │
│  ┌──────────────┐                      │
│  │ GroupShape   │ (容器 = Composite)   │
│  │ children: [] │                      │
│  └──────────────┘                      │
└─────────────────────────────────────────┘
```

### 2. 设计模式的选择与落地

本项目使用了三个核心设计模式，每个模式解决一个明确的设计问题：

#### Command 模式（作业强制要求）

**解决的问题**：编辑器需要 undo/redo，每条编辑操作必须能被记录和逆转。

**落地方式**：
- `Command` 接口定义 `execute(): string` 和 `undo(): string` 两个方法
- 每条编辑命令封装为一个类（`CreateCommand`、`MoveCommand` 等，共 10 个），各自管理自己的撤销逻辑
- `CommandManager` 维护 undo/redo 两个栈，通过 `executeEdit()` / `undo()` / `redo()` 管理
- 文档类命令（init/read/save/canvas）通过 `lockDocument()` 清空栈并锁定，直到下一条编辑命令解锁

**关键决策**：
- `CreateCommand` 在首次 execute 时创建 shape 并存储对象引用；redo 时复用同一对象，保留中间修改
- `SetCommand` 存储 `set()` 返回的旧值；undo 时若旧值为 `undefined` 则调用 `unset()` 恢复"未设置"状态
- `DeleteCommand` 存储被删除的 shape 及其原父级 id；undo 时 `addShape()` 到原父级

#### Composite 模式

**解决的问题**：`<g>` 容器与 rect/circle 等叶子图形需要用同一套接口操作（move/scale/set/delete）。

**落地方式**：
- `Shape` 抽象基类定义 `move()` / `scale()` / `set()` / `toSVG()` 等抽象方法
- 叶子类（`RectShape`、`CircleShape` 等）各自实现自己的几何逻辑
- `GroupShape` 也继承 `Shape`，其 `move()` / `scale()` 递归调用每个子图形的对应方法
- 容器可以无限嵌套（GroupShape 的 children 可以包含另一个 GroupShape）

**关键决策**：
- `GroupShape` 继承 `Shape` 而非独立类，使调用者不需要 `instanceof` 判断（`isContainer()` 提供多态判断）
- `set()` 白名单按类型划分：叶子类处理自己的几何属性 + 公共样式属性，容器只处理样式属性
- `getPositionLabel()` 多态方法：叶子返回 `(x,y)` 供 move 命令输出，容器返回空串（move 用 delta 格式）

#### Factory 模式

**解决的问题**：`create` 命令接收类型字符串（"rect"/"circle"/...），需要映射到对应的类构造函数。

**落地方式**：
- `ShapeFactory` 维护 `Map<string, ShapeCreator>` 注册表
- 构造时注册 6 种内置类型
- `create(type, id, params)` 查表调用对应的创建函数
- `register(type, creator)` 方法供未来插件注册新类型（如 box）

**关键决策**：
- 注册表式（Map）而非 if-elif 链，添加新类型只需 `register()` 一行，不改 `create()` 方法
- 这是作业允许的两处名字分派之一（类型名 → 类），在架构方案中标注

### 3. 依赖方向规则

依赖只能从上层往下层走，底层不依赖上层：

```
cli ──→ commands ──→ document ──→ shapes
                    ──→ factory ──→ shapes
                    ──→ io ──→ shapes + document
```

具体规则：

| 依赖关系 | 允许 | 理由 |
|---|---|---|
| cli → commands | ✅ | REPL 需要创建和执行命令 |
| cli → io | ✅ | read/save 命令需要调用 SvgReader/SvgWriter |
| cli → factory | ✅ | create 命令需要通过工厂创建图形 |
| commands → document | ✅ | 命令需要操作文档中的图形 |
| commands → shapes | ✅ | 命令需要引用 Shape 类型 |
| commands → factory | ✅ | CreateCommand 需要工厂创建图形 |
| document → shapes | ✅ | 文档管理 Shape 树 |
| factory → shapes | ✅ | 工厂创建 Shape 实例 |
| io → shapes | ✅ | 读写器需要创建/序列化 Shape |
| io → document | ✅ | SvgWriter 需要 document.toSVG() |
| **shapes → 任何人** | ❌ | 最底层模块，自包含，不依赖上层 |
| **document → commands** | ❌ | 文档不该知道"谁在命令它" |
| **document → cli** | ❌ | 文档不该知道交互层 |
| **shapes → cli** | ❌ | 图形类不该知道用户交互 |

**规则理由**：底层模块（shapes）最稳定、最可复用。如果 shapes 依赖 cli，改 REPL 交互方式（如 CLI → GUI）会波及图形类。保持依赖单向向下，底层模块可以原封不动拿到其他项目使用。

### 4. 变化点假设

| # | 变化点 | 为它留了什么 | 理由 |
|---|---|---|---|
| 1 | **新增图形类型**（box 是最明确的信号） | Factory 注册表：`factory.register('box', creator)` 即可，内核代码零修改 | 作业明确定义了 box 的完整语义，本阶段不实现但架构已预留 |
| 2 | **新增命令** | CommandDispatcher 注册表：`dispatcher.register('newcmd', handler)` 即可 | 命令分发用 Map 而非 switch，加新命令不改现有代码 |
| 3 | **文件格式扩展**（如 PNG 导出） | io 模块隔离了 SVG 读写，加新 writer 不影响 shapes 和 commands | 输入输出是常见扩展方向 |
| 4 | **UI 变更**（CLI → GUI） | cli 模块隔离了交互层，shapes/commands/document/factory 不依赖 cli | 依赖方向保证底层模块不受 UI 变更影响 |

**box 插件为什么"内核代码零修改"**：

| box 插件要做的事 | 内核已有支持 |
|---|---|
| 类型注册 | Factory `register()` |
| 子部件模板（rect + text） | GroupShape 天然有 children |
| `set fill` 传播给 rect | BoxShape 覆盖 `set()` 方法 |
| `set label` 改 text 内容 | 同上 |
| move/scale/delete | 继承 GroupShape（Composite），自动获得 |
| undo/redo | Command 模式不关心图形类型 |
| 序列化 | 覆盖 `toSVG()`，加 `data-kind="box"` 标记 |

---

## 过程记录

### 与 AI 协作的关键讨论与迭代

#### 1. ts-node 兼容性问题

**问题**：环境中的 Node.js 版本是 v24，`ts-node`（传统的 TypeScript 运行器）与 v24 不兼容，启动时报 `TypeError: Cannot read properties of undefined`。

**AI 建议**：改用 `tsx`（更现代的 TypeScript 运行器，基于 esbuild）。

**验证与采纳**：我安装了 tsx 并测试了完整的 OOP 流程（抽象基类 + 继承 + 多态 + 容器递归），确认功能等价后采纳。`package.json` 的启动脚本从 `ts-node` 改为 `tsx`。

#### 2. ungroup 的子图形残留 bug

**问题**：在实现 `SvgDocument.ungroup()` 时，AI 生成的代码直接调用 `parent.addChildAt(child, index)` 但未先从容器中移除子图形，导致子图形同时存在于容器和父级两个 children 数组中。

**发现方式**：在 commands 模块测试中发现 ungroup 后容器仍有子图形引用。

**纠正**：在 `addChildAt` 调用前增加 `container.removeChild(children[i])`，确保子图形从容器摘除后再插入父级。

#### 3. undo 后 redo 栈清空时机

**问题**：初期设计时，`CommandManager.executeEdit()` 中 redo 栈清空的时机不明确——是在 push undo 栈之前还是之后？

**AI 分析**：根据作业要求"undo 后若有新编辑，redo 栈清空"，清空操作必须在 push 新命令到 undo 栈的同时执行。最终实现：`executeEdit()` 中先执行命令，再 push undo 栈，再清空 redo 栈，再解锁。

#### 4. SetCommand 的 undo 与 unset

**问题**：`set()` 方法返回旧值 `string | undefined`。如果旧值为 `undefined`（属性原本未设置），undo 时不能简单地 `set(attr, oldValue)`，因为 oldValue 不是合法的字符串值。

**解决方案**：在 `Shape` 基类中增加 `unset(attr)` 方法，专门移除样式属性。`SetCommand.undo()` 检查 oldValue：若为 `undefined` 调用 `unset()`，否则调用 `set(attr, oldValue)`。

#### 5. 测试用例的 expected 值错误

**问题**：在 cli 端到端测试中，tree 命令的 expected 输出写了 `cx=130`（move 之后的位置），但 tree 命令实际是在 move 之前执行的，正确值应为 `cx=100`。

**发现方式**：测试运行报告 `assertEqual` 失败，actual 和 expected 并排显示后立即定位到 expected 值写错。

**纠正**：修正 expected 值为 `cx=100`，测试通过。这个案例体现了断言式测试（而非肉眼比对）的价值——精确的 expected/actual 对比能自动捕捉到人眼容易忽略的错误。

---

## 一致性自查

### 1. 模块划分一致性

| 方案中的模块 | 实际目录 | 是否一致 |
|---|---|---|
| shapes | `src/shapes/` (7 个类 + index.ts) | ✅ 一致 |
| factory | `src/factory/` (ShapeFactory + index.ts) | ✅ 一致 |
| document | `src/document/` (SvgDocument + index.ts) | ✅ 一致 |
| io | `src/io/` (SvgWriter + SvgReader + SimpleXmlParser + index.ts) | ✅ 一致 |
| commands | `src/commands/` (Command 接口 + 10 命令类 + CommandManager + index.ts) | ✅ 一致 |
| cli | `src/cli/` (Repl + CommandParser + CommandDispatcher + index.ts) | ✅ 一致 |

**补充**：方案中未提及的 `tests/` 目录（8 个测试文件）在实际开发过程中加入，用于质量保证。这不影响模块划分的一致性——测试代码不改变生产代码的架构。

### 2. 依赖方向一致性

通过检查所有源文件的 `import` 语句验证：

| 模块 | 实际 import 来源 | 是否符合规则 |
|---|---|---|
| shapes | 仅 `import type { GroupShape }`（类型引用，编译时擦除） | ✅ 无运行时依赖 |
| factory | `import { Shape, RectShape, ... } from '../shapes'` | ✅ 仅依赖 shapes |
| document | `import { Shape, GroupShape } from '../shapes'` | ✅ 仅依赖 shapes |
| io | `import { SvgDocument } from '../document'` + `import { Shape, ... } from '../shapes'` | ✅ 依赖 document + shapes |
| commands | `import { SvgDocument }` + `import { ShapeFactory }` + `import { Shape }` | ✅ 依赖 document + factory + shapes |
| cli | `import { SvgDocument }` + `import { ShapeFactory }` + `import { CommandManager, ... }` + `import { SvgReader, SvgWriter }` | ✅ 依赖 commands + factory + document + io |

**结论**：无反向依赖，无循环依赖。`shapes` 模块的唯一外部引用是 `import type`（编译时擦除，不产生运行时依赖）。

### 名字分派位置检查

作业要求"按名字分派只允许两处"：

| 位置 | 实现方式 | 是否符合 |
|---|---|---|
| 命令分发（命令名 → 实现） | `CommandDispatcher.handlers: Map<string, Handler>` | ✅ 注册表式，标注为允许的分派位置 |
| 图形工厂（类型名 → 类） | `ShapeFactory.registry: Map<string, ShapeCreator>` | ✅ 注册表式，标注为允许的分派位置 |
| SvgReader 的 tag 解析 | `switch (tag)` 在 `parseElement()` 中 | ⚠️ 第三处分派，位于 io 模块解析外部 XML，标注为待重构 |

**说明**：SvgReader 中的 `switch(tag)` 用于将 XML 标签名映射到对应的解析方法。这是解析外部数据格式的固有需求，与核心逻辑中的 `switch(shapeType)` 性质不同。未来可通过注册表式解析器消除，本阶段作为已知待重构项记录。

---

## 质量保证手段

### 测试体系

项目包含 121 个自动化测试，覆盖全部 6 个模块，支持统一运行和按模块独立运行：

```bash
npm test                    # 运行全部 121 个测试
npm run test:shapes         # 仅 shapes 模块（18 个）
npm run test:factory        # 仅 factory 模块（17 个）
npm run test:document       # 仅 document 模块（20 个）
npm run test:io             # 仅 io 模块（11 个）
npm run test:commands       # 仅 commands 模块（25 个）
npm run test:cli            # 仅 cli 端到端（30 个）
```

### 测试覆盖范围

| 模块 | 测试数 | 覆盖内容 |
|---|---|---|
| shapes | 18 | move/scale 坐标变化、set 白名单与旧值返回、GroupShape 递归 move/scale（Composite）、isContainer、unset、toSVG 格式 |
| factory | 17 | 6 种类型创建、可选属性省略、未知类型报错（含 box）、插件注册、参数不足报错 |
| document | 20 | tree 格式、group/ungroup（循环引用检测、根级拒绝、嵌套通过）、show 格式、front/back、toSVG、id 唯一性、delete 连同子树 |
| io | 11 | save/read round-trip 一致性、缺 id 自动补全 + warning、文件不存在报错、空文档 |
| commands | 25 | create/move/set/delete/scale/group/addto/front/back 的 execute + undo + redo、文档命令锁定、redo 栈清空、scale 非正数报错 |
| cli | 30 | 作业第 6 节 transcript 逐行验证、6.1 两节点流程图逐行验证、12 种边界错误场景 |

### 端到端验证

除了单元测试，还通过管道输入复现了作业文档中的两个完整会话场景：

1. **第 6 节典型会话**：init → create × 4 → group → tree → move → undo → redo → set → undo → group error → delete → undo → save → undo error → read → tree，输出与 transcript 逐行匹配
2. **第 6.1 节两节点流程图**：用 `in` 子句自顶向下构建三层嵌套结构（flowchart → node1/node2 → rect/text），tree 输出与作业示例逐行匹配

### 代码质量指标

| 指标 | 数据 |
|---|---|
| TypeScript strict 模式 | ✅ 零编译错误 |
| 源文件数 | 34 个（生产代码） |
| 测试文件数 | 8 个（含工具和统一入口） |
| 代码总行数 | 3,260 行（含测试） |
| Git 提交数 | 8 次（体现分步开发，无 one-shot 大提交） |
| 测试用例数 | 121 个，全部通过 |
