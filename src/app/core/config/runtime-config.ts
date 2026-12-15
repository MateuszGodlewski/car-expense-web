import { InjectionToken } from '@angular/core';

export interface RuntimeConfig {
  apiBaseUrl: string;
  oidc: {
    authority: string;
    clientId: string;
    scope: string;
    responseType: 'code';
    silentRenew: boolean;
    useRefreshToken: boolean;
  };
}

export const RUNTIME_CONFIG = new InjectionToken<RuntimeConfig>('RUNTIME_CONFIG');

export async function loadRuntimeConfig(): Promise<RuntimeConfig> {
  const response = await fetch('/config.json', { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Failed to load runtime configuration (${response.status}).`);
  }

  const config: unknown = await response.json();
  if (!isRuntimeConfig(config)) {
    throw new Error('Runtime configuration is invalid.');
  }

  return config;
}

function isRuntimeConfig(value: unknown): value is RuntimeConfig {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const config = value as Partial<RuntimeConfig>;
  const oidc = config.oidc;

  return (
    typeof config.apiBaseUrl === 'string' &&
    config.apiBaseUrl.length > 0 &&
    !!oidc &&
    typeof oidc.authority === 'string' &&
    oidc.authority.length > 0 &&
    typeof oidc.clientId === 'string' &&
    oidc.clientId.length > 0 &&
    typeof oidc.scope === 'string' &&
    oidc.scope.length > 0 &&
    oidc.responseType === 'code' &&
    typeof oidc.silentRenew === 'boolean' &&
    typeof oidc.useRefreshToken === 'boolean'
  );
}
