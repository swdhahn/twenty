import { PassportStrategy } from '@nestjs/passport';

import { type Request } from 'express';
import { type Client, Strategy, type TokenSet } from 'openid-client';
import { type APP_LOCALES } from 'twenty-shared/translations';
import { parseJson } from 'twenty-shared/utils';

import { type SocialSsoSignInUpActionType } from 'src/engine/core-modules/auth/types/sign-in-up.type';
import { type SocialSsoState } from 'src/engine/core-modules/auth/types/social-sso-state.type';
import { mapOidcClaimsToUserProfile } from 'src/engine/core-modules/auth/utils/map-oidc-claims-to-user-profile.util';

export const OIDC_PROVIDER_STRATEGY_NAME = 'oidc-provider';

export type OidcProviderRequest = Omit<
  Request,
  'user' | 'workspace' | 'workspaceMetadataVersion'
> & {
  user: {
    firstName?: string | null;
    lastName?: string | null;
    email: string;
    picture: string | null;
    locale?: keyof typeof APP_LOCALES | null;
    workspaceInviteHash?: string;
    action: SocialSsoSignInUpActionType;
    workspaceId?: string;
    billingCheckoutSessionState?: string;
    returnToPath?: string;
  };
};

export class OidcProviderStrategy extends PassportStrategy(
  Strategy,
  OIDC_PROVIDER_STRATEGY_NAME,
) {
  constructor(private readonly client: Client) {
    super({
      client,
      params: { scope: 'openid email profile' },
      passReqToCallback: true,
      usePKCE: 'S256',
    });
  }

  // Only state is forwarded: openid-client copies every option into the authorization URL
  authenticate(req: Request) {
    const state: SocialSsoState = {
      workspaceInviteHash: req.query.workspaceInviteHash as string | undefined,
      workspaceId: req.params.workspaceId,
      billingCheckoutSessionState: req.query.billingCheckoutSessionState as
        | string
        | undefined,
      action: req.query.action as SocialSsoSignInUpActionType | undefined,
      locale: req.query.locale as SocialSsoState['locale'],
      returnToPath: req.query.returnToPath as string | undefined,
    };

    return super.authenticate(req, { state: JSON.stringify(state) });
  }

  async validate(
    request: Request,
    tokenSet: TokenSet,
  ): Promise<OidcProviderRequest['user']> {
    const userinfo = await this.client.userinfo(tokenSet);
    const profile = mapOidcClaimsToUserProfile({
      ...tokenSet.claims(),
      ...userinfo,
    });
    const state = parseJson<SocialSsoState>(request.query.state as string);

    return {
      ...profile,
      workspaceInviteHash: state?.workspaceInviteHash,
      workspaceId: state?.workspaceId,
      billingCheckoutSessionState: state?.billingCheckoutSessionState,
      action: state?.action ?? 'list-available-workspaces',
      locale: state?.locale,
      returnToPath: state?.returnToPath,
    };
  }
}
