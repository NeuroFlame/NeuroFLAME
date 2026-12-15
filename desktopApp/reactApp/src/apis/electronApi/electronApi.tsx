import { applyDefaultConfig } from './applyDefaultConfig'
import { getConfig } from './getConfig'
import { getConfigPath } from './getConfigPath'
import { openConfig } from './openConfig'
import { useDirectoryDialog } from './useDirectoryDialog'
import { saveConfig } from './saveConfig'
import { restartApp } from './restartApp'
import { spawnTerminal } from './spawnTerminal'
import { terminalInput } from './terminalInput'
import { terminalOutput } from './terminalOutput'
import { removeTerminalOutputListener } from './removeTerminalOutputListener'
import { getEdgeClientLogs } from './getEdgeClientLogs'

export interface Config {
  centralServerQueryUrl: string;
  centralServerSubscriptionUrl: string;
  edgeClientQueryUrl: string;
  edgeClientSubscriptionUrl: string;
  edgeClientRunResultsUrl: string;
  startEdgeClientOnLaunch: boolean;
  edgeClientConfig: {
    httpUrl: string,
    wsUrl: string,
    pathBaseDirectory: string,
    authenticationEndpoint: string,
    hostingPort: number,
    containerService?: string
  }
}

export interface EdgeClientLogsResponse {
  lines: string[];
  path: string;
  error?: string;
}

export type CompatibilityStatus = {
  status: 'compatible' | 'appUpdateRequired' | 'serverUpdateRequired';
  appVersion: string;
  apiVersion?: string;
}

interface ElectronAPI {
  setResultReportTheme?: (theme: { url: string; mode: 'light' | 'dark' } | null) => Promise<void>;
  setLandingPageTheme?: (theme: {
    mode: 'light' | 'dark';
    page: string;
    surface: string;
    text: string;
    muted: string;
    border: string;
    primary: string;
    error: string;
    warning: string;
  }) => Promise<void>;
  getConfigPath: () => Promise<string>;
  getConfig: () => Promise<Config>;
  getCompatibilityStatus: () => Promise<CompatibilityStatus>;
  openLatestRelease: () => Promise<void>;
  openConfig: () => Promise<void>;
  saveConfig: (configString: string) => Promise<void>;
  applyDefaultConfig: () => Promise<void>;
  useDirectoryDialog: (pathString?: string) => Promise<{
    directoryPath: undefined | string,
    canceled: boolean,
    error: string | null,
  }>;
  restartApp: () => void;
  spawnTerminal: () => Promise<{ status: string; pid?: number }>;
  terminalOutput: (callback: (event: unknown, data: string) => void) => void;
  terminalInput: (input: any) => Promise<{ input: any }>;
  removeTerminalOutputListener: () => void;
  getEdgeClientLogs: (options?: { maxBytes?: number; maxLines?: number }) => Promise<EdgeClientLogsResponse>;
  openRunResultsFolder: (ids: RunResultsFolderIds) => Promise<OpenRunResultsFolderResult>;
}

export interface RunResultsFolderIds {
  consortiumId: string;
  runId: string;
  participantId: string;
}

export type OpenRunResultsFolderResult = { opened: true } | { opened: false; error: string }

declare global {
  interface Window {
    ElectronAPI: ElectronAPI;
  }
}

export const electronApi = {
  getConfig,
  getCompatibilityStatus: window.ElectronAPI.getCompatibilityStatus,
  openLatestRelease: window.ElectronAPI.openLatestRelease,
  openConfig,
  getConfigPath,
  saveConfig,
  applyDefaultConfig,
  useDirectoryDialog,
  restartApp,
  terminalOutput,
  terminalInput,
  spawnTerminal,
  removeTerminalOutputListener,
  getEdgeClientLogs,
  openRunResultsFolder: (ids: RunResultsFolderIds) => window.ElectronAPI.openRunResultsFolder(ids),
}
