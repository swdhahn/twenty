import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';

import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { OidcProviderClientService } from 'src/engine/core-modules/auth/services/oidc-provider-client.service';
import { OidcProviderStrategy } from 'src/engine/core-modules/auth/strategies/oidc-provider.auth.strategy';
import { GuardRedirectService } from 'src/engine/core-modules/guard-redirect/services/guard-redirect.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

@Injectable()
export class OidcProviderEnabledGuard implements CanActivate {
  constructor(
    private readonly twentyConfigService: TwentyConfigService,
    private readonly oidcProviderClientService: OidcProviderClientService,
    private readonly guardRedirectService: GuardRedirectService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      if (!this.twentyConfigService.get('AUTH_OIDC_ENABLED')) {
        throw new AuthException(
          'OIDC auth is not enabled',
          AuthExceptionCode.OIDC_AUTH_DISABLED,
        );
      }

      // Registers the strategy with passport, which needs the discovered client
      new OidcProviderStrategy(
        await this.oidcProviderClientService.getClient(),
      );

      return true;
    } catch (err) {
      this.guardRedirectService.dispatchErrorFromGuard(
        context,
        err,
        this.guardRedirectService.getSubdomainAndCustomDomainFromContext(
          context,
        ),
      );

      return false;
    }
  }
}
