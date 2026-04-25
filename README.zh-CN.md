# CCG - Claude + Codex + Gemini 多模型协作

<div align="center">

<img src="assets/logo/ccg-logo-cropped.png" alt="CCG Workflow" width="400">

[![npm version](https://img.shields.io/npm/v/ccg-workflow.svg)](https://www.npmjs.com/package/ccg-workflow)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Claude Code](https://img.shields.io/badge/Claude%20Code-Compatible-green.svg)](https://claude.ai/code)
[![Tests](https://img.shields.io/badge/Tests-139%20passed-brightgreen.svg)]()
[![Follow on X](https://img.shields.io/badge/X-@CCG__Workflow-black?logo=x&logoColor=white)](https://x.com/CCG_Workflow)

简体中文 | [English](./README.md)

</div>

## ♥️ 赞助商

[![302.AI](assets/sponsors/302.ai.jpg)](https://share.302.ai/oUDqQ6)

[302.AI](https://share.302.ai/oUDqQ6) 是一个按用量付费的企业级 AI 资源平台，提供市场上最新、最全面的 AI 模型和 API，以及多种开箱即用的在线 AI 应用。

---

[**n1n.ai**](https://api.n1n.ai/register?channel=c_ivgzug0w) — 企业级 LLM API 聚合平台，一个 API Key 连接全球 500+ 顶尖 AI 模型（GPT-5、Claude 4.5、Gemini 3 Pro 等）。

---

纯 **Codex CLI** 工作流增强工具。22 个生产级斜杠命令 + 100+ 技能文件，安装到 Codex 原生技能目录的可配置命名空间下。

## 为什么选择 Codex Workflow？

- **可配置前缀** — `--prefix zyh` 生成 `/zyh:plan`、`/zyh:exec` 等命令，多份独立配置可共存。
- **原生 Codex 集成** — 技能落位到 `~/.agents/skills/{prefix}-{name}/SKILL.md`，正是 Codex 实际发现路径。
- **22 个斜杠命令** — 规划、执行、OPSX 规范驱动、Git 工作流、代码审查、Prompt 增强。
- **规范驱动开发** — 集成 [OPSX](https://github.com/fission-ai/opsx)，将模糊需求变成可验证约束。
- **零多模型负担** — 一个 CLI、一个引擎，无 wrapper 二进制。

## 快速开始

### 前置条件

| 依赖 | 必需 | 说明 |
|------|------|------|
| **Node.js 20+** | 是 | `ora@9.x` 要求 Node >= 20 |
| **Codex CLI** | 是 | 加载已安装技能的运行时 |

### 安装

```bash
# 默认前缀 codex → /codex:plan 等
npx ccg-workflow init

# 自定义前缀 → /zyh:plan 等
npx ccg-workflow init --prefix zyh
```

首次运行可选择语言（简体中文 / English）和可选的 MCP 检索工具。

## 命令

> 下文 `{prefix}` 替换为安装时选择的前缀（默认 `codex`）。

### 开发工作流

| 命令 | 说明 |
|------|------|
| `/{prefix}:workflow` | Codex 完整 5 阶段工作流（研究→规划→执行→测试→审查） |
| `/{prefix}:plan` | 深度规划：上下文检索 + 分析 → Step-by-step 计划 |
| `/{prefix}:codex-exec` | 端到端执行已保存的计划文件 |
| `/{prefix}:feat` | 智能功能开发（自动判断规划/实施） |
| `/{prefix}:backend` | 通用开发任务（5 阶段流程） |
| `/{prefix}:enhance` | 内置 Prompt 增强 |

### 分析与质量

| 命令 | 说明 |
|------|------|
| `/{prefix}:analyze` | 技术分析（仅分析不修改） |
| `/{prefix}:debug` | 问题诊断 + 修复 |
| `/{prefix}:optimize` | 性能 / 可读性 / 可测试性优化 |
| `/{prefix}:test` | 单元 / 集成测试生成 |
| `/{prefix}:review` | 代码审查（默认审查当前 git diff） |

### OPSX 规范驱动

| 命令 | 说明 |
|------|------|
| `/{prefix}:spec-init` | 初始化 OpenSpec 环境 |
| `/{prefix}:spec-research` | 需求 → 约束集 |
| `/{prefix}:spec-plan` | 约束 → 零决策计划 |
| `/{prefix}:spec-impl` | 按计划执行 + 归档 |
| `/{prefix}:spec-review` | 独立实现审查 |

### Git 工具

| 命令 | 说明 |
|------|------|
| `/{prefix}:commit` | 智能提交（Conventional Commit 格式） |
| `/{prefix}:rollback` | 交互式回滚 |
| `/{prefix}:clean-branches` | 清理已合并/过期分支 |
| `/{prefix}:worktree` | Worktree 管理 |

### 项目管理

| 命令 | 说明 |
|------|------|
| `/ccg:init` | 初始化项目 CLAUDE.md |
| `/ccg:context` | 项目上下文管理（.context 初始化/日志/压缩/历史） |

## 工作流指南

### 规划与执行分离

```bash
# 1. 生成可执行计划（只读）
/{prefix}:plan 实现用户认证功能

# 2. 在 .codex/plan/user-auth.md 中审查并调整计划

# 3. 端到端执行计划
/{prefix}:codex-exec .codex/plan/user-auth.md
```

### OPSX 规范驱动工作流

集成 [OPSX 架构](https://github.com/fission-ai/opsx)，把需求变成约束，消除 AI 自由发挥：

```bash
/{prefix}:spec-init                       # 初始化 OpenSpec 环境
/{prefix}:spec-research 实现用户认证       # 研究需求 → 约束集
/{prefix}:spec-plan                       # 零决策计划
/{prefix}:spec-impl                       # 按计划执行
/{prefix}:spec-review                     # 独立审查（随时可用）
```

> **提示**：`/{prefix}:spec-*` 内部调用 `/opsx:*`。状态存在 `openspec/` 目录。

## 配置

### 目录结构

```
~/.agents/skills/
└── {prefix}-{name}/
    └── SKILL.md          # 每条命令/技能都是 Codex 可发现的技能

~/.codex/
├── .{prefix}/            # 每个前缀独立配置桶
│   ├── config.toml       # 工具配置
│   ├── prompts/codex/    # 6 个专家提示词（analyzer / architect / debugger / optimizer / reviewer / tester）
│   ├── plans/            # /{prefix}:plan 生成的计划文件
│   └── backup/           # 覆盖前的备份
└── rules/                # Codex 全局路由规则
```

### MCP 配置

```bash
npx ccg-workflow menu  # 选择「配置 MCP」
```

**代码检索**（多选一）：
- **ace-tool** — 代码检索 `search_context`
- **fast-context** — Windsurf Fast Context，AI 驱动搜索，无需全量索引
- **ContextWeaver** — 本地混合搜索，需硅基流动 API Key（免费）

**辅助工具**（可选）：
- **Context7** — 获取最新库文档（自动安装）
- **Playwright** — 浏览器自动化 / 测试
- **DeepWiki** — 知识库查询
- **Exa** — 搜索引擎（需 API Key）

## 实用工具

```bash
npx ccg-workflow menu  # 选择「实用工具」
```

- **ccusage** — Codex 用量分析
- **CCometixLine** — 状态栏工具

## 更新 / 卸载

```bash
# 更新
npx ccg-workflow@latest            # npx 用户
npm install -g ccg-workflow@latest  # npm 全局用户

# 卸载
npx ccg-workflow  # 选择「卸载工作流」
npm uninstall -g ccg-workflow  # npm 全局用户需额外执行
```

## 参与贡献

欢迎贡献！请阅读 [CONTRIBUTING.md](./CONTRIBUTING.md) 了解开发指南。

想找一个入手点？查看标记为 [`good first issue`](https://github.com/fengshao1227/ccg-workflow/labels/good%20first%20issue) 的 Issue。

## 贡献者

<!-- readme: contributors -start -->
<table>
<tr>
    <td align="center"><a href="https://github.com/fengshao1227"><img src="https://avatars.githubusercontent.com/fengshao1227?v=4&s=100" width="100;" alt="fengshao1227"/><br /><sub><b>fengshao1227</b></sub></a></td>
    <td align="center"><a href="https://github.com/SXP-Simon"><img src="https://avatars.githubusercontent.com/SXP-Simon?v=4&s=100" width="100;" alt="SXP-Simon"/><br /><sub><b>SXP-Simon</b></sub></a></td>
    <td align="center"><a href="https://github.com/RebornQ"><img src="https://avatars.githubusercontent.com/RebornQ?v=4&s=100" width="100;" alt="RebornQ"/><br /><sub><b>RebornQ</b></sub></a></td>
    <td align="center"><a href="https://github.com/Sakuranda"><img src="https://avatars.githubusercontent.com/Sakuranda?v=4&s=100" width="100;" alt="Sakuranda"/><br /><sub><b>Sakuranda</b></sub></a></td>
    <td align="center"><a href="https://github.com/Mriris"><img src="https://avatars.githubusercontent.com/Mriris?v=4&s=100" width="100;" alt="Mriris"/><br /><sub><b>Mriris</b></sub></a></td>
    <td align="center"><a href="https://github.com/23q3"><img src="https://avatars.githubusercontent.com/23q3?v=4&s=100" width="100;" alt="23q3"/><br /><sub><b>23q3</b></sub></a></td>
    <td align="center"><a href="https://github.com/MrNine-666"><img src="https://avatars.githubusercontent.com/MrNine-666?v=4&s=100" width="100;" alt="MrNine-666"/><br /><sub><b>MrNine-666</b></sub></a></td>
</tr>
<tr>
    <td align="center"><a href="https://github.com/GGzili"><img src="https://avatars.githubusercontent.com/GGzili?v=4&s=100" width="100;" alt="GGzili"/><br /><sub><b>GGzili</b></sub></a></td>
</tr>
</table>
<!-- readme: contributors -end -->

## 致谢

- [UfoMiao/zcf](https://github.com/UfoMiao/zcf) — Git 工具灵感
- [GuDaStudio/skills](https://github.com/GuDaStudio/skills) — 技能路由设计
- [ace-tool](https://linux.do/t/topic/1344562) — MCP 工具

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=fengshao1227/ccg-workflow&type=timeline&legend=top-left)](https://www.star-history.com/#fengshao1227/ccg-workflow&type=timeline&legend=top-left)

## 联系方式

- **X (Twitter)**: [@CCG_Workflow](https://x.com/CCG_Workflow) — 更新动态、实战演示、使用技巧
- **邮箱**: [fengshao1227@gmail.com](mailto:fengshao1227@gmail.com) — 赞助、合作洽谈、开发交流
- **Issues**: [GitHub Issues](https://github.com/fengshao1227/ccg-workflow/issues) — Bug 反馈与功能建议
- **讨论区**: [GitHub Discussions](https://github.com/fengshao1227/ccg-workflow/discussions) — 问题咨询与社区交流

## License

MIT

---

v3.0.0（Codex-only）| [Issues](https://github.com/fengshao1227/ccg-workflow/issues) | [参与贡献](./CONTRIBUTING.md)
