import { type ExecutionContext } from '@nestjs/common';

import { Issuer } from 'openid-client';

import { AuthExceptionCode } from 'src/engine/core-modules/auth/auth.exception';
import { OidcProviderEnabledGuard } from 'src/engine/core-modules/auth/guards/oidc-provider-enabled.guard';
import { type OidcProviderClientService } from 'src/engine/core-modules/auth/services/oidc-provider-client.service';
import { type GuardRedirectService } from 'src/engine/core-modules/guard-redirect/services/guard-redirect.service';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

describe('OidcProviderEnabledGuard', () => {
  const context = {} as ExecutionContext;
  const client = new new Issuer({
    issuer: 'https://auth.example.com',
    authorization_endpoint: 'https://auth.example.com/authorize',
    token_endpoint: 'https://auth.example.com/token',
  }).Client({ client_id: 'twenty', client_secret: 'secret' });

  const buildGuard = (isEnabled: boolean) => {
    const guardRedirectService = {
      dispatchErrorFromGuard: jest.fn(),
      getSubdomainAndCustomDomainFromContext: jest.fn(),
    };
    const oidcProviderClientService = {
      getClient: jest.fn().mockResolvedValue(client),
    };
    const guard = new OidcProviderEnabledGuard(
      {
        get: jest.fn().mockReturnValue(isEnabled),
      } as unknown as TwentyConfigService,
      oidcProviderClientService as unknown as OidcProviderClientService,
      guardRedirectService as unknown as GuardRedirectService,
    );

    return { guard, guardRedirectService, oidcProviderClientService };
  };

  it('should reject and redirect when OIDC auth is disabled', async () => {
    const { guard, guardRedirectService, oidcProviderClientService } =
      buildGuard(false);

    await expect(guard.canActivate(context)).resolves.toBe(false);
    expect(oidcProviderClientService.getClient).not.toHaveBeenCalled();
    expect(guardRedirectService.dispatchErrorFromGuard).toHaveBeenCalledWith(
      context,
      expect.objectContaining({ code: AuthExceptionCode.OIDC_AUTH_DISABLED }),
      undefined,
    );
  });

  it('should allow the request when OIDC auth is enabled', async () => {
    const { guard, guardRedirectService } = buildGuard(true);

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(guardRedirectService.dispatchErrorFromGuard).not.toHaveBeenCalled();
  });
});
