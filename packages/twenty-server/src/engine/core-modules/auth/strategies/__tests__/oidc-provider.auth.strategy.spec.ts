import { type Request } from 'express';
import { Issuer, type TokenSet } from 'openid-client';

import { OidcProviderStrategy } from 'src/engine/core-modules/auth/strategies/oidc-provider.auth.strategy';

const buildClient = (userinfo: Record<string, unknown>) => {
  const issuer = new Issuer({
    issuer: 'https://auth.example.com',
    authorization_endpoint: 'https://auth.example.com/authorize',
    token_endpoint: 'https://auth.example.com/token',
    userinfo_endpoint: 'https://auth.example.com/userinfo',
  });
  const client = new issuer.Client({
    client_id: 'twenty',
    client_secret: 'secret',
  });

  jest.spyOn(client, 'userinfo').mockResolvedValue(userinfo as never);

  return client;
};

const buildTokenSet = (claims: Record<string, unknown>) =>
  ({ claims: () => claims }) as unknown as TokenSet;

describe('OidcProviderStrategy', () => {
  it('should merge token and userinfo claims with the sign-in state', async () => {
    const strategy = new OidcProviderStrategy(
      buildClient({ given_name: 'Ada', family_name: 'Lovelace' }),
    );

    const user = await strategy.validate(
      {
        query: {
          state: JSON.stringify({
            workspaceId: 'workspace-id',
            action: 'create-new-workspace',
            returnToPath: '/objects/people',
          }),
        },
      } as unknown as Request,
      buildTokenSet({ email: 'ada@example.com', email_verified: true }),
    );

    expect(user).toEqual({
      email: 'ada@example.com',
      firstName: 'Ada',
      lastName: 'Lovelace',
      picture: null,
      workspaceInviteHash: undefined,
      workspaceId: 'workspace-id',
      billingCheckoutSessionState: undefined,
      action: 'create-new-workspace',
      locale: undefined,
      returnToPath: '/objects/people',
    });
  });

  it('should default the action when the state is absent', async () => {
    const strategy = new OidcProviderStrategy(buildClient({}));

    const user = await strategy.validate(
      { query: {} } as unknown as Request,
      buildTokenSet({ email: 'ada@example.com' }),
    );

    expect(user.action).toBe('list-available-workspaces');
  });

  it('should redirect with the sign-in state and PKCE only', async () => {
    const strategy = new OidcProviderStrategy(buildClient({}));
    const redirect = jest.fn();

    Object.assign(strategy, { redirect, error: jest.fn() });

    strategy.authenticate({
      method: 'GET',
      url: '/auth/oidc-provider?workspaceId=workspace-id',
      query: { action: 'join-workspace' },
      params: { workspaceId: 'workspace-id' },
      session: {},
    } as unknown as Request);

    await Promise.resolve();

    const authorizationUrl = new URL(redirect.mock.calls[0][0]);

    expect(
      JSON.parse(authorizationUrl.searchParams.get('state') ?? ''),
    ).toEqual({ workspaceId: 'workspace-id', action: 'join-workspace' });
    expect(authorizationUrl.searchParams.get('code_challenge_method')).toBe(
      'S256',
    );
    expect(authorizationUrl.searchParams.get('scope')).toBe(
      'openid email profile',
    );
    expect(authorizationUrl.searchParams.has('session')).toBe(false);
  });
});
