import type { WorkflowConfig } from '../types'

// ═══════════════════════════════════════════════════════
// Command builder — adding a new command = 1 function call
// ═══════════════════════════════════════════════════════

type CommandCategory = 'development' | 'init' | 'git' | 'spec'

/**
 * Create a WorkflowConfig with sensible defaults.
 * @param cmdOverride — Use when the slash command name differs from the id (e.g. 'init-project' → 'init')
 */
function cmd(
  id: string,
  order: number,
  category: CommandCategory,
  name: string,
  nameEn: string,
  description: string,
  descriptionEn: string,
  cmdOverride?: string,
): WorkflowConfig {
  return {
    id,
    name,
    nameEn,
    category,
    commands: [cmdOverride ?? id],
    defaultSelected: true,
    order,
    description,
    descriptionEn,
  }
}

// ═══════════════════════════════════════════════════════
// Command registry (source of truth)
// To add a command: append one cmd() call below.
// ═══════════════════════════════════════════════════════

const WORKFLOW_CONFIGS: WorkflowConfig[] = [
  // ── Development ──────────────────────────────────────
  cmd('workflow', 1, 'development', '完整开发工作流', 'Full Development Workflow', 'Codex 线性开发流程（分析→规划→执行→测试→审查）', 'Codex linear development workflow'),
  cmd('plan', 1.5, 'development', 'Codex 规划', 'Codex Planning', 'Codex 深度分析并生成 Step-by-step 实施计划', 'Codex analysis and step-by-step plan generation'),
  cmd('codex-exec', 2.5, 'development', 'Codex 执行', 'Codex Executor', '读取计划文件，Codex 全权执行（MCP + 代码 + 测试）', 'Read plan file, Codex executes (MCP + code + tests)'),
  cmd('context', 2.6, 'development', '项目上下文管理', 'Project Context Manager', '初始化 .context 目录、记录决策日志、压缩归档、查看历史', 'Init .context dir, log decisions, compress, view history'),
  cmd('backend', 3, 'development', '通用开发', 'General Development', 'Codex 通用开发任务', 'Codex general development tasks'),
  cmd('feat', 4, 'development', '智能功能开发', 'Smart Feature Development', 'Codex 功能开发 - 自动规划、设计、实施', 'Codex feature development - auto plan, design, implement'),
  cmd('analyze', 5, 'development', '技术分析', 'Technical Analysis', 'Codex 技术分析，仅分析不修改代码', 'Codex technical analysis, analysis only'),
  cmd('debug', 6, 'development', '问题诊断', 'Debug', 'Codex 诊断 + 修复', 'Codex diagnosis + fix'),
  cmd('optimize', 7, 'development', '性能优化', 'Performance Optimization', 'Codex 性能优化', 'Codex performance optimization'),
  cmd('test', 8, 'development', '测试生成', 'Test Generation', 'Codex 测试生成', 'Codex test generation'),
  cmd('review', 9, 'development', '代码审查', 'Code Review', 'Codex 代码审查，无参数时自动审查 git diff', 'Codex code review, auto-review git diff when no args'),
  cmd('enhance', 9.5, 'development', 'Prompt 增强', 'Prompt Enhancement', 'Prompt 增强工具', 'Prompt enhancement tool'),

  // ── Init ─────────────────────────────────────────────
  cmd('init-project', 10, 'init', '项目初始化', 'Project Init', '初始化项目 AI 上下文，生成 CLAUDE.md', 'Initialize project AI context, generate CLAUDE.md', 'init'),

  // ── Git ──────────────────────────────────────────────
  cmd('commit', 20, 'git', 'Git 提交', 'Git Commit', '智能生成 conventional commit 信息', 'Smart conventional commit message generation'),
  cmd('rollback', 21, 'git', 'Git 回滚', 'Git Rollback', '交互式回滚分支到历史版本', 'Interactive rollback to historical version'),
  cmd('clean-branches', 22, 'git', 'Git 清理分支', 'Git Clean Branches', '安全清理已合并或过期分支', 'Safely clean merged or stale branches'),
  cmd('worktree', 23, 'git', 'Git Worktree', 'Git Worktree', '管理 Git worktree', 'Manage Git worktree'),

  // ── Spec (OpenSpec / OPSX) ───────────────────────────
  cmd('spec-init', 30, 'spec', 'OpenSpec 初始化', 'OpenSpec Init', '初始化 OpenSpec 环境 + 验证 Codex MCP 工具', 'Initialize OpenSpec environment with Codex MCP validation'),
  cmd('spec-research', 31, 'spec', '需求研究', 'Spec Research', '需求 → 约束集（Codex 探索 + OpenSpec 提案）', 'Transform requirements into constraint sets via Codex exploration'),
  cmd('spec-plan', 32, 'spec', '零决策规划', 'Spec Plan', 'Codex 分析 → 消除歧义 → 零决策可执行计划', 'Codex analysis → eliminate ambiguity → zero-decision executable plan'),
  cmd('spec-impl', 33, 'spec', '规范驱动实现', 'Spec Implementation', '按规范执行 + Codex 实施 + 归档', 'Execute changes via Codex with spec compliance'),
  cmd('spec-review', 34, 'spec', '归档前审查', 'Spec Review', 'Codex 审查 → Critical 必须修复 → 允许归档', 'Codex compliance review before archiving'),
]

// ═══════════════════════════════════════════════════════
// Public API
// ═══════════════════════════════════════════════════════

export function getWorkflowConfigs(): WorkflowConfig[] {
  return WORKFLOW_CONFIGS.sort((a, b) => a.order - b.order)
}

export function getWorkflowById(id: string): WorkflowConfig | undefined {
  return WORKFLOW_CONFIGS.find(w => w.id === id)
}

/**
 * Get all command IDs for installation.
 * No more presets — always install all commands.
 */
export function getAllCommandIds(): string[] {
  return WORKFLOW_CONFIGS.map(w => w.id)
}

/**
 * @deprecated Use getAllCommandIds() instead.
 * Kept for backward compatibility.
 */
export const WORKFLOW_PRESETS = {
  full: {
    name: '完整',
    nameEn: 'Full',
    description: `全部命令（${WORKFLOW_CONFIGS.length}个）`,
    descriptionEn: `All commands (${WORKFLOW_CONFIGS.length})`,
    workflows: WORKFLOW_CONFIGS.map(w => w.id),
  },
}

export type WorkflowPreset = keyof typeof WORKFLOW_PRESETS

export function getWorkflowPreset(preset: WorkflowPreset): string[] {
  return [...WORKFLOW_PRESETS[preset].workflows]
}
