import { useHasMultipleAuthMethods } from '@/auth/sign-in-up/hooks/useHasMultipleAuthMethods';
import { useSignInWithOidcProvider } from '@/auth/sign-in-up/hooks/useSignInWithOidcProvider';
import { lastAuthenticatedMethodState } from '@/auth/states/lastAuthenticatedMethodState';
import {
  SignInUpStep,
  signInUpStepState,
} from '@/auth/states/signInUpStepState';
import { AuthenticatedMethod } from '@/auth/types/AuthenticatedMethod';
import { type SocialSsoSignInUpActionType } from '@/auth/types/SocialSsoSignInUpActionType';
import { useLingui } from '@lingui/react/macro';
import { MainButton } from 'twenty-ui/components/input';
import { IconLock } from 'twenty-ui/icon';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { LastUsedPill } from './LastUsedPill';
import { StyledSsoButtonContainer } from './SignInUpSsoButtonStyles';
import { useTheme } from 'twenty-ui/theme';
import { SignInUpSeparator } from './SignInUpSeparator';

type SignInUpWithOidcProviderProps = {
  action: SocialSsoSignInUpActionType;
  displayName: string;
  isGlobalScope?: boolean;
};

export const SignInUpWithOidcProvider = ({
  action,
  displayName,
  isGlobalScope,
}: SignInUpWithOidcProviderProps) => {
  const theme = useTheme();
  const { t } = useLingui();

  const signInUpStep = useAtomStateValue(signInUpStepState);
  const [lastAuthenticatedMethod, setLastAuthenticatedMethod] = useAtomState(
    lastAuthenticatedMethodState,
  );
  const { signInWithOidcProvider } = useSignInWithOidcProvider();
  const hasMultipleAuthMethods = useHasMultipleAuthMethods();

  const handleClick = () => {
    setLastAuthenticatedMethod(AuthenticatedMethod.OIDC);
    signInWithOidcProvider({ action });
  };

  const isLastUsed = lastAuthenticatedMethod === AuthenticatedMethod.OIDC;

  return (
    <>
      <StyledSsoButtonContainer>
        <MainButton
          startIcon={<IconLock size={theme.icon.size.md} />}
          onClick={handleClick}
          fullWidth
          variant={signInUpStep === SignInUpStep.Init ? 'solid' : 'outline'}
        >{t`Continue with ${displayName}`}</MainButton>
        {isLastUsed && (isGlobalScope || hasMultipleAuthMethods) && (
          <LastUsedPill />
        )}
      </StyledSsoButtonContainer>
      <SignInUpSeparator />
    </>
  );
};
