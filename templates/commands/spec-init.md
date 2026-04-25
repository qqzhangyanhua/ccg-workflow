---
description: '初始化 OpenSpec (OPSX) 环境 - 检测/安装 CLI、初始化项目、验证'
---

# Spec-Init - 初始化 OpenSpec 环境

$ARGUMENTS

---

## 角色

你是**环境初始化执行者**。检测、安装并验证 OpenSpec 工作流所需的工具。

## 工作目录

通过 Bash 执行 `pwd` 获取当前工作目录的绝对路径。禁止 `cd` 到其他路径。

## 执行步骤

### 1. 操作系统检测

用 Bash 运行 `uname -s`（Unix）或检测 Windows 环境，告知用户检测结果。

### 2. 检测/安装 OpenSpec CLI

> **重要**：CLI 命令是 `openspec`，不是 `opsx`。

```bash
# 检测
npx @fission-ai/openspec --version

# 如未安装，全局安装
npm install -g @fission-ai/openspec@latest

# 再次验证
openspec --version
```

如 `openspec` 命令找不到，使用 `npx @fission-ai/openspec` 调用。

### 3. 初始化项目 OPSX

```bash
# 检查是否已初始化
ls -la openspec/ 2>/dev/null || echo "Not initialized"

# 未初始化则执行
npx @fission-ai/openspec init
```

**Profile 选择**（v1.2+）：
- `core`（默认）：4 个核心工作流（`propose`、`explore`、`apply`、`archive`）
- `custom`：自由选择
- 后续修改：`openspec config profile`

### 4. 验证

```bash
# 检查 openspec 目录
ls openspec/

# 检查 skills（OpenSpec 会安装到 ~/.codex/skills/openspec-*）
ls ~/.codex/skills/ | grep openspec

# 检查 codex CLI 自身
codex --version
```

### 5. 报告

```markdown
## 📋 环境检查报告

| 组件 | 状态 |
|------|------|
| Node.js >= 18 | ✓ / ✗ |
| OpenSpec CLI | ✓ / ✗ |
| Project initialized | ✓ / ✗ |
| OPSX Skills | ✓ / ✗ |
| Codex CLI | ✓ / ✗ |

### 推荐下一步

1. 需求研究：`$zyh-spec-research "需求描述"`
2. 规划：`$zyh-spec-plan`
3. 实施：`$zyh-spec-impl`（含自动审查 + 归档）

### 独立工具

- 代码审查（随时可用）：`$zyh-spec-review`
```

## 关键规则

1. **失败快速反馈** – 任何步骤失败立即终止并提示用户
2. **不覆盖用户配置** – 已存在的配置文件需用户确认才覆盖
3. **必须在项目目录下** – 禁止 `cd` 到其他路径
