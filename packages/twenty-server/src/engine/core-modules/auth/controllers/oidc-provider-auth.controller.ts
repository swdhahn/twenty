import {
  Controller,
  Get,
  Req,
  Res,
  UseFilters,
  UseGuards,
} from '@nestjs/common';

import { Response } from 'express';
import { ApiPath } from 'twenty-shared/types';

import { AuthOAuthExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-oauth-exception.filter';
import { AuthRestApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-rest-api-exception.filter';
import { OidcProviderEnabledGuard } from 'src/engine/core-modules/auth/guards/oidc-provider-enabled.guard';
import { OidcProviderOAuthGuard } from 'src/engine/core-modules/auth/guards/oidc-provider-oauth.guard';
import { AuthService } from 'src/engine/core-modules/auth/services/auth.service';
import { OidcProviderRequest } from 'src/engine/core-modules/auth/strategies/oidc-provider.auth.strategy';
import { AuthProviderEnum } from 'src/engine/core-modules/workspace/types/workspace.type';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { PublicEndpointGuard } from 'src/engine/guards/public-endpoint.guard';

@Controller(`${ApiPath.Auth}/oidc-provider`)
@UseFilters(AuthRestApiExceptionFilter)
export class OidcProviderAuthController {
  constructor(private readonly authService: AuthService) {}

  @Get()
  @UseGuards(
    OidcProviderEnabledGuard,
    OidcProviderOAuthGuard,
    PublicEndpointGuard,
    NoPermissionGuard,
  )
  async oidcProviderAuth() {
    return;
  }

  @Get('redirect')
  @UseGuards(
    OidcProviderEnabledGuard,
    OidcProviderOAuthGuard,
    PublicEndpointGuard,
    NoPermissionGuard,
  )
  @UseFilters(AuthOAuthExceptionFilter)
  async oidcProviderAuthRedirect(
    @Req() req: OidcProviderRequest,
    @Res() res: Response,
  ) {
    return res.redirect(
      await this.authService.signInUpWithSocialSso(
        req.user,
        AuthProviderEnum.OIDC,
      ),
    );
  }
}
