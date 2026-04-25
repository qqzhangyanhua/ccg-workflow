import type { InitOptions, SupportedLang } from '../types'
import ansis from 'ansis'
import fs from 'fs-extra'
import inquirer from 'inquirer'
import ora from 'ora'
import { homedir } from 'node:os'
import { join } from 'pathe'
import { createDefaultConfig, detectInstalledPrefixes, ensureConfigDir, getCodexRoot, readCcgConfig, writeCcgConfig } from '../utils/config'
import { getAllCommandIds, installWorkflows } from '../utils/installer'

/**
 * 简化版初始化命令
 * 支持：可配置前缀 + 纯 Codex + 基本 MCP 配置
 */
export async function initSimple(options: InitOptions = {}): Promise<void> {
  console.log()
  console.log(ansis.cyan.bold(`  🚀 Codex Workflow`))
  console.log(ansis.gray(`  Pure Codex CLI development tool`))
  console.log()

  // ──────────────────────────────────────────────────────
  // Step 0: 检测已安装的前缀
  // ──────────────────────────────────────────────────────
  
  const installedPrefixes = await detectInstalledPrefixes()
  if (installedPrefixes.length > 0 && !options.force) {
    console.log(ansis.yellow('⚠ 检测到已安装的前缀:'))
    installedPrefixes.forEach(p => {
      console.log(ansis.gray(`  • ${p}`))
    })
    console.log()
  }

  // ──────────────────────────────────────────────────────
  // Step 1: 语言选择
  // ──────────────────────────────────────────────────────
  
  let language: SupportedLang = 'zh-CN'

  if (!options.skipPrompt && !options.lang) {
    // 尝试从已有配置读取语言偏好
    let savedLang: SupportedLang | undefined
    if (installedPrefixes.length > 0) {
      const firstConfig = await readCcgConfig(installedPrefixes[0])
      savedLang = firstConfig?.general?.language
    }

    if (savedLang) {
      language = savedLang
    }
    else {
      const { selectedLang } = await inquirer.prompt([{
        type: 'list',
        name: 'selectedLang',
        message: '选择语言 / Select language',
        choices: [
          { name: `🇨🇳 简体中文`, value: 'zh-CN' },
          { name: `🇺🇸 English`, value: 'en' },
        ],
        default: 'zh-CN',
      }])
      language = selectedLang
    }
  }
  else if (options.lang) {
    language = options.lang
  }

  // ──────────────────────────────────────────────────────
  // Step 2: 前缀配置
  // ──────────────────────────────────────────────────────
  
  let prefix = options.prefix || 'codex'

  if (!options.prefix && !options.skipPrompt) {
    const { inputPrefix } = await inquirer.prompt([{
      type: 'input',
      name: 'inputPrefix',
      message: '设置命令前缀（用于命名空间隔离）:',
      default: 'codex',
      validate: (input: string) => {
        if (!/^[a-z0-9_-]+$/.test(input)) {
          return '前缀只能包含小写字母、数字、下划线和连字符'
        }
        if (installedPrefixes.includes(input) && !options.force) {
          return `前缀 "${input}" 已存在，请选择其他前缀或使用 --force 覆盖`
        }
        return true
      },
    }])
    prefix = inputPrefix
  }

  console.log()
  console.log(ansis.gray(`前缀: ${ansis.bold(prefix)}`))
  console.log(ansis.gray(`配置目录: ${ansis.dim(`~/.codex/.${prefix}/`)}`))
  console.log(ansis.gray(`命令目录: ${ansis.dim(`~/.codex/commands/${prefix}/`)}`))
  console.log(ansis.gray(`示例命令: ${ansis.bold(`/${prefix}:plan`)} ${ansis.bold(`/${prefix}:exec`)}`))
  console.log()

  // ──────────────────────────────────────────────────────
  // Step 3: MCP 配置（可选）
  // ──────────────────────────────────────────────────────
  
  let mcpProvider = 'skip'

  if (!options.skipPrompt) {
    const { mcpChoice } = await inquirer.prompt([{
      type: 'list',
      name: 'mcpChoice',
      message: '是否配置 MCP 工具？（可选，用于代码检索和上下文增强）',
      choices: [
        { name: '跳过 - 稍后手动配置', value: 'skip' },
        { name: 'ace-tool（推荐，需要 API token）', value: 'ace-tool' },
        { name: 'fast-context（Windsurf Fast Context）', value: 'fast-context' },
      ],
      default: 'skip',
    }])
    mcpProvider = mcpChoice
  }
  else if (options.mcpProvider) {
    mcpProvider = options.mcpProvider
  }

  // ──────────────────────────────────────────────────────
  // Step 4: 确认安装
  // ──────────────────────────────────────────────────────
  
  if (!options.skipPrompt) {
    const selectedWorkflows = getAllCommandIds()
    const summary = `
${ansis.bold('安装配置摘要：')}
  ${ansis.gray('•')} 前缀: ${ansis.cyan(prefix)}
  ${ansis.gray('•')} 配置目录: ${ansis.dim(`~/.codex/.${prefix}/`)}
  ${ansis.gray('•')} 命令目录: ${ansis.dim(`~/.codex/commands/${prefix}/`)}
  ${ansis.gray('•')} 命令数量: ${ansis.cyan(selectedWorkflows.length.toString())} 个
  ${ansis.gray('•')} 后端引擎: ${ansis.cyan('Codex')}
  ${ansis.gray('•')} MCP 工具: ${ansis.cyan(mcpProvider)}
`
    console.log(summary)

    const { confirmed } = await inquirer.prompt([{
      type: 'confirm',
      name: 'confirmed',
      message: '确认安装？',
      default: true,
    }])

    if (!confirmed) {
      console.log(ansis.yellow('\n✗ 安装已取消'))
      return
    }
  }

  // ──────────────────────────────────────────────────────
  // Step 5: 执行安装
  // ──────────────────────────────────────────────────────
  
  const spinner = ora('正在安装...').start()

  try {
    const codexRoot = getCodexRoot()
    const selectedWorkflows = getAllCommandIds()

    // 创建配置
    const config = createDefaultConfig({
      language,
      prefix,
      installedWorkflows: selectedWorkflows,
      mcpProvider,
      liteMode: options.liteMode || false,
    })

    // 先保存配置
    await writeCcgConfig(prefix, config)

    // 安装命令和文件
    const result = await installWorkflows(selectedWorkflows, codexRoot, options.force || false, {
      prefix,
      liteMode: options.liteMode || false,
      mcpProvider,
    })

    spinner.succeed(ansis.green('安装完成！'))

    // 显示安装结果
    console.log()
    console.log(ansis.bold.green('✓ 安装成功！\n'))
    console.log(ansis.bold('可用命令：'))
    console.log(ansis.gray(`  • ${ansis.cyan(`/${prefix}:plan`)}     - 规划任务`))
    console.log(ansis.gray(`  • ${ansis.cyan(`/${prefix}:exec`)}     - 执行计划`))
    console.log(ansis.gray(`  • ${ansis.cyan(`/${prefix}:dev`)}      - 通用开发`))
    console.log(ansis.gray(`  • ${ansis.cyan(`/${prefix}:commit`)}   - Git 提交`))
    console.log(ansis.gray(`  • 更多命令请查看 ~/.codex/commands/${prefix}/\n`))

    console.log(ansis.bold('文件位置：'))
    console.log(ansis.gray(`  • 配置文件: ${ansis.dim(`~/.codex/.${prefix}/config.toml`)}`))
    console.log(ansis.gray(`  • 命令文件: ${ansis.dim(`~/.codex/commands/${prefix}/`)}`))
    console.log(ansis.gray(`  • 提示词: ${ansis.dim(`~/.codex/.${prefix}/prompts/`)}`))
    console.log(ansis.gray(`  • 计划文件: ${ansis.dim(`~/.codex/.${prefix}/plans/`)}\n`))

    // 显示错误（如果有）
    if (result.errors.length > 0) {
      console.log(ansis.yellow('⚠ 安装过程中的警告：'))
      result.errors.forEach((error) => {
        console.log(`    ${ansis.yellow('•')} ${error}`)
      })
      console.log()
    }

    // 显示后续步骤
    console.log(ansis.bold('后续步骤：'))
    console.log(ansis.gray('  1. 在 Codex CLI 中使用命令，例如：'))
    console.log(ansis.cyan(`     /${prefix}:plan 实现用户认证功能`))
    console.log(ansis.gray('  2. 查看帮助和更多命令：'))
    console.log(ansis.cyan(`     ls ~/.codex/commands/${prefix}/`))
    console.log()
  }
  catch (error) {
    spinner.fail(ansis.red('安装失败'))
    console.error(error)
    throw error
  }
}
