// 支持的语言
export type SupportedLang = 'zh-CN' | 'en'

// 模型类型
export type ModelType = 'codex' | 'gemini' | 'claude'

// 协作模式
export type CollaborationMode = 'parallel' | 'smart' | 'sequential'

// 路由策略
export type RoutingStrategy = 'parallel' | 'fallback' | 'round-robin'

// 模型路由配置
export interface ModelRouting {
  frontend: {
    models: ModelType[]
    primary: ModelType
    strategy: RoutingStrategy
  }
  backend: {
    models: ModelType[]
    primary: ModelType
    strategy: RoutingStrategy
  }
  review: {
    models: ModelType[]
    strategy: 'parallel'
  }
  mode: CollaborationMode
  geminiModel?: string // Gemini 具体型号（默认 gemini-3.1-pro-preview）
}

// CCG 配置（改造为纯 Codex 工具）
export interface CcgConfig {
  general: {
    version: string
    language: SupportedLang
    prefix: string              // 命令前缀（如 'zyh'）
    createdAt: string
  }
  backend: {
    engine: 'codex'             // 固定为 codex
  }
  workflows: {
    installed: string[]
  }
  paths: {
    configDir: string           // ~/.codex/.{prefix}/
    commands: string            // ~/.codex/commands/{prefix}/
    prompts: string             // ~/.codex/.{prefix}/prompts/
    skills: string              // ~/.codex/.{prefix}/skills/
    plans: string               // ~/.codex/.{prefix}/plans/
    backup: string              // ~/.codex/.{prefix}/backup/
  }
  mcp?: {
    provider?: string
    setup_url?: string
  }
  performance: {
    liteMode: boolean
  }
}

// 工作流定义
export interface WorkflowConfig {
  id: string
  name: string
  nameEn: string
  category: string
  commands: string[]
  defaultSelected: boolean
  order: number
  description?: string
  descriptionEn?: string
}

// 初始化选项
export interface InitOptions {
  lang?: SupportedLang
  prefix?: string               // 命令前缀
  skipPrompt?: boolean
  skipMcp?: boolean             // 更新时跳过 MCP 配置
  force?: boolean
  // 非交互模式参数
  workflows?: string
  installDir?: string
  liteMode?: boolean
  mcpProvider?: string
}

// 安装结果
export interface InstallResult {
  success: boolean
  installedCommands: string[]
  installedPrompts: string[]
  installedSkills?: number
  installedSkillCommands?: number
  installedRules?: boolean
  errors: string[]
  configPath: string
  binPath?: string
  binInstalled?: boolean
}

// ace-tool 配置
export interface AceToolConfig {
  baseUrl: string
  token: string
}

// fast-context (Windsurf Fast Context) 配置
export interface FastContextConfig {
  apiKey?: string // WINDSURF_API_KEY (本地装 Windsurf 登录后可自动提取)
  includeSnippets?: boolean // FC_INCLUDE_SNIPPETS — true 返回完整代码片段
}

// Re-export CLI types
export * from './cli'
