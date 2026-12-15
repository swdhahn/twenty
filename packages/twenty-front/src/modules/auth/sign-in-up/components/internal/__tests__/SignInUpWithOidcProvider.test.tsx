import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider as JotaiProvider } from 'jotai';
import { MemoryRouter } from 'react-router-dom';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { ThemeProvider } from 'twenty-ui/theme';

import { SignInUpWithOidcProvider } from '@/auth/sign-in-up/components/internal/SignInUpWithOidcProvider';
import { lastAuthenticatedMethodState } from '@/auth/states/lastAuthenticatedMethodState';
import { AuthenticatedMethod } from '@/auth/types/AuthenticatedMethod';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const signInWithOidcProviderMock = jest.fn();

jest.mock('@/auth/hooks/useAuth', () => ({
  useAuth: () => ({
    signInWithOidcProvider: signInWithOidcProviderMock,
  }),
}));

dynamicActivate(SOURCE_LOCALE);

const renderSignInUpWithOidcProvider = () =>
  render(
    <MemoryRouter initialEntries={['/welcome?inviteToken=personal-token']}>
      <JotaiProvider store={jotaiStore}>
        <ThemeProvider colorScheme="light">
          <I18nProvider i18n={i18n}>
            <SignInUpWithOidcProvider
              action="list-available-workspaces"
              displayName="Authentik"
            />
          </I18nProvider>
        </ThemeProvider>
      </JotaiProvider>
    </MemoryRouter>,
  );

describe('SignInUpWithOidcProvider', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetJotaiStore();
  });

  it('labels the button with the configured provider name', () => {
    renderSignInUpWithOidcProvider();

    expect(
      screen.getByRole('button', { name: 'Continue with Authentik' }),
    ).toBeInTheDocument();
  });

  it('starts the OIDC sign-in and remembers the method on click', async () => {
    renderSignInUpWithOidcProvider();

    await userEvent.click(
      screen.getByRole('button', { name: 'Continue with Authentik' }),
    );

    expect(signInWithOidcProviderMock).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'list-available-workspaces',
        workspacePersonalInviteToken: 'personal-token',
      }),
    );
    expect(jotaiStore.get(lastAuthenticatedMethodState.atom)).toBe(
      AuthenticatedMethod.OIDC,
    );
  });
});
