import { Injectable } from '@nestjs/common';

import { type Client, Issuer } from 'openid-client';

import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

type OidcProviderClientSettings = {
  issuerUrl: string;
  clientId: string;
  clientSecret: string;
  callbackUrl: string;
};

@Injectable()
export class OidcProviderClientService {
  private cachedClient: {
    settingsKey: string;
    clientPromise: Promise<Client>;
  } | null = null;

  constructor(private readonly twentyConfigService: TwentyConfigService) {}

  // Keyed on settings because they can change at runtime from the admin panel
  async getClient(): Promise<Client> {
    const settings = this.getSettings();
    const settingsKey = JSON.stringify(settings);

    if (this.cachedClient?.settingsKey !== settingsKey) {
      const clientPromise = this.discoverClient(settings).catch(
        (error: unknown) => {
          if (this.cachedClient?.clientPromise === clientPromise) {
            this.cachedClient = null;
          }
          throw error;
        },
      );

      this.cachedClient = { settingsKey, clientPromise };
    }

    return this.cachedClient.clientPromise;
  }

  private getSettings(): OidcProviderClientSettings {
    return {
      issuerUrl: this.twentyConfigService.get('AUTH_OIDC_ISSUER_URL'),
      clientId: this.twentyConfigService.get('AUTH_OIDC_CLIENT_ID'),
      clientSecret: this.twentyConfigService.get('AUTH_OIDC_CLIENT_SECRET'),
      callbackUrl: this.twentyConfigService.get('AUTH_OIDC_CALLBACK_URL'),
    };
  }

  private async discoverClient(
    settings: OidcProviderClientSettings,
  ): Promise<Client> {
    const issuer = await Issuer.discover(settings.issuerUrl);

    return new issuer.Client({
      client_id: settings.clientId,
      client_secret: settings.clientSecret,
      redirect_uris: [settings.callbackUrl],
      response_types: ['code'],
    });
  }
}
