import { describe, expect, it } from 'vitest'
import { createDefaultConfig } from '../config'

describe('createDefaultConfig', () => {
  const baseOptions = {
    language: 'zh-CN' as const,
    prefix: 'zyh',
    installedWorkflows: ['workflow', 'plan'],
  }

  it('sets version from package.json', () => {
    const config = createDefaultConfig(baseOptions)
    expect(config.general.version).toMatch(/^\d+\.\d+\.\d+/)
  })

  it('sets language correctly', () => {
    const config = createDefaultConfig(baseOptions)
    expect(config.general.language).toBe('zh-CN')
  })

  it('sets prefix correctly', () => {
    const config = createDefaultConfig(baseOptions)
    expect(config.general.prefix).toBe('zyh')
  })

  it('sets createdAt as ISO string', () => {
    const config = createDefaultConfig(baseOptions)
    expect(() => new Date(config.general.createdAt)).not.toThrow()
    expect(new Date(config.general.createdAt).toISOString()).toBe(config.general.createdAt)
  })

  it('stores installed workflows', () => {
    const config = createDefaultConfig(baseOptions)
    expect(config.workflows.installed).toEqual(['workflow', 'plan'])
  })

  it('defaults mcpProvider to skip', () => {
    const config = createDefaultConfig(baseOptions)
    expect(config.mcp?.provider).toBe('skip')
  })

  it('respects custom mcpProvider', () => {
    const config = createDefaultConfig({ ...baseOptions, mcpProvider: 'contextweaver' })
    expect(config.mcp?.provider).toBe('contextweaver')
  })

  it('defaults liteMode to false', () => {
    const config = createDefaultConfig(baseOptions)
    expect(config.performance?.liteMode).toBe(false)
  })

  it('respects liteMode = true', () => {
    const config = createDefaultConfig({ ...baseOptions, liteMode: true })
    expect(config.performance?.liteMode).toBe(true)
  })

  it('sets paths under codex root with prefix', () => {
    const config = createDefaultConfig(baseOptions)
    expect(config.paths.commands).toContain('.codex')
    expect(config.paths.configDir).toContain('.zyh')
    expect(config.paths.prompts).toContain('.zyh')
  })

  it('sets backend engine to codex', () => {
    const config = createDefaultConfig(baseOptions)
    expect(config.backend?.engine).toBe('codex')
  })
})
