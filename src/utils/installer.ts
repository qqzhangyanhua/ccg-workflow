import type { InstallResult } from '../types'
import { homedir } from 'node:os'
import ansis from 'ansis'
import fs from 'fs-extra'
import { basename, join } from 'pathe'
import { getWorkflowById } from './installer-data'
import { PACKAGE_ROOT, injectConfigVariables, replaceHomePathsInTemplate } from './installer-template'
import { installSkillCommands } from './skill-registry'

/**
 * Codex 使用 ~/.agents/skills/ 作为统一的 skill 发现目录。
 * 所有 zyh 命令和 skills 都安装到这里，格式：
 *   ~/.agents/skills/{prefix}-{name}/SKILL.md → $prefix-name
 */
function getAgentsSkillsDir(): string {
  return join(homedir(), '.agents', 'skills')
}

/**
 * 把命令模板（templates/commands/*.md）转换为 Codex Skill 格式。
 * Codex SKILL.md 必需 frontmatter: name + description。
 * 命令模板已有 description，需要注入 name 字段。
 */
function commandTemplateToSkill(content: string, skillName: string): string {
  const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/)
  if (frontmatterMatch) {
    const frontmatter = frontmatterMatch[1]
    // 已有 name 字段就替换，否则注入
    if (/^name:/m.test(frontmatter)) {
      const replaced = frontmatter.replace(/^name:.*$/m, `name: ${skillName}`)
      return content.replace(/^---\n[\s\S]*?\n---/, `---\n${replaced}\n---`)
    }
    const newFrontmatter = `name: ${skillName}\n${frontmatter}`
    return content.replace(/^---\n[\s\S]*?\n---/, `---\n${newFrontmatter}\n---`)
  }
  // 无 frontmatter，添加完整的
  return `---\nname: ${skillName}\ndescription: ${skillName}\n---\n\n${content}`
}

/**
 * 清洗 skill 模板的 frontmatter，使之符合 Codex 标准。
 * 删除 ccg 自定义字段：license, compatibility, user-invocable, disable-model-invocation
 * 替换 name 字段加上 prefix（避免命名冲突）。
 */
function sanitizeSkillFrontmatter(content: string, prefix: string): string {
  const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/)
  if (!frontmatterMatch) {
    // 没有 frontmatter 就跳过（不应该出现在 SKILL.md 里）
    return content
  }

  const lines = frontmatterMatch[1].split('\n')
  const cleaned: string[] = []
  let originalName = ''

  // 跳过 ccg 特有字段
  const stripFields = new Set(['license', 'compatibility', 'user-invocable', 'disable-model-invocation'])
  for (const line of lines) {
    const m = line.match(/^([a-zA-Z][a-zA-Z0-9-]*)\s*:/)
    if (m) {
      const key = m[1]
      if (key === 'name') {
        originalName = line.split(':').slice(1).join(':').trim()
        cleaned.push(`name: ${prefix}-${originalName}`)
        continue
      }
      if (stripFields.has(key)) continue
    }
    cleaned.push(line)
  }

  // 如果没有 name 字段，添加（fallback 用 prefix-skill）
  if (!originalName) {
    cleaned.unshift(`name: ${prefix}-skill`)
  }

  return content.replace(/^---\n[\s\S]*?\n---/, `---\n${cleaned.join('\n')}\n---`)
}

// ═══════════════════════════════════════════════════════
// Re-exports — all consumers import from './installer'
// These re-exports preserve backward compatibility.
// ═══════════════════════════════════════════════════════

export {
  getAllCommandIds,
  getWorkflowById,
  getWorkflowConfigs,
  getWorkflowPreset,
  WORKFLOW_PRESETS,
} from './installer-data'
export type { WorkflowPreset } from './installer-data'

export { injectConfigVariables } from './installer-template'

export {
  installAceTool,
  installAceToolRs,
  installContextWeaver,
  installFastContext,
  installMcpServer,
  syncMcpToCodex,
  syncMcpToGemini,
  uninstallAceTool,
  uninstallContextWeaver,
  uninstallFastContext,
  uninstallMcpServer,
} from './installer-mcp'
export type { ContextWeaverConfig } from './installer-mcp'

export {
  removeFastContextPrompt,
  writeFastContextPrompt,
} from './installer-prompt'

export {
  collectInvocableSkills,
  collectSkills,
  parseFrontmatter,
} from './skill-registry'
export type { SkillMeta } from './skill-registry'

// ═══════════════════════════════════════════════════════
// Binary version tracking
// ═══════════════════════════════════════════════════════

/**
 * Expected codeagent-wrapper binary version.
 * Must match the `version` constant in codeagent-wrapper/main.go.
 * When this differs from the installed binary, update triggers re-download.
 */
const EXPECTED_BINARY_VERSION = '5.10.0'

// ═══════════════════════════════════════════════════════
// Install context — shared across sub-functions
// ═══════════════════════════════════════════════════════

interface InstallConfig {
  routing: {
    mode: string
    frontend: { models: string[], primary: string }
    backend: { models: string[], primary: string }
    review: { models: string[] }
    geminiModel?: string
  }
  liteMode: boolean
  mcpProvider: string
  skipImpeccable?: boolean
}

interface InstallContext {
  installDir: string
  prefix: string            // 命令前缀（如 'zyh'）
  force: boolean
  config: InstallConfig
  templateDir: string
  result: InstallResult
}

// ═══════════════════════════════════════════════════════
// Binary download
// ═══════════════════════════════════════════════════════

const GITHUB_REPO = 'fengshao1227/ccg-workflow'
const RELEASE_TAG = 'preset'

/** Download sources: R2 CDN first (China-friendly) → GitHub fallback (global) */
const BINARY_SOURCES = [
  { name: 'Cloudflare CDN', url: 'https://github.20031227.xyz/preset', timeoutMs: 30_000 },
  { name: 'GitHub Release', url: `https://github.com/${GITHUB_REPO}/releases/download/${RELEASE_TAG}`, timeoutMs: 120_000 },
]

/**
 * Download binary from a single URL with retry.
 * Uses curl for proxy support (reads HTTPS_PROXY / ALL_PROXY env vars automatically).
 * Falls back to Node.js fetch if curl is unavailable.
 */
async function downloadFromUrl(url: string, destPath: string, timeoutMs: number, maxAttempts = 2): Promise<boolean> {
  const timeoutSec = Math.ceil(timeoutMs / 1000)

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      // Prefer curl — auto-reads HTTPS_PROXY / ALL_PROXY for proxy support
      const { execSync } = await import('node:child_process')
      execSync(
        `curl -fsSL --max-time ${timeoutSec} -o "${destPath}" "${url}"`,
        { stdio: 'pipe', timeout: timeoutMs + 5000 },
      )

      if (process.platform !== 'win32') {
        await fs.chmod(destPath, 0o755)
      }
      return true
    }
    catch {
      // curl failed — try Node.js fetch as fallback (no proxy support)
      try {
        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(), timeoutMs)

        const response = await fetch(url, { redirect: 'follow', signal: controller.signal })
        if (!response.ok) {
          clearTimeout(timer)
          if (attempt < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, attempt * 2000))
            continue
          }
          return false
        }

        const buffer = Buffer.from(await response.arrayBuffer())
        clearTimeout(timer)

        await fs.writeFile(destPath, buffer)
        if (process.platform !== 'win32') {
          await fs.chmod(destPath, 0o755)
        }
        return true
      }
      catch {
        if (attempt < maxAttempts) {
          await new Promise(resolve => setTimeout(resolve, attempt * 2000))
          continue
        }
        return false
      }
    }
  }
  return false
}

/**
 * Download codeagent-wrapper binary with dual-source fallback.
 * Strategy: R2 mirror (60s) → GitHub Release (120s). Uses curl for proxy support.
 */
async function downloadBinaryFromRelease(binaryName: string, destPath: string): Promise<boolean> {
  for (const source of BINARY_SOURCES) {
    const url = `${source.url}/${binaryName}`
    const ok = await downloadFromUrl(url, destPath, source.timeoutMs)
    if (ok) return true
  }
  return false
}

// ═══════════════════════════════════════════════════════
// Shared file-copy helper
// ═══════════════════════════════════════════════════════

/**
 * Copy .md templates from srcDir → destDir with optional variable injection.
 * Returns list of installed file stems (filename without .md).
 */
async function copyMdTemplates(
  ctx: InstallContext,
  srcDir: string,
  destDir: string,
  options: { inject?: boolean } = {},
): Promise<string[]> {
  const installed: string[] = []
  if (!(await fs.pathExists(srcDir))) {
    // Log warning — helps diagnose "0 commands installed" issues
    console.error(`[CCG] Template source directory not found: ${srcDir}`)
    return installed
  }

  await fs.ensureDir(destDir)
  const files = await fs.readdir(srcDir)
  for (const file of files) {
    if (!file.endsWith('.md')) continue
    const destFile = join(destDir, file)
    if (ctx.force || !(await fs.pathExists(destFile))) {
      let content = await fs.readFile(join(srcDir, file), 'utf-8')
      if (options.inject) content = injectConfigVariables(content, ctx.config)
      content = replaceHomePathsInTemplate(content, ctx.installDir)
      await fs.writeFile(destFile, content, 'utf-8')
      installed.push(file.replace('.md', ''))
    }
  }
  return installed
}

// ═══════════════════════════════════════════════════════
// Install sub-steps
// ═══════════════════════════════════════════════════════

/**
 * Install commands as Codex skills.
 * Each command from templates/commands/{cmd}.md is wrapped as a skill at:
 *   ~/.agents/skills/{prefix}-{cmd}/SKILL.md
 * Codex 通过 ~/.agents/skills/ 发现 skills，扁平结构 → $prefix-cmd
 */
async function installCommandFiles(ctx: InstallContext, workflowIds: string[]): Promise<void> {
  const agentsSkillsDir = getAgentsSkillsDir()
  await fs.ensureDir(agentsSkillsDir)

  for (const workflowId of workflowIds) {
    const workflow = getWorkflowById(workflowId)
    if (!workflow) {
      ctx.result.errors.push(`Unknown workflow: ${workflowId}`)
      continue
    }

    for (const cmd of workflow.commands) {
      const srcFile = join(ctx.templateDir, 'commands', `${cmd}.md`)
      const skillName = `${ctx.prefix}-${cmd}`
      const skillDir = join(agentsSkillsDir, skillName)
      const destFile = join(skillDir, 'SKILL.md')

      try {
        await fs.ensureDir(skillDir)
        if (await fs.pathExists(srcFile)) {
          if (ctx.force || !(await fs.pathExists(destFile))) {
            let content = await fs.readFile(srcFile, 'utf-8')
            content = injectConfigVariables(content, ctx.config)
            content = replaceHomePathsInTemplate(content, ctx.installDir)
            content = commandTemplateToSkill(content, skillName)
            await fs.writeFile(destFile, content, 'utf-8')
          }
          ctx.result.installedCommands.push(cmd)
        }
        else {
          const placeholder = `---
name: ${skillName}
description: "${workflow.descriptionEn}"
---

# ${skillName}

${workflow.description}

> This skill is part of the Codex Workflow system.
`
          await fs.writeFile(destFile, placeholder, 'utf-8')
          ctx.result.installedCommands.push(cmd)
        }
      }
      catch (error) {
        ctx.result.errors.push(`Failed to install ${cmd}: ${error}`)
        ctx.result.success = false
      }
    }
  }
}

/**
 * Install agent .md files from templates/commands/agents/
 */
async function installAgentFiles(ctx: InstallContext): Promise<void> {
  try {
    await copyMdTemplates(
      ctx,
      join(ctx.templateDir, 'commands', 'agents'),
      join(ctx.installDir, 'agents', ctx.prefix),
      { inject: true },
    )
  }
  catch (error) {
    ctx.result.errors.push(`Failed to install agents: ${error}`)
    ctx.result.success = false
  }
}

/**
 * Install expert prompt .md files (只安装 Codex 提示词)
 */
async function installPromptFiles(ctx: InstallContext): Promise<void> {
  const promptsTemplateDir = join(ctx.templateDir, 'prompts')
  const configDir = join(ctx.installDir, `.${ctx.prefix}`)
  const promptsDir = join(configDir, 'prompts')
  
  if (!(await fs.pathExists(promptsTemplateDir))) {
    ctx.result.errors.push(`Prompts template directory not found: ${promptsTemplateDir}`)
    return
  }

  // 只安装 codex 提示词
  try {
    const installed = await copyMdTemplates(
      ctx,
      join(promptsTemplateDir, 'codex'),
      join(promptsDir, 'codex'),
    )
    for (const name of installed) {
      ctx.result.installedPrompts.push(`codex/${name}`)
    }
  }
  catch (error) {
    ctx.result.errors.push(`Failed to install codex prompts: ${error}`)
    ctx.result.success = false
  }
}

/**
 * Recursively collect skill names (directories containing SKILL.md, excludes root).
 * Used by both install (count) and uninstall (list names).
 */
async function collectSkillNames(dir: string, depth = 0): Promise<string[]> {
  const names: string[] = []
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true })
    for (const entry of entries) {
      if (entry.isDirectory()) {
        names.push(...await collectSkillNames(join(dir, entry.name), depth + 1))
      }
      else if (entry.name === 'SKILL.md' && depth > 0) {
        names.push(basename(dir))
      }
    }
  }
  catch (error) {
    // Only suppress ENOENT (dir not found); log other errors that indicate real problems
    const code = (error as NodeJS.ErrnoException).code
    if (code !== 'ENOENT') {
      console.error(`[CCG] Failed to read skills directory ${dir}: ${code || error}`)
    }
  }
  return names
}

/**
 * Remove a directory and collect .md file stems. Returns [] if dir doesn't exist.
 */
async function removeDirCollectMdNames(dir: string): Promise<string[]> {
  if (!(await fs.pathExists(dir))) return []
  const files = await fs.readdir(dir)
  const names = files.filter(f => f.endsWith('.md')).map(f => f.replace('.md', ''))
  await fs.remove(dir)
  return names
}

/**
 * Install skill files from templates/skills/ → ~/.agents/skills/{prefix}-{skillname}/
 * Codex 通过 ~/.agents/skills/ 自动发现 skills（扁平结构）。
 * 同时清洗 frontmatter（去掉 ccg 自定义字段，确保 Codex 识别）。
 *
 * Note: skills 模板里有嵌套结构（如 frontend-design/glassmorphism/），
 * 我们把所有含 SKILL.md 的目录扁平化处理，所有 skill 名加上 {prefix}- 前缀。
 */
async function installSkillFiles(ctx: InstallContext): Promise<void> {
  const skillsTemplateDir = join(ctx.templateDir, 'skills')
  const agentsSkillsDir = getAgentsSkillsDir()
  // 同时也写一份共享文件到 ~/.codex/skills/ （供 run_skill.js 等工具使用）
  const codexSharedDir = join(ctx.installDir, 'skills')

  if (!(await fs.pathExists(skillsTemplateDir))) {
    ctx.result.errors.push(`Skills template directory not found: ${skillsTemplateDir}`)
    return
  }

  try {
    await fs.ensureDir(agentsSkillsDir)
    await fs.ensureDir(codexSharedDir)

    let installedCount = 0

    // 递归遍历模板，找到所有包含 SKILL.md 的目录
    const walkSkills = async (srcDir: string): Promise<void> => {
      const entries = await fs.readdir(srcDir, { withFileTypes: true })

      for (const entry of entries) {
        const srcFullPath = join(srcDir, entry.name)

        if (entry.isDirectory()) {
          const skillMdPath = join(srcFullPath, 'SKILL.md')
          if (await fs.pathExists(skillMdPath)) {
            // 这是一个 skill 目录 → 安装到 ~/.agents/skills/{prefix}-{name}/
            const prefixedName = `${ctx.prefix}-${entry.name}`
            const destSkillDir = join(agentsSkillsDir, prefixedName)

            // 复制整个目录
            await fs.copy(srcFullPath, destSkillDir, {
              overwrite: true,
              errorOnExist: false,
            })

            // 清洗所有 .md 文件：替换路径变量 + 修正 frontmatter
            const processFiles = async (dir: string): Promise<void> => {
              const subEntries = await fs.readdir(dir, { withFileTypes: true })
              for (const subEntry of subEntries) {
                const fullPath = join(dir, subEntry.name)
                if (subEntry.isDirectory()) {
                  await processFiles(fullPath)
                }
                else if (subEntry.name === 'SKILL.md') {
                  let content = await fs.readFile(fullPath, 'utf-8')
                  content = sanitizeSkillFrontmatter(content, ctx.prefix)
                  content = replaceHomePathsInTemplate(content, ctx.installDir)
                  await fs.writeFile(fullPath, content, 'utf-8')
                }
                else if (subEntry.name.endsWith('.md')) {
                  const content = await fs.readFile(fullPath, 'utf-8')
                  const processed = replaceHomePathsInTemplate(content, ctx.installDir)
                  if (processed !== content) {
                    await fs.writeFile(fullPath, processed, 'utf-8')
                  }
                }
              }
            }
            await processFiles(destSkillDir)
            installedCount++
          }
          else {
            // 不是 skill 目录，递归
            await walkSkills(srcFullPath)
          }
        }
        else if (entry.name === 'run_skill.js') {
          // run_skill.js 是共享工具，放到 ~/.codex/skills/ 顶层
          await fs.copy(srcFullPath, join(codexSharedDir, entry.name), { overwrite: true })
        }
      }
    }

    await walkSkills(skillsTemplateDir)
    ctx.result.installedSkills = installedCount

    if (installedCount === 0) {
      ctx.result.errors.push(`No skills found in templates: ${skillsTemplateDir}`)
    }
  }
  catch (error) {
    ctx.result.errors.push(`Failed to install skills: ${error}`)
    ctx.result.success = false
  }
}

/**
 * Skill-generated commands 在新架构下不再需要：
 * 因为 Codex 直接通过 ~/.agents/skills/ 发现所有 skills，包括我们的命令包装。
 * 用户调用 skill：`$zyh-verify-security`、`$zyh-plan` 等。
 * 此函数保留为空操作，方便未来扩展（如根据 skill metadata 注册到某个 registry）。
 */
async function installSkillGeneratedCommands(_ctx: InstallContext): Promise<void> {
  // No-op: skills 安装已直接放到 ~/.agents/skills/，Codex 自动发现
}

// 保留 installSkillCommands 引用以避免 tree-shaking 删除（其他模块可能用到）
void installSkillCommands

/**
 * Install rule .md files from templates/rules/ → ~/.claude/rules/
 */
async function installRuleFiles(ctx: InstallContext): Promise<void> {
  try {
    const installed = await copyMdTemplates(
      ctx,
      join(ctx.templateDir, 'rules'),
      join(ctx.installDir, 'rules'),
    )
    if (installed.length > 0) ctx.result.installedRules = true
  }
  catch (error) {
    ctx.result.errors.push(`Failed to install rules: ${error}`)
  }
}

/** Resolve platform-specific binary name. Returns null for unsupported platforms. */
function getBinaryName(): string | null {
  const osMap: Record<string, string> = { darwin: 'darwin', linux: 'linux', win32: 'windows' }
  const os = osMap[process.platform]
  if (!os) return null
  const arch = process.arch === 'arm64' ? 'arm64' : 'amd64'
  const ext = process.platform === 'win32' ? '.exe' : ''
  return `codeagent-wrapper-${os}-${arch}${ext}`
}

/**
 * Check if codeagent-wrapper binary exists and is functional.
 * Returns true if the binary passes `--version` check.
 */
export async function verifyBinary(installDir: string): Promise<boolean> {
  const binDir = join(installDir, 'bin')
  const wrapperName = process.platform === 'win32' ? 'codeagent-wrapper.exe' : 'codeagent-wrapper'
  const wrapperPath = join(binDir, wrapperName)

  if (!(await fs.pathExists(wrapperPath))) return false

  try {
    const { execSync } = await import('node:child_process')
    execSync(`"${wrapperPath}" --version`, { stdio: 'pipe' })
    return true
  }
  catch {
    return false
  }
}

/**
 * Check if installed binary version matches expected version.
 * Returns true if version matches, false if outdated or unreadable.
 */
export async function verifyBinaryVersion(installDir: string): Promise<boolean> {
  const binDir = join(installDir, 'bin')
  const wrapperName = process.platform === 'win32' ? 'codeagent-wrapper.exe' : 'codeagent-wrapper'
  const wrapperPath = join(binDir, wrapperName)

  try {
    const { execSync } = await import('node:child_process')
    const output = execSync(`"${wrapperPath}" --version`, { stdio: 'pipe' }).toString().trim()
    const version = output.replace(/^.*version\s*/, '')
    return version === EXPECTED_BINARY_VERSION
  }
  catch {
    return false
  }
}

/**
 * Show prominent red-box warning when codeagent-wrapper binary download failed.
 * Used by both init and update flows to provide manual fix instructions.
 */
export function showBinaryDownloadWarning(binDir: string): void {
  const binaryExt = process.platform === 'win32' ? '.exe' : ''
  const platformLabel = process.platform === 'darwin'
    ? (process.arch === 'arm64' ? 'darwin-arm64' : 'darwin-amd64')
    : process.platform === 'linux'
      ? (process.arch === 'arm64' ? 'linux-arm64' : 'linux-amd64')
      : (process.arch === 'arm64' ? 'windows-arm64' : 'windows-amd64')
  const binaryFileName = `codeagent-wrapper-${platformLabel}${binaryExt}`
  const destFileName = `codeagent-wrapper${binaryExt}`
  const releaseUrl = `https://github.com/${GITHUB_REPO}/releases/tag/${RELEASE_TAG}`

  console.log()
  console.log(ansis.red.bold(`  ╔════════════════════════════════════════════════════════════╗`))
  console.log(ansis.red.bold(`  ║  ⚠  codeagent-wrapper 下载失败                            ║`))
  console.log(ansis.red.bold(`  ║     Binary download failed (network issue)                 ║`))
  console.log(ansis.red.bold(`  ╚════════════════════════════════════════════════════════════╝`))
  console.log()
  console.log(ansis.yellow(`  多模型协作命令 (/ccg:workflow, /ccg:plan 等) 需要此文件才能工作。`))
  console.log(ansis.yellow(`  Multi-model commands require this binary to work.`))
  console.log()
  console.log(ansis.cyan(`  手动修复 / Manual fix:`))
  console.log()
  console.log(ansis.white(`    1. 下载 / Download:`))
  console.log(ansis.cyan(`       ${releaseUrl}`))
  console.log(ansis.gray(`       → 找到 ${ansis.white(binaryFileName)} 并下载`))
  console.log()
  console.log(ansis.white(`    2. 放到 / Place at:`))
  const displayPath = process.platform === 'win32'
    ? `${binDir.replace(/\//g, '\\')}\\${destFileName}`
    : `${binDir}/${destFileName}`
  console.log(ansis.cyan(`       ${displayPath}`))
  console.log()
  if (process.platform !== 'win32') {
    console.log(ansis.white(`    3. 加权限 / Make executable:`))
    console.log(ansis.cyan(`       chmod +x "${binDir}/${destFileName}"`))
    console.log()
  }
  console.log(ansis.white(`    或重新安装 / Or re-install:`))
  console.log(ansis.cyan(`       npx ccg-workflow@latest`))
  console.log()
}

/**
 * Download and install codeagent-wrapper binary for current platform.
 * Skips download if binary already exists and passes `--version` check.
 */
async function installBinaryFile(ctx: InstallContext): Promise<void> {
  try {
    const binDir = join(ctx.installDir, 'bin')
    await fs.ensureDir(binDir)

    const binaryName = getBinaryName()
    if (!binaryName) {
      ctx.result.errors.push(`Unsupported platform: ${process.platform}`)
      ctx.result.success = false
      return
    }

    const destBinary = join(binDir, process.platform === 'win32' ? 'codeagent-wrapper.exe' : 'codeagent-wrapper')

    // Check if binary exists, is functional, AND version matches
    if (await fs.pathExists(destBinary)) {
      try {
        const { execSync } = await import('node:child_process')
        const versionOutput = execSync(`"${destBinary}" --version`, { stdio: 'pipe' }).toString().trim()
        const installedVersion = versionOutput.replace(/^.*version\s*/, '')

        // Compare with expected version from package
        const expectedVersion = EXPECTED_BINARY_VERSION
        if (installedVersion === expectedVersion) {
          // Binary exists, works, and version matches — skip download
          ctx.result.binPath = binDir
          ctx.result.binInstalled = true
          return
        }
        // Version mismatch — fall through to re-download
      }
      catch {
        // Binary exists but broken — fall through to re-download
      }
    }

    const installed = await downloadBinaryFromRelease(binaryName, destBinary)

    if (installed) {
      try {
        const { execSync } = await import('node:child_process')
        execSync(`"${destBinary}" --version`, { stdio: 'pipe' })
        ctx.result.binPath = binDir
        ctx.result.binInstalled = true
      }
      catch (verifyError) {
        ctx.result.errors.push(`Binary verification failed (non-blocking): ${verifyError}`)
      }
    }
    else {
      ctx.result.errors.push(`Failed to download binary: ${binaryName} from GitHub Release (after 3 attempts). Check network or visit https://github.com/${GITHUB_REPO}/releases/tag/${RELEASE_TAG}`)
    }
  }
  catch (error) {
    ctx.result.errors.push(`Failed to install codeagent-wrapper (non-blocking): ${error}`)
  }
}

// ═══════════════════════════════════════════════════════
// Public API: install / uninstall
// ═══════════════════════════════════════════════════════

export async function installWorkflows(
  workflowIds: string[],
  installDir: string,
  force = false,
  config?: {
    prefix?: string           // 命令前缀
    routing?: {
      mode?: string
      frontend?: { models?: string[], primary?: string }
      backend?: { models?: string[], primary?: string }
      review?: { models?: string[] }
    }
    liteMode?: boolean
    mcpProvider?: string
    skipImpeccable?: boolean
  },
): Promise<InstallResult> {
  const prefix = config?.prefix || 'codex'
  
  const ctx: InstallContext = {
    installDir,
    prefix,
    force,
    config: {
      routing: config?.routing as InstallConfig['routing'] || {
        mode: 'smart',
        frontend: { models: ['gemini'], primary: 'gemini' },
        backend: { models: ['codex'], primary: 'codex' },
        review: { models: ['codex', 'gemini'] },
      },
      liteMode: config?.liteMode || false,
      mcpProvider: config?.mcpProvider || 'ace-tool',
      skipImpeccable: config?.skipImpeccable || false,
    },
    templateDir: join(PACKAGE_ROOT, 'templates'),
    result: {
      success: true,
      installedCommands: [],
      installedPrompts: [],
      errors: [],
      configPath: '',
    },
  }

  // ── Pre-flight: validate template directory exists ──
  // This is the #1 root cause of "silent install failure" on Windows:
  // if PACKAGE_ROOT resolved wrong, templateDir doesn't exist and every
  // sub-step silently returns empty results while reporting success.
  if (!(await fs.pathExists(ctx.templateDir))) {
    const errorMsg = `Template directory not found: ${ctx.templateDir} (PACKAGE_ROOT=${PACKAGE_ROOT}). `
      + `This usually means the npm package is incomplete or the cache is corrupted. `
      + `Try: npm cache clean --force && npx ccg-workflow@latest`
    ctx.result.errors.push(errorMsg)
    ctx.result.success = false
    return ctx.result
  }

  // Ensure base directories
  // 命令和 skills 都装到 ~/.agents/skills/ （Codex skill 发现位置）
  // 配置/prompts/skills shared 文件还在 ~/.codex/ 下
  await fs.ensureDir(getAgentsSkillsDir())
  await fs.ensureDir(join(installDir, `.${ctx.prefix}`))
  await fs.ensureDir(join(installDir, `.${ctx.prefix}`, 'prompts'))
  await fs.ensureDir(join(installDir, 'skills'))

  // Execute each install step
  await installCommandFiles(ctx, workflowIds)
  await installAgentFiles(ctx)
  await installPromptFiles(ctx)
  await installSkillFiles(ctx)
  await installSkillGeneratedCommands(ctx)
  await installRuleFiles(ctx)
  await installBinaryFile(ctx)

  // ── Post-flight: validate installation produced results ──
  // Catch the case where all sub-steps silently returned empty
  if (ctx.result.installedCommands.length === 0 && ctx.result.errors.length === 0) {
    ctx.result.errors.push(
      `No commands were installed (expected ${workflowIds.length}). `
      + `Template dir: ${ctx.templateDir}. `
      + `This may indicate a corrupted package or file permission issue.`,
    )
    ctx.result.success = false
  }

  ctx.result.configPath = getAgentsSkillsDir()
  return ctx.result
}

// ═══════════════════════════════════════════════════════
// Uninstall
// ═══════════════════════════════════════════════════════

export interface UninstallResult {
  success: boolean
  removedCommands: string[]
  removedPrompts: string[]
  removedAgents: string[]
  removedSkills: string[]
  removedRules: boolean
  removedBin: boolean
  errors: string[]
}

/**
 * Uninstall workflows by removing their command files.
 * @param installDir Codex 根目录（通常 ~/.codex）
 * @param options.prefix 命令前缀，默认 'zyh'
 * @param options.preserveBinary 当 true 时，跳过 binary 删除（用于 update）
 */
export async function uninstallWorkflows(
  installDir: string,
  options?: { preserveBinary?: boolean, prefix?: string },
): Promise<UninstallResult> {
  const prefix = options?.prefix || 'zyh'
  const result: UninstallResult = {
    success: true,
    removedCommands: [],
    removedPrompts: [],
    removedAgents: [],
    removedSkills: [],
    removedRules: false,
    removedBin: false,
    errors: [],
  }

  const agentsSkillsDir = getAgentsSkillsDir()
  const commandsDir = join(installDir, 'commands')
  const codexSkillsDir = join(installDir, 'skills')
  const rulesDir = join(installDir, 'rules')
  const binDir = join(installDir, 'bin')
  const configDir = join(installDir, `.${prefix}`)
  const prefixPattern = `${prefix}-`

  // Remove all prefixed entries from ~/.agents/skills/ （命令 + skills 都在这里）
  if (await fs.pathExists(agentsSkillsDir)) {
    try {
      const entries = await fs.readdir(agentsSkillsDir, { withFileTypes: true })
      for (const entry of entries) {
        if (!entry.name.startsWith(prefixPattern)) continue
        const fullPath = join(agentsSkillsDir, entry.name)
        if (entry.isDirectory() || entry.isSymbolicLink()) {
          // 判断是命令还是技能（命令是从 templates/commands 衍生的）
          await fs.remove(fullPath)
          result.removedSkills.push(entry.name)
        }
      }
    }
    catch (error) {
      result.errors.push(`Failed to remove agents skills: ${error}`)
      result.success = false
    }
  }

  // Remove legacy ~/.codex/commands/{prefix}-*.md and {prefix}/ （清理之前错误位置）
  try {
    if (await fs.pathExists(commandsDir)) {
      const files = await fs.readdir(commandsDir)
      for (const f of files) {
        if (f.endsWith('.md') && f.startsWith(prefixPattern)) {
          await fs.remove(join(commandsDir, f))
          result.removedCommands.push(basename(f, '.md').slice(prefixPattern.length))
        }
      }
      const legacyNested = join(commandsDir, prefix)
      if (await fs.pathExists(legacyNested)) {
        const legacyRemoved = await removeDirCollectMdNames(legacyNested)
        result.removedCommands.push(...legacyRemoved)
      }
    }
  }
  catch (error) {
    result.errors.push(`Failed to remove legacy commands: ${error}`)
  }

  // Remove legacy ~/.codex/skills/{prefix}-* （清理之前错误位置）
  if (await fs.pathExists(codexSkillsDir)) {
    try {
      const entries = await fs.readdir(codexSkillsDir, { withFileTypes: true })
      for (const entry of entries) {
        if (entry.isDirectory() && entry.name.startsWith(prefixPattern)) {
          await fs.remove(join(codexSkillsDir, entry.name))
        }
      }
    }
    catch (error) {
      result.errors.push(`Failed to remove legacy codex skills: ${error}`)
    }
  }

  // Remove rules files
  if (await fs.pathExists(rulesDir)) {
    try {
      for (const ruleFile of [`${prefix}-skills.md`, `${prefix}-grok-search.md`, `${prefix}-skill-routing.md`]) {
        const rulePath = join(rulesDir, ruleFile)
        if (await fs.pathExists(rulePath)) {
          await fs.remove(rulePath)
          result.removedRules = true
        }
      }
    }
    catch (error) {
      result.errors.push(`Failed to remove rules: ${error}`)
    }
  }

  // Remove codeagent-wrapper binary (skip during update to avoid unnecessary re-download)
  if (!options?.preserveBinary && await fs.pathExists(binDir)) {
    try {
      const wrapperName = process.platform === 'win32' ? 'codeagent-wrapper.exe' : 'codeagent-wrapper'
      const wrapperPath = join(binDir, wrapperName)
      if (await fs.pathExists(wrapperPath)) {
        await fs.remove(wrapperPath)
        result.removedBin = true
      }
    }
    catch (error) {
      result.errors.push(`Failed to remove binary: ${error}`)
      result.success = false
    }
  }

  // Remove .{prefix} config directory
  if (await fs.pathExists(configDir)) {
    try {
      await fs.remove(configDir)
      result.removedPrompts.push('ALL_PROMPTS_AND_CONFIGS')
    }
    catch (error) {
      result.errors.push(`Failed to remove .${prefix} directory: ${error}`)
    }
  }

  return result
}
