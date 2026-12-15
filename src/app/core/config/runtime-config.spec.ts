import { loadRuntimeConfig } from './runtime-config';

describe('loadRuntimeConfig', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads a valid runtime configuration', async () => {
    const config = {
      apiBaseUrl: 'https://api.example.com',
      oidc: {
        authority: 'https://auth.example.com/realms/carexpense',
        clientId: 'carexpense-web',
        scope: 'openid profile email',
        responseType: 'code',
        silentRenew: true,
        useRefreshToken: true
      }
    };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(config)
      })
    );

    await expect(loadRuntimeConfig()).resolves.toEqual(config);
  });

  it('rejects invalid runtime configuration', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ apiBaseUrl: 'https://api.example.com' })
      })
    );

    await expect(loadRuntimeConfig()).rejects.toThrow('Runtime configuration is invalid.');
  });

  it('reports configuration load failures', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404
      })
    );

    await expect(loadRuntimeConfig()).rejects.toThrow(
      'Failed to load runtime configuration (404).'
    );
  });
});
