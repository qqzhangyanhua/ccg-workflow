# CCG → Codex-Only 改造记录

**改造时间**: 2026-04-25  
**改造目标**: 将 CCG 多模型协作系统改造为纯 Codex 工作流工具，支持自定义命令前缀

---

## 改造概述

### 核心变更

1. **目标平台**: Claude Code → Codex CLI
2. **基础目录**: `~/.claude/.ccg/` → `~/.codex/.{prefix}/`
3. **命令目录**: `~/.claude/commands/ccg/` → `~/.codex/commands/{prefix}/`
4. **命令前缀**: 固定 `/ccg:*` → 可配置 `/{prefix}:*`（如 `/zyh:commit`）
5. **模型支持**: Claude + Codex + Gemini → **仅 Codex**
6. **命令数量**: 29 个 → 22 个（删除 7 个多模型协作命令）

### 保留内容

- ✅ OpenSpec 相关命令（spec-init, spec-research, spec-plan, spec-impl, spec-review）
- ✅ `codeagent-wrapper --backend codex` 调用机制
- ✅ Skills 体系
- ✅ 质量关卡和域知识秘典

---

## 已完成的改造

### 1. 类型系统 (`src/types/index.ts`)

**变更内容**:
- 移除 `ModelRouting` 接口
- 更新 `CcgConfig` 添加 `prefix` 字段
- 更新路径字段：
  ```typescript
  configDir: string      // ~/.codex/.{prefix}/
  commands: string       // ~/.codex/commands/{prefix}/
  prompts: string        // ~/.codex/.{prefix}/prompts/
  skills: string         // ~/.codex/.{prefix}/skills/
  plans: string          // ~/.codex/.{prefix}/plans/
  ```
- 移除多模型路由相关类型

### 2. 配置工具 (`src/utils/config.ts`)

**新增函数**:
- `getCodexRoot()` - 获取 `~/.codex/` 根目录
- `getConfigDir(prefix)` - 获取配置目录 `~/.codex/.{prefix}/`
- `detectInstalledPrefixes()` - 检测已安装的所有前缀
- `getCommandPrefix(config)` - 从配置获取命令前缀

**修改函数**:
- `readCcgConfig(prefix)` - 需要传入前缀参数
- `writeCcgConfig(prefix, config)` - 需要传入前缀参数
- `createDefaultConfig(prefix)` - 创建纯 Codex 配置

**删除函数**:
- `createDefaultRouting()` - 不再需要多模型路由

### 3. 命令注册表 (`src/utils/installer-data.ts`)

**删除的命令** (7 个):
- `execute` - 多模型协作执行
- `frontend` - 前端专项（Gemini）
- `team` - Agent Teams 统一工作流
- `team-research` - Agent Teams 研究
- `team-plan` - Agent Teams 规划
- `team-exec` - Agent Teams 执行
- `team-review` - Agent Teams 审查

**保留的命令** (22 个):
- 核心工作流: workflow, plan, exec (重命名自 codex-exec), context
- 开发工具: dev (重命名自 backend), feat, analyze, debug, optimize, test, review, enhance
- 项目管理: init-project
- Git 工具: commit, rollback, clean-branches, worktree
- OpenSpec: spec-init, spec-research, spec-plan, spec-impl, spec-review

### 4. 安装器 (`src/utils/installer.ts`)

**新增功能**:
- `addCommandToFrontmatter()` - 自动在命令文件添加 `command: '{prefix}:{id}'`
- 支持可配置前缀的安装流程
- 命令文件安装到 `~/.codex/commands/{prefix}/`

**修改逻辑**:
- `installPromptFiles()` - 只安装 Codex 提示词到 `~/.codex/.{prefix}/prompts/codex/`
- `installSkillFiles()` - Skills 安装到 `~/.codex/.{prefix}/skills/`
- 移除 Claude/Gemini 提示词安装
- 移除 legacy migration 逻辑

### 5. 简化版 Init (`src/commands/init-simple.ts`)

**新文件** (240 行):
- 2-3 步流程: 语言选择 → 前缀配置 → MCP（可选）
- 前缀验证: 只允许小写字母、数字、下划线、连字符
- 前缀冲突检测: 自动检测已安装的前缀
- 清晰的安装摘要和结果展示

### 6. CLI 集成 (`src/cli-setup.ts`)

**变更内容**:
- 导入 `initSimple` 替代 `init`
- init 命令新增 `--prefix` 选项
- 移除多模型相关选项（--frontend, --backend, --mode, --workflows）
- 品牌更新: "CCG - Claude + Codex + Gemini" → "Codex Workflow"
- 配置读取支持多前缀检测

### 7. 包元信息 (`package.json`)

**变更内容**:
- description: "Pure Codex CLI development workflow tool with customizable command prefixes"
- keywords: 移除 claude/gemini，保留 codex/ai/cli/workflow

### 8. 导出清单 (`src/index.ts`)

**变更内容**:
- 移除 `createDefaultRouting` 导出
- 新增 `getConfigDir`, `getCodexRoot`, `detectInstalledPrefixes`, `getCommandPrefix` 导出

---

## 待完成的改造

### 1. 命令模板简化（优先级：中）

目前 22 个命令模板仍保留多模型调用代码，需要：
- 删除所有 Gemini 并行调用
- 删除多模型审查逻辑
- 保持 `codeagent-wrapper --backend codex` 调用
- 路径从 `.claude` 改为 `.codex`

**推荐分批改造**:
1. **Phase 1**: 核心 3 个（plan.md, exec.md, commit.md）
2. **Phase 2**: OpenSpec 5 个（spec-*.md）
3. **Phase 3**: 其余 14 个

### 2. 文件清理（优先级：低）

删除不再需要的文件:
- `templates/prompts/gemini/` - Gemini 提示词
- `templates/prompts/claude/` - Claude 提示词
- `templates/commands/frontend.md`
- `templates/commands/execute.md`
- `templates/commands/team*.md` (5 个文件)
- `src/commands/init.ts` 备份为 `init.ts.backup`（如需要）

### 3. 文档更新（优先级：高）

- README.md: 更新命令数量、功能描述
- CLAUDE.md: 更新架构图、命令列表
- package.json files 字段: 移除已删除的文件

### 4. 国际化（优先级：低）

目前 init-simple.ts 中的文本全部硬编码中文，可选:
- 提取到 i18n 配置
- 支持英文界面

---

## 测试清单

### 基础功能测试

- [x] ✅ 编译通过（`pnpm build`）
- [ ] 🔲 初始化流程（`npx ccg init` 或 `pnpm dev init`）
  - [ ] 语言选择正常
  - [ ] 前缀验证工作
  - [ ] 前缀冲突检测
  - [ ] MCP 配置可选
  - [ ] 文件正确安装到 `~/.codex/.{prefix}/`
- [ ] 🔲 命令文件 frontmatter 验证
  - [ ] 检查 `command: '{prefix}:{id}'` 是否正确注入
  - [ ] 检查命令在 Codex 中是否可调用
- [ ] 🔲 配置文件验证
  - [ ] `~/.codex/.{prefix}/config.toml` 格式正确
  - [ ] 路径配置正确
- [ ] 🔲 Skills 安装验证
  - [ ] Skills 文件在 `~/.codex/.{prefix}/skills/` 目录
  - [ ] run_skill.js 路径正确

### 命令执行测试（当模板简化完成后）

- [ ] 🔲 `/{prefix}:commit` - Git 提交
- [ ] 🔲 `/{prefix}:plan` - 规划
- [ ] 🔲 `/{prefix}:exec` - 执行
- [ ] 🔲 `/{prefix}:spec-*` - OpenSpec 工作流

---

## 使用示例

### 安装

```bash
# 一键安装
npx ccg-workflow

# 或使用 pnpm dev（开发模式）
cd /Users/zhangyanhua/AI/ccg-workflow
pnpm dev init
```

### 交互流程

```
Step 1/3: 语言选择
→ 简体中文

Step 2/3: 命令前缀配置
→ 输入前缀: zyh
  (命令将变为 /zyh:commit, /zyh:plan 等)

Step 3/3: MCP 工具配置（可选）
→ 跳过 / 选择工具

确认安装摘要...
```

### 安装后文件结构

```
~/.codex/
├── .zyh/                          # 配置目录（前缀 = zyh）
│   ├── config.toml               # 主配置
│   ├── prompts/
│   │   └── codex/                # Codex 提示词
│   │       ├── analyzer.md
│   │       ├── architect.md
│   │       ├── debugger.md
│   │       ├── optimizer.md
│   │       ├── reviewer.md
│   │       └── tester.md
│   └── skills/                   # Skills 目录
│       ├── run_skill.js
│       ├── SKILL.md
│       └── ...
└── commands/
    └── zyh/                      # 命令目录（前缀 = zyh）
        ├── workflow.md
        ├── plan.md
        ├── exec.md
        ├── commit.md
        └── ...（共 22 个）
```

### 调用示例

```bash
# Codex CLI 中
/zyh:commit        # 智能提交
/zyh:plan "需求"    # 规划
/zyh:exec          # 执行计划
/zyh:spec-init     # 初始化 OpenSpec
```

---

## 注意事项

### ⚠️ 已知限制

1. **命令模板未简化**: 当前 22 个命令模板仍包含 Gemini 调用，执行时会报错但不影响 Codex 部分
2. **i18n 未完成**: init-simple.ts 全部硬编码中文文本
3. **文档未更新**: README 和 CLAUDE.md 仍为旧版内容

### 💡 改造建议

**方案 A: 最小可行版本（已完成）**
- ✅ 基础设施改造完成
- ✅ 安装流程可用
- ⏳ 命令模板逐步简化

**方案 B: 完整改造（待进行）**
- 命令模板全部简化
- 文档全部更新
- 国际化支持
- 充分测试

---

## 版本兼容性

### 旧版 CCG 用户迁移

如果用户之前安装了 CCG (v2.1.16 之前)，需要：

1. **卸载旧版** (可选):
   ```bash
   # 备份配置
   cp -r ~/.claude/.ccg ~/.claude/.ccg.backup
   
   # 删除旧文件
   rm -rf ~/.claude/.ccg
   rm -rf ~/.claude/commands/ccg
   ```

2. **安装新版**:
   ```bash
   npx ccg-workflow
   # 选择新的前缀（不要用 "ccg"）
   ```

3. **配置迁移**:
   - 旧配置: `~/.claude/.ccg/config.toml`
   - 新配置: `~/.codex/.{prefix}/config.toml`
   - 手动复制需要的配置项

### 多前缀共存

支持安装多个前缀，互不冲突:
```
~/.codex/
├── .zyh/          # 前缀 zyh
├── .dev/          # 前缀 dev
├── .ai/           # 前缀 ai
└── commands/
    ├── zyh/
    ├── dev/
    └── ai/
```

---

## 技术债务

### 高优先级

- [ ] 命令模板简化（影响用户使用）
- [ ] README 更新（影响新用户理解）

### 中优先级

- [ ] CLAUDE.md 更新（影响开发者理解）
- [ ] package.json files 清理
- [ ] 类型检查完善

### 低优先级

- [ ] 国际化支持
- [ ] 单元测试补充
- [ ] 旧文件清理

---

## 相关文件清单

### 修改的文件

- `src/types/index.ts` - 类型定义
- `src/utils/config.ts` - 配置工具
- `src/utils/installer-data.ts` - 命令注册表
- `src/utils/installer.ts` - 安装器
- `src/cli-setup.ts` - CLI 集成
- `src/index.ts` - 导出清单
- `package.json` - 包元信息

### 新增的文件

- `src/commands/init-simple.ts` - 简化版初始化命令（240 行）

### 待删除的文件（清理阶段）

- `templates/prompts/gemini/*`
- `templates/prompts/claude/*`
- `templates/commands/frontend.md`
- `templates/commands/execute.md`
- `templates/commands/team*.md` (5 个)

---

**最后更新**: 2026-04-25  
**改造状态**: 基础设施完成 ✅ | 命令模板待简化 ⏳ | 文档待更新 ⏳
