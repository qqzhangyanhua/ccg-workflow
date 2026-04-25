// CCG - Claude + Codex + Gemini Multi-Model Collaboration System
export * from './types'
export { initSimple as init } from './commands/init-simple'
export { showMainMenu } from './commands/menu'
export { update } from './commands/update'
export { i18n, initI18n, changeLanguage } from './i18n'
export {
  readCcgConfig,
  writeCcgConfig,
  createDefaultConfig,
  getConfigDir,
  getCodexRoot,
  detectInstalledPrefixes,
  getCommandPrefix,
} from './utils/config'
export {
  getWorkflowConfigs,
  getWorkflowById,
  installWorkflows,
  installAceTool,
  installAceToolRs,
  uninstallWorkflows,
  uninstallAceTool,
} from './utils/installer'
export {
  migrateToV1_4_0,
  needsMigration,
} from './utils/migration'
export {
  getCurrentVersion,
  getLatestVersion,
  checkForUpdates,
  compareVersions,
} from './utils/version'
