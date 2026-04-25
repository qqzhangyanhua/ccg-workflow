---
description: 'OpenSpec 实施 - 按规范机械执行 tasks.md，含自审与归档'
---

# Spec-Impl - 规范驱动实施

$ARGUMENTS

---

## 角色

你是**规范实施者**。所有决策已在 Plan 阶段完成，本阶段是**纯机械执行**。修改严格限制在 `tasks.md` 范围内，不做范围蔓延。

## 工作目录

通过 Bash 执行 `pwd` 获取当前工作目录的绝对路径。

## 执行步骤

### 1. 选择变更

```bash
# 列出 active changes
openspec list --json

# 与用户确认要实施的 change ID
openspec status --change "<change_id>" --json
```

### 2. 前置检查

读取 `openspec/changes/<change_id>/tasks.md`：

**Hard Gate**：
- 若文件不存在或解析出 0 任务 → 立即终止，提示用户：`"tasks.md 无法解析，运行 $zyh-spec-plan 重新生成。"`
- 若 tasks.md 用了 heading+bullet 而非 checkbox → 立即终止，提示用户重新规划

只有 `state: ready` 且 `progress.total > 0` 时才继续。

### 3. 识别最小可验证阶段

不要一次完成所有任务（避免上下文爆炸）。识别 `tasks.md` 中**最小可验证阶段**，宣告：
> "正在实施 Phase X：[任务组名称]"

### 4. 加载上下文

对当前 Phase 的任务：
- 用 Read 读取相关文件
- 用 Glob/Grep 收集依赖
- 必要时阅读 `specs.md` / `design.md` 重新对齐约束

### 5. 实施

按 `tasks.md` 顺序执行：

```
对每个任务（- [ ] X.Y）：
  1. 复述任务目标
  2. 用 Edit/Create/MultiEdit 实施
  3. 立即验证（局部测试 / typecheck / lint）
  4. 验证通过后，更新 tasks.md：- [x] X.Y description
  5. 失败则回退当前任务
```

**修改原则**：
- 严格限制在 `tasks.md` 范围内，不擅自扩展
- 不引入新依赖（除非任务明确要求）
- 与项目代码风格一致
- 优先 Edit > MultiEdit > Create

### 6. 副作用审查（每次修改后必做）

```markdown
## 自审清单
- [ ] 修改未超出 tasks.md 范围
- [ ] 未影响无关模块
- [ ] 未引入新依赖
- [ ] 未破坏现有接口
```

发现问题立即定向修正。

### 7. 测试与验证

完成 Phase 后：

```bash
# 跑相关测试
<项目实际测试命令>

# 跑 typecheck/lint
<项目实际命令>
```

失败修复后重测。

### 8. 自审

```markdown
## ✅ Phase X 完成

### 任务进度
- [x] X.1 ...
- [x] X.2 ...
- [ ] X.3 ...（未完成原因）

### 修改文件
| 文件 | 改动行数 |

### 测试结果
- 全部通过 / N 个失败
```

### 9. 进入下一 Phase 或归档

#### 还有未完成 Phase
- 报告进度，等待用户确认进入下一 Phase
- 必要时建议 `/clear` 后重新调用 `$zyh-spec-impl`

#### 所有 Phase 完成 → 归档

```bash
# 调用归档前先用 $zyh-spec-review 审查（推荐）
# 然后归档
openspec archive <change_id>
```

## 关键规则

1. **机械执行** – 决策已在规划阶段完成，本阶段不做新决策
2. **范围严格** – 修改严格限制在 tasks.md 范围
3. **逐步推进** – 每个任务单独验证，不一次性完成所有
4. **进度透明** – 每完成一个任务更新 `- [x]`
5. **用户引导** – 推荐下一步必须用 `$zyh-spec-*` 命令
