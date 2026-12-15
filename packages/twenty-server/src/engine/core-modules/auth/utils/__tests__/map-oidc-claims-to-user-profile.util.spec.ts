import { AuthExceptionCode } from 'src/engine/core-modules/auth/auth.exception';
import { mapOidcClaimsToUserProfile } from 'src/engine/core-modules/auth/utils/map-oidc-claims-to-user-profile.util';

describe('mapOidcClaimsToUserProfile', () => {
  it('should map standard claims', () => {
    expect(
      mapOidcClaimsToUserProfile({
        email: 'ada@example.com',
        email_verified: true,
        given_name: 'Ada',
        family_name: 'Lovelace',
        picture: 'https://example.com/ada.png',
      }),
    ).toEqual({
      email: 'ada@example.com',
      firstName: 'Ada',
      lastName: 'Lovelace',
      picture: 'https://example.com/ada.png',
    });
  });

  it('should fall back to splitting the name claim', () => {
    expect(
      mapOidcClaimsToUserProfile({
        email: 'ada@example.com',
        name: 'Ada King Lovelace',
      }),
    ).toEqual({
      email: 'ada@example.com',
      firstName: 'Ada',
      lastName: 'King Lovelace',
      picture: null,
    });
  });

  it('should return null names when no name claim exists', () => {
    expect(mapOidcClaimsToUserProfile({ email: 'ada@example.com' })).toEqual({
      email: 'ada@example.com',
      firstName: null,
      lastName: null,
      picture: null,
    });
  });

  it('should throw when the email claim is missing', () => {
    expect(() => mapOidcClaimsToUserProfile({ name: 'Ada' })).toThrow(
      expect.objectContaining({ code: AuthExceptionCode.INVALID_DATA }),
    );
  });

  it('should throw when the email is explicitly unverified', () => {
    expect(() =>
      mapOidcClaimsToUserProfile({
        email: 'ada@example.com',
        email_verified: false,
      }),
    ).toThrow(
      expect.objectContaining({ code: AuthExceptionCode.EMAIL_NOT_VERIFIED }),
    );
  });
});
