import type { CcgConfig, ModelRouting, SupportedLang } from '../types'
import fs from 'fs-extra'
import { homedir } from 'node:os'
import { join } from 'pathe'
import { parse, stringify } from 'smol-toml'
import { version as packageVersion } from '../../package.json'

// Codex 根目录
const CODEX_ROOT = join(homedir(), '.codex')

/**
 * 获取用户配置目录（基于前缀）
 * @param prefix 用户前缀，如 'zyh'
 */
export function getConfigDir(prefix: string): string {
  return join(CODEX_ROOT, `.${prefix}`)
}

/**
 * 获取配置文件路径
 */
export function getConfigPath(prefix: string): string {
  return join(getConfigDir(prefix), 'config.toml')
}

/**
 * 确保配置目录存在
 */
export async function ensureConfigDir(prefix: string): Promise<void> {
  await fs.ensureDir(getConfigDir(prefix))
}

/**
 * 获取 Codex 根目录
 */
export function getCodexRoot(): string {
  return CODEX_ROOT
}

/**
 * 读取配置文件
 */
export async function readCcgConfig(prefix: string): Promise<CcgConfig | null> {
  try {
    const configPath = getConfigPath(prefix)
    if (await fs.pathExists(configPath)) {
      const content = await fs.readFile(configPath, 'utf-8')
      return parse(content) as unknown as CcgConfig
    }
  }
  catch {
    // Config doesn't exist or is invalid
  }
  return null
}

/**
 * 写入配置文件
 */
export async function writeCcgConfig(prefix: string, config: CcgConfig): Promise<void> {
  await ensureConfigDir(prefix)
  const configPath = getConfigPath(prefix)
  const content = stringify(config as any)
  await fs.writeFile(configPath, content, 'utf-8')
}

/**
 * 检测已安装的前缀
 */
export async function detectInstalledPrefixes(): Promise<string[]> {
  const prefixes: string[] = []
  
  try {
    if (!(await fs.pathExists(CODEX_ROOT))) {
      return prefixes
    }
    
    const entries = await fs.readdir(CODEX_ROOT, { withFileTypes: true })
    
    for (const entry of entries) {
      // 查找 .xxx 格式的目录
      if (entry.isDirectory() && entry.name.startsWith('.')) {
        const prefix = entry.name.slice(1)  // 去掉前导 '.'
        const configPath = getConfigPath(prefix)
        
        // 验证是否有配置文件
        if (await fs.pathExists(configPath)) {
          prefixes.push(prefix)
        }
      }
    }
  }
  catch {
    // Ignore errors
  }
  
  return prefixes
}

/**
 * 创建默认配置
 */
export function createDefaultConfig(options: {
  language: SupportedLang
  prefix: string
  installedWorkflows: string[]
  mcpProvider?: string
  liteMode?: boolean
}): CcgConfig {
  const { prefix } = options
  const configDir = getConfigDir(prefix)
  
  return {
    general: {
      version: packageVersion,
      language: options.language,
      prefix,
      createdAt: new Date().toISOString(),
    },
    backend: {
      engine: 'codex',
    },
    workflows: {
      installed: options.installedWorkflows,
    },
    paths: {
      configDir,
      commands: join(CODEX_ROOT, 'commands', prefix),
      prompts: join(configDir, 'prompts'),
      skills: join(CODEX_ROOT, 'skills'),  // 全局 skills 目录
      plans: join(configDir, 'plans'),
      backup: join(configDir, 'backup'),
    },
    mcp: {
      provider: options.mcpProvider || 'skip',
    },
    performance: {
      liteMode: options.liteMode || false,
    },
  }
}

/**
 * 获取命令前缀
 */
export function getCommandPrefix(config: CcgConfig | null): string {
  return config?.general?.prefix || 'codex'
}
