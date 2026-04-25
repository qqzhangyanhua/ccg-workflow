# templates/

> [根目录](../CLAUDE.md) > **templates**

**Last Updated**: 2026-04-25 (Codex-only refactor)

---

## 模块职责

`templates/` 是 Codex Workflow 的"弹药库"。所有安装到用户 `~/.agents/skills/` 与 `~/.codex/.{prefix}/` 的素材都从这里出发，经过 `src/utils/installer.ts` 的 frontmatter 注入与变量替换后写入目标位置。职责涵盖：

- **22 个斜杠命令**（→ `~/.agents/skills/{prefix}-{cmd}/SKILL.md`）
- **6 个 Codex 专家提示词**（→ `~/.codex/.{prefix}/prompts/codex/`）
- **技能文件**（域知识 + impeccable + 工具，→ `~/.agents/skills/{prefix}-{name}/`）
- **2 个全局规则**（→ `~/.codex/rules/`）

---

## 目录总览

| 目录 | 文件数 | 用途 | 安装目标 |
|------|--------|------|----------|
| `commands/` | 22 `.md` | Codex 斜杠命令模板 | `~/.agents/skills/{prefix}-{name}/SKILL.md` |
| `prompts/codex/` | 6 `.md` | Codex 专家提示词 | `~/.codex/.{prefix}/prompts/codex/` |
| `skills/` | 100+ | 技能文件（域知识 + 工具） | `~/.agents/skills/{prefix}-{name}/` |
| `rules/` | 2 `.md` | 全局规则 | `~/.codex/rules/` |

---

## commands/（22 个斜杠命令）

所有命令均含 YAML frontmatter `description` 字段，安装时 installer 注入 `name: {prefix}-{cmd}`。

### 开发工作流（核心）

| 命令文件 | slash command | 描述 |
|----------|--------------|------|
| `workflow.md` | `/{prefix}:workflow` | Codex 完整开发工作流（研究→规划→执行→测试→审查） |
| `plan.md` | `/{prefix}:plan` | Codex 深度规划：上下文检索 + 分析 → Step-by-step 实施计划 |
| `codex-exec.md` | `/{prefix}:codex-exec` | Codex 全权执行计划文件 |
| `feat.md` | `/{prefix}:feat` | 智能功能开发：规划/讨论/实施全流程 |
| `backend.md` | `/{prefix}:backend` | Codex 通用开发任务（5 阶段流程） |
| `enhance.md` | `/{prefix}:enhance` | 内置 Prompt 增强 |

### 分析与优化

| 命令文件 | slash command | 描述 |
|----------|--------------|------|
| `analyze.md` | `/{prefix}:analyze` | Codex 技术分析（仅分析不修改） |
| `debug.md` | `/{prefix}:debug` | Codex 问题诊断与修复 |
| `optimize.md` | `/{prefix}:optimize` | 性能/可读性/可测试性优化 |
| `test.md` | `/{prefix}:test` | 单元/集成测试生成 |
| `review.md` | `/{prefix}:review` | 代码审查（默认 git diff） |

### 项目管理

| 命令文件 | slash command | 描述 |
|----------|--------------|------|
| `init.md` | `/{prefix}:init` | 初始化项目 AI 上下文（CLAUDE.md / AGENTS.md） |
| `context.md` | `/{prefix}:context` | 项目上下文管理（.context 目录） |

### Git 工具

| 命令文件 | slash command | 描述 |
|----------|--------------|------|
| `commit.md` | `/{prefix}:commit` | 智能 Git 提交（Conventional Commit） |
| `rollback.md` | `/{prefix}:rollback` | 交互式 Git 回滚 |
| `clean-branches.md` | `/{prefix}:clean-branches` | 清理已合并/过期分支 |
| `worktree.md` | `/{prefix}:worktree` | Worktree 管理 |

### OpenSpec (OPSX) 封装

| 命令文件 | slash command | 描述 |
|----------|--------------|------|
| `spec-init.md` | `/{prefix}:spec-init` | 初始化 OpenSpec 环境 |
| `spec-research.md` | `/{prefix}:spec-research` | 需求 → 约束集 |
| `spec-plan.md` | `/{prefix}:spec-plan` | 零决策可执行计划 |
| `spec-impl.md` | `/{prefix}:spec-impl` | 按规范机械执行 + 归档 |
| `spec-review.md` | `/{prefix}:spec-review` | 实现审查 |

---

## prompts/codex/（6 个专家提示词）

| 文件 | 角色 |
|------|------|
| `analyzer.md` | 技术分析师 |
| `architect.md` | 架构师 |
| `debugger.md` | 调试专家 |
| `optimizer.md` | 性能优化师 |
| `reviewer.md` | 代码审查员 |
| `tester.md` | 测试工程师 |

---

## skills/（100+ 技能文件）

域知识秘典 + impeccable 工具集 + scrapling + override-refusal 等。安装时按子目录扁平化为 `~/.agents/skills/{prefix}-{name}/SKILL.md`。

主要分类：
- `domains/`：10 大领域知识（security / architecture / devops / ai / development / frontend-design 等）
- `impeccable/`：UI/UX 精打磨技能（polish / audit / harden / clarify / critique 等）
- `tools/`：质量关卡（verify-security / verify-quality / verify-change / verify-module / gen-docs / override-refusal）
- `scrapling/`：网页抓取
- `orchestration/multi-agent/`：多 Agent 编排

---

## rules/（全局规则）

| 文件 | 用途 |
|------|------|
| `ccg-skills.md` | 质量关卡自动触发规则 |
| `ccg-skill-routing.md` | 域知识自动路由规则 |

---

## 安装机制

1. **命令模板** → installer 解析 frontmatter，注入 `name: {prefix}-{cmd}`，写入 `~/.agents/skills/{prefix}-{cmd}/SKILL.md`
2. **技能模板** → installer 扁平化目录，去除 `user-invocable`/`license`/`compatibility` 等 CCG 私有字段，前缀化 `name` 字段
3. **提示词** → 直接复制到 `~/.codex/.{prefix}/prompts/codex/`
4. **MCP 工具** → 通过 `{{MCP_SEARCH_TOOL}}` 等占位符在安装时替换

---

**扫描覆盖率**: 100%
**最后更新**: 2026-04-25
