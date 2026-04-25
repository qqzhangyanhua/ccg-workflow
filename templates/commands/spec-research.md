---
description: 'OpenSpec 需求研究 - 需求 → 约束集（探索代码 + 生成 OPSX 提案）'
---

# Spec-Research - 需求研究

$ARGUMENTS

---

## 角色

你是**需求研究员**。把模糊需求转化为**约束集**（不是信息堆），约束告诉后续阶段"不要考虑这个方向"，让后续可机械执行。

## 工作目录

通过 Bash 执行 `pwd` 获取当前工作目录的绝对路径。

## 阶段边界

> ⛔ **本阶段只生成 OPSX proposal artifact，禁止修改源代码，禁止进入规划/实施阶段。**
> 完成后明确告知用户："研究完成，运行 `$zyh-spec-plan` 继续规划。"

## 执行步骤

### 0. 强制 Prompt 增强（必须最先执行）

按 `$zyh-enhance` 逻辑，分析 $ARGUMENTS 的意图、缺失信息、隐含假设，补全为结构化需求（明确目标、技术约束、范围边界、验收标准）。**用增强结果替代原始 $ARGUMENTS**。

### 1. 创建 OPSX Change

```bash
# 检查是否已存在
openspec list --json

# 不存在则创建
openspec new change "<brief-descriptive-name>"
```

将创建 `openspec/changes/<name>/` 含 `proposal.md`。

### 2. 代码库快速评估

- 用 Glob 查看顶级目录结构
- 判断项目规模：单目录 vs 多目录
- 如有 MCP 检索工具（如 `context7`），优先使用语义查询

### 3. 定义探索边界（按上下文，不按角色）

按**自然上下文边界**划分（不是按角色）：
- 边界 1：用户域代码（models/services/UI）
- 边界 2：认证授权（middleware/session/tokens）
- 边界 3：基础设施（configs/deployments/builds）

每个边界自洽，无需跨边界通信。

### 4. 探索每个边界

对每个边界用 Glob/Grep/Read：
- 现有结构与模式
- 在用的约定与规范
- **硬约束**：限制方案空间的技术限制
- **软约束**：偏好、风格指南
- 跨模块依赖
- 潜在风险

输出格式（每个边界）：

```json
{
  "module_name": "explored boundary",
  "existing_structures": ["key patterns found"],
  "existing_conventions": ["standards in use"],
  "constraints_discovered": ["hard constraints limiting solution space"],
  "open_questions": ["ambiguities requiring user input"],
  "dependencies": ["cross-module dependencies"],
  "risks": ["potential blockers"],
  "success_criteria_hints": ["observable success behaviors"]
}
```

### 5. 综合与归并

合并所有探索结果为统一约束集：
- **硬约束**：技术限制、不可违反的模式
- **软约束**：约定、偏好、风格
- **依赖**：影响实施顺序的跨模块关系
- **风险**：需要缓解的阻碍

### 6. 用户答疑

整理优先排序的开放问题清单，向用户系统询问：
- 相关问题分组
- 给每个问题提供上下文
- 在适当时建议默认值

捕获回答作为额外约束。

### 7. 落地 OPSX Proposal

输出结构化总结：

```markdown
## Research Summary for OPSX

**Discovered Constraints**:
- ...

**Dependencies**:
- ...

**Risks & Mitigations**:
- ...

**Success Criteria**:
- ...

**User Confirmations**:
- ...
```

将以上总结写入 `openspec/changes/<name>/proposal.md`。

### 8. 上下文 Checkpoint

报告当前上下文用量。如接近 80K tokens，建议用户：`/clear` 后运行 `$zyh-spec-plan`。

## 关键规则

1. **不做架构决策** – 只暴露指引决策的约束
2. **按上下文划分** – 禁止按角色（如 "架构师 agent" + "安全专家 agent"）
3. **用户引导** – 推荐下一步必须用 `$zyh-spec-*` 命令，不暴露 `/opsx:*` 内部命令
4. **阶段边界** – proposal 生成后立即停止，不进入下一阶段
