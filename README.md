# CCG - Claude + Codex + Gemini Multi-Model Collaboration

<div align="center">

<img src="assets/logo/ccg-logo-cropped.png" alt="CCG Workflow" width="400">

[![GitHub stars](https://img.shields.io/github/stars/fengshao1227/ccg-workflow?style=social)](https://github.com/fengshao1227/ccg-workflow)
[![NPM Downloads](https://img.shields.io/npm/dt/ccg-workflow?style=flat-square&color=blue)](https://www.npmjs.com/package/ccg-workflow)
[![npm version](https://img.shields.io/npm/v/ccg-workflow.svg)](https://www.npmjs.com/package/ccg-workflow)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Claude Code](https://img.shields.io/badge/Claude%20Code-Compatible-green.svg)](https://claude.ai/code)
[![Tests](https://img.shields.io/badge/Tests-139%20passed-brightgreen.svg)]()
[![Follow on X](https://img.shields.io/badge/X-@CCG__Workflow-black?logo=x&logoColor=white)](https://x.com/CCG_Workflow)
![star](https://atomgit.com/fengshao1227/ccg-workflow/star/badge.svg)

[简体中文](./README.zh-CN.md) | English

</div>

## ♥️ Sponsor

[![302.AI](assets/sponsors/302.ai-en.jpg)](https://share.302.ai/oUDqQ6)

[302.AI](https://share.302.ai/oUDqQ6) is a pay-as-you-go enterprise AI resource hub that offers the latest and most comprehensive AI models and APIs on the market, along with a variety of ready-to-use online AI applications.

---

[**n1n.ai**](https://api.n1n.ai/register?channel=c_ivgzug0w) — Global LLM API Gateway. One API Key to access 500+ top AI models (GPT-5, Claude 4.5, Gemini 3 Pro, and more).

---

A pure **Codex CLI** workflow enhancer. 22 production-grade slash commands + 100+ skills, installed under a configurable namespace into Codex's native skill directory.

## Why Codex Workflow?

- **Configurable prefix** — `--prefix zyh` produces `/zyh:plan`, `/zyh:exec`, etc. Multiple isolated configs co-exist.
- **Native Codex integration** — Skills land in `~/.agents/skills/{prefix}-{name}/SKILL.md`, the actual Codex discovery path.
- **22 slash commands** — Planning, execution, OPSX spec-driven, git workflow, code review, prompt enhancement.
- **Spec-driven development** — Integrates [OPSX](https://github.com/fission-ai/opsx) to turn vague requirements into verifiable constraints.
- **No multi-model overhead** — One CLI, one engine, zero wrapper binaries.

## Quick Start

### Prerequisites

| Dependency | Required | Notes |
|------------|----------|-------|
| **Node.js 20+** | Yes | `ora@9.x` requires Node >= 20 |
| **Codex CLI** | Yes | The runtime that consumes the installed skills |

### Installation

```bash
# Default prefix "codex" → /codex:plan, /codex:exec, ...
npx ccg-workflow init

# Custom prefix → /zyh:plan, /zyh:exec, ...
npx ccg-workflow init --prefix zyh
```

On first run you can pick a language (English / Chinese) and an optional MCP search tool.

## Commands

> Replace `{prefix}` below with whatever you chose at install time (default: `codex`).

### Development Workflow

| Command | Description |
|---------|-------------|
| `/{prefix}:workflow` | Full 5-phase Codex workflow (research → plan → execute → test → review) |
| `/{prefix}:plan` | Deep planning: context retrieval + analysis → step-by-step plan |
| `/{prefix}:codex-exec` | Execute a saved plan file end-to-end |
| `/{prefix}:feat` | Smart feature development (auto-detect plan vs implement) |
| `/{prefix}:backend` | General development task (5-phase flow) |
| `/{prefix}:enhance` | Built-in prompt enhancer |

### Analysis & Quality

| Command | Description |
|---------|-------------|
| `/{prefix}:analyze` | Technical analysis (read-only) |
| `/{prefix}:debug` | Diagnose root cause + apply fix |
| `/{prefix}:optimize` | Performance / readability / testability refactor |
| `/{prefix}:test` | Unit / integration test generation |
| `/{prefix}:review` | Code review (defaults to current git diff) |

### OPSX Spec-Driven

| Command | Description |
|---------|-------------|
| `/{prefix}:spec-init` | Initialize OpenSpec environment |
| `/{prefix}:spec-research` | Requirements → constraints |
| `/{prefix}:spec-plan` | Zero-decision executable plan |
| `/{prefix}:spec-impl` | Execute the plan + archive |
| `/{prefix}:spec-review` | Independent implementation review |

### Git Tools

| Command | Description |
|---------|-------------|
| `/{prefix}:commit` | Smart commit (Conventional Commit format) |
| `/{prefix}:rollback` | Interactive rollback |
| `/{prefix}:clean-branches` | Clean merged / stale branches |
| `/{prefix}:worktree` | Worktree management |

### Project Setup

| Command | Description |
|---------|-------------|
| `/{prefix}:init` | Initialize project AI context (CLAUDE.md / AGENTS.md) |
| `/{prefix}:context` | Project context management (.context/ init, log, compress, history) |

## Workflow Guides

### Planning & Execution Separation

```bash
# 1. Generate an executable plan (read-only)
/{prefix}:plan implement user authentication

# 2. Review and tweak the plan in .codex/plan/user-auth.md

# 3. Execute the plan end-to-end
/{prefix}:codex-exec .codex/plan/user-auth.md
```

### OPSX Spec-Driven Workflow

Integrates [OPSX architecture](https://github.com/fission-ai/opsx) to turn requirements into constraints, eliminating AI improvisation:

```bash
/{prefix}:spec-init                          # Initialize OpenSpec environment
/{prefix}:spec-research implement user auth  # Research → constraints
/{prefix}:spec-plan                          # Zero-decision plan
/{prefix}:spec-impl                          # Execute the plan
/{prefix}:spec-review                        # Independent review (anytime)
```

> **Tip**: `/{prefix}:spec-*` commands internally call `/opsx:*`. State is persisted in the `openspec/` directory.

## Configuration

### Directory Structure

```
~/.agents/skills/
└── {prefix}-{name}/
    └── SKILL.md          # Each command/skill becomes a discoverable Codex skill

~/.codex/
├── .{prefix}/            # Per-prefix config bucket
│   ├── config.toml       # Tool configuration
│   ├── prompts/codex/    # 6 expert prompts (analyzer / architect / debugger / optimizer / reviewer / tester)
│   ├── plans/            # Plan files generated by /{prefix}:plan
│   └── backup/           # Pre-overwrite backups
└── rules/                # Global Codex routing rules
```

### MCP Configuration

```bash
npx ccg-workflow menu  # Select "Configure MCP"
```

**Code retrieval** (choose one):
- **ace-tool** — Code search via `search_context`
- **fast-context** — Windsurf Fast Context, AI-powered search without full-repo indexing
- **ContextWeaver** — Local hybrid search, requires SiliconFlow API Key (free)

**Optional tools**:
- **Context7** — Latest library documentation (auto-installed)
- **Playwright** — Browser automation / testing
- **DeepWiki** — Knowledge base queries
- **Exa** — Search engine (requires API Key)

## Utilities

```bash
npx ccg-workflow menu  # Select "Tools"
```

- **ccusage** — Codex usage analytics
- **CCometixLine** — Status bar tool

## Update / Uninstall

```bash
# Update
npx ccg-workflow@latest            # npx users
npm install -g ccg-workflow@latest  # npm global users

# Uninstall
npx ccg-workflow  # Select "Uninstall"
npm uninstall -g ccg-workflow  # npm global users need this extra step
```

## Contributing

We welcome contributions! See [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines.

Looking for a place to start? Check out issues labeled [`good first issue`](https://github.com/fengshao1227/ccg-workflow/labels/good%20first%20issue).

## Contributors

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

## Credits

- [UfoMiao/zcf](https://github.com/UfoMiao/zcf) — Git tools inspiration
- [GuDaStudio/skills](https://github.com/GuDaStudio/skills) — Skill routing design
- [ace-tool](https://linux.do/t/topic/1344562) — MCP tool

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=fengshao1227/ccg-workflow&type=timeline&legend=top-left)](https://www.star-history.com/#fengshao1227/ccg-workflow&type=timeline&legend=top-left)

## Contact

- **X (Twitter)**: [@CCG_Workflow](https://x.com/CCG_Workflow) — Updates, demos, and tips
- **Email**: [fengshao1227@gmail.com](mailto:fengshao1227@gmail.com) — Sponsorship, collaboration, or development ideas
- **Issues**: [GitHub Issues](https://github.com/fengshao1227/ccg-workflow/issues) — Bug reports and feature requests
- **Discussions**: [GitHub Discussions](https://github.com/fengshao1227/ccg-workflow/discussions) — Questions and community chat

## License

MIT

---

v3.0.0 (Codex-only) | [Issues](https://github.com/fengshao1227/ccg-workflow/issues) | [Contributing](./CONTRIBUTING.md)
