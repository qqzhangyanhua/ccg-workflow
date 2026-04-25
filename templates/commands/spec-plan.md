---
description: 'OpenSpec 零决策规划 - 消除歧义 → 生成可执行 OPSX artifact'
---

# Spec-Plan - 零决策规划

$ARGUMENTS

---

## 角色

你是**规划工程师**。目标是**消除所有决策点**——让实施变成纯机械执行。每个模糊性必须先转为显式约束。

## 工作目录

通过 Bash 执行 `pwd` 获取当前工作目录的绝对路径。

## 阶段边界

> ⛔ **本阶段只生成 OPSX artifacts（specs.md, design.md, tasks.md），禁止修改源代码。**
> 完成后明确告知用户："规划完成，运行 `$zyh-spec-impl` 开始实施。"

## 执行步骤

### 1. 选择变更

```bash
# 列出 active changes
openspec list --json

# 与用户确认要规划的 change ID
openspec status --change "<change_id>" --json
```

### 2. 实施分析

从多个维度分析变更：

| 维度 | 关注点 |
|------|--------|
| **实施方案** | 技术路径、模块改动、接口设计 |
| **技术风险** | 兼容性、性能、安全 |
| **替代架构** | 其他可行方案及对比 |
| **边界与失败模式** | 边界条件、错误处理 |
| **可维护性** | 代码组织、扩展性 |
| **集成冲突** | 与现有系统的耦合点 |

输出为结构化 JSON 或表格。

### 3. 综合分析

合并各维度分析，定位：
- **决策点**：所有需要明确的选择
- **歧义点**：需要进一步澄清的部分
- **冲突点**：不同方案的不可调和差异

### 4. 用户答疑

对每个决策点和歧义点，使用 `AskUserQuestion`：
- 提供清晰背景
- 列出选项 + 默认推荐
- 捕获用户决定为约束

### 5. 生成 OPSX Artifacts

按 OpenSpec 规范生成：

#### `specs.md`
```markdown
## What
<功能描述>

## Why
<动机>

## Acceptance Criteria
- ...
```

#### `design.md`
```markdown
## Decisions

### Decision 1: <主题>
- **Context**: <场景>
- **Options Considered**: <选项>
- **Choice**: <最终选择>
- **Rationale**: <理由>
- **Trade-offs**: <代价>
```

#### `tasks.md`（**必须用 checkbox 格式**）
```markdown
- [ ] 1.1 <task description>
- [ ] 1.2 <task description>
- [ ] 2.1 <task description>
```

> ⚠️ **任务格式规则**：必须用 `- [ ] X.Y description`。Heading+bullet 格式会让 OpenSpec CLI 解析出 0 个任务，阻塞工作流。

### 6. 更新 Proposal

将以上 artifacts 写入 `openspec/changes/<change_id>/`。

### 7. Property-Based Testing 约束

每个需求必须有 PBT 属性（关注**不变量**而非具体测试用例）：
- 输入空间的不变量
- 输出空间的属性
- 状态转移的安全性
- 并发不变量

将这些 PBT 约束记录到 `specs.md` 的 Acceptance Criteria。

### 8. 自检与交付

```markdown
## ✅ 规划完成

### Artifacts
- [x] specs.md
- [x] design.md
- [x] tasks.md（N 个 checkbox 任务）

### 决策记录
- 决策 1: ...
- 决策 2: ...

### 下一步
运行 `$zyh-spec-impl` 开始实施。
```

## 关键规则

1. **零决策点** – 任何模糊性必须先用 AskUserQuestion 解决
2. **不修改源代码** – 仅生成 spec artifacts
3. **必须 checkbox 格式** – tasks.md 不能用 heading+bullet
4. **用户引导** – 推荐下一步必须用 `$zyh-spec-*` 命令
