import { Issuer } from 'openid-client';

import { OidcProviderClientService } from 'src/engine/core-modules/auth/services/oidc-provider-client.service';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

const buildIssuer = () =>
  new Issuer({
    issuer: 'https://auth.example.com',
    authorization_endpoint: 'https://auth.example.com/authorize',
    token_endpoint: 'https://auth.example.com/token',
  });

describe('OidcProviderClientService', () => {
  let settings: Record<string, string>;
  let discoverSpy: jest.SpyInstance;
  let service: OidcProviderClientService;

  beforeEach(() => {
    settings = {
      AUTH_OIDC_ISSUER_URL: 'https://auth.example.com',
      AUTH_OIDC_CLIENT_ID: 'twenty',
      AUTH_OIDC_CLIENT_SECRET: 'secret',
      AUTH_OIDC_CALLBACK_URL:
        'https://crm.example.com/auth/oidc-provider/redirect',
    };
    discoverSpy = jest
      .spyOn(Issuer, 'discover')
      .mockImplementation(async () => buildIssuer());
    service = new OidcProviderClientService({
      get: (key: string) => settings[key],
    } as unknown as TwentyConfigService);
  });

  afterEach(() => {
    discoverSpy.mockRestore();
  });

  it('should discover once and reuse the client', async () => {
    const firstClient = await service.getClient();
    const secondClient = await service.getClient();

    expect(secondClient).toBe(firstClient);
    expect(discoverSpy).toHaveBeenCalledTimes(1);
    expect(firstClient.metadata.redirect_uris).toEqual([
      'https://crm.example.com/auth/oidc-provider/redirect',
    ]);
  });

  it('should rediscover when the settings change', async () => {
    await service.getClient();
    settings.AUTH_OIDC_CLIENT_ID = 'twenty-renamed';

    const client = await service.getClient();

    expect(discoverSpy).toHaveBeenCalledTimes(2);
    expect(client.metadata.client_id).toBe('twenty-renamed');
  });

  it('should retry discovery after a failure', async () => {
    discoverSpy.mockRejectedValueOnce(new Error('unreachable'));

    await expect(service.getClient()).rejects.toThrow('unreachable');
    await expect(service.getClient()).resolves.toBeDefined();
    expect(discoverSpy).toHaveBeenCalledTimes(2);
  });
});
