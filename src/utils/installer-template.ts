import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import fs from 'fs-extra'
import { dirname, join } from 'pathe'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

/**
 * Find package root by looking for package.json up the directory tree.
 * Validates that the found root contains a templates/ directory.
 */
function findPackageRoot(startDir: string): string {
  let dir = startDir
  for (let i = 0; i < 10; i++) {
    if (fs.existsSync(join(dir, 'package.json'))) {
      if (fs.existsSync(join(dir, 'templates'))) {
        return dir
      }
    }
    const parent = dirname(dir)
    if (parent === dir) break
    dir = parent
  }

  console.error(
    `[Codex Workflow] ⚠ PACKAGE_ROOT resolution failed: could not find package.json with templates/ directory.\n`
    + `  Start dir: ${startDir}\n`
    + `  Last checked: ${dir}\n`
    + `  This will cause skills/prompts to not be installed.`,
  )
  return startDir
}

export const PACKAGE_ROOT = findPackageRoot(__dirname)

// ═══════════════════════════════════════════════════════
// MCP provider registry
// ═══════════════════════════════════════════════════════

const MCP_PROVIDERS: Record<string, { tool: string, param: string }> = {
  'context7': { tool: 'mcp__context7__search', param: 'query' },
  'ace-tool': { tool: 'mcp__ace-tool__search_context', param: 'query' },
  'ace-tool-rs': { tool: 'mcp__ace-tool__search_context', param: 'query' },
  'contextweaver': { tool: 'mcp__contextweaver__codebase-retrieval', param: 'information_request' },
  'fast-context': { tool: 'mcp__fast-context__fast_context_search', param: 'query' },
}

/**
 * Replace template variables in content based on user configuration.
 * Codex-only 模式下，此函数已大幅简化：只处理 MCP 工具名注入。
 */
export function injectConfigVariables(content: string, config: {
  mcpProvider?: string
  // 保留兼容字段（旧调用方仍传入），但已不再使用
  routing?: unknown
  liteMode?: boolean
}): string {
  let processed = content

  // MCP tool injection
  const mcpProvider = config.mcpProvider || 'context7'
  if (mcpProvider === 'skip' || mcpProvider === 'none') {
    processed = processed.replace(/,\s*\{\{MCP_SEARCH_TOOL\}\}/g, '')
    processed = processed.replace(
      /```\n\{\{MCP_SEARCH_TOOL\}\}[\s\S]*?\n```/g,
      '> MCP 未配置。使用 `Glob` 定位文件 + `Grep` 搜索关键符号 + `Read` 读取文件内容。',
    )
    processed = processed.replace(/`\{\{MCP_SEARCH_TOOL\}\}`/g, '`Glob + Grep`（MCP 未配置）')
    processed = processed.replace(/\{\{MCP_SEARCH_TOOL\}\}/g, 'Glob + Grep')
    processed = processed.replace(/\{\{MCP_SEARCH_PARAM\}\}/g, '')
  }
  else {
    const provider = MCP_PROVIDERS[mcpProvider] ?? MCP_PROVIDERS.context7
    processed = processed.replace(/\{\{MCP_SEARCH_TOOL\}\}/g, provider.tool)
    processed = processed.replace(/\{\{MCP_SEARCH_PARAM\}\}/g, provider.param)
  }

  return processed
}

/**
 * Replace ~ paths in template content with absolute paths.
 * Codex-only 模式下，路径基底是 ~/.codex/.
 */
export function replaceHomePathsInTemplate(content: string, installDir: string): string {
  const userHome = homedir()
  // installDir 通常是 ~/.codex
  const toForwardSlash = (path: string) => path.replace(/\\/g, '/')

  let processed = content

  // 替换 ~/.codex 为绝对路径
  processed = processed.replace(/~\/\.codex/g, toForwardSlash(installDir))
  // 替换其余 ~/ 为用户 home
  processed = processed.replace(/~\//g, `${toForwardSlash(userHome)}/`)

  return processed
}
