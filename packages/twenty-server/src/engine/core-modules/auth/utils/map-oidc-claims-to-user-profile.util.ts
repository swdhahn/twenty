import { isNonEmptyString } from '@sniptt/guards';

import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';

export type OidcUserProfile = {
  email: string;
  firstName: string | null;
  lastName: string | null;
  picture: string | null;
};

const getStringClaim = (
  claims: Record<string, unknown>,
  claimName: string,
): string | null => {
  const claimValue = claims[claimName];

  return isNonEmptyString(claimValue) ? claimValue : null;
};

export const mapOidcClaimsToUserProfile = (
  claims: Record<string, unknown>,
): OidcUserProfile => {
  const email = getStringClaim(claims, 'email');

  if (!isNonEmptyString(email)) {
    throw new AuthException(
      'The OIDC provider did not return an email address',
      AuthExceptionCode.INVALID_DATA,
    );
  }

  if (claims.email_verified === false) {
    throw new AuthException(
      'Please verify your email address with your identity provider',
      AuthExceptionCode.EMAIL_NOT_VERIFIED,
    );
  }

  const givenName = getStringClaim(claims, 'given_name');
  const familyName = getStringClaim(claims, 'family_name');
  const [firstNameFromFullName, ...lastNameParts] = (
    getStringClaim(claims, 'name') ?? ''
  )
    .trim()
    .split(/\s+/);

  return {
    email,
    firstName: givenName ?? (firstNameFromFullName || null),
    lastName: familyName ?? (lastNameParts.join(' ') || null),
    picture: getStringClaim(claims, 'picture'),
  };
};
