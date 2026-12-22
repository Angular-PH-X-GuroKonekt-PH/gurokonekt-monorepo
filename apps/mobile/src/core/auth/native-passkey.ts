import { Device, Utils } from '@nativescript/core';
import { environment } from '../../environments/environment';
import { base64ToBase64Url, base64UrlToBase64 } from './base64url';

/**
 * Creates and uses passkeys with the platform's own passkey support:
 * Android Credential Manager (androidx.credentials, Android 9+) and iOS
 * AuthenticationServices (iOS 16+). Both take the server's WebAuthn options and
 * return the same JSON the web's @simplewebauthn/browser sends to the API.
 *
 * The platform only allows this for the RP ID domain once that domain lists
 * the app (/.well-known/assetlinks.json and apple-app-site-association).
 */

export class PasskeyCancelledError extends Error {}
export class PasskeyUnsupportedError extends Error {}
/** The device already holds a passkey for this account (excludeCredentials matched). */
export class PasskeyExistsError extends Error {}
/** Sign-in: no passkey for GuroKonekt is saved on this device. */
export class NoPasskeyError extends Error {}

/** WebAuthn options as the API returns them (PublicKeyCredential*OptionsJSON). */
export type PasskeyOptionsJSON = Record<string, any>;
export type PasskeyResponseJSON = Record<string, unknown>;

export function passkeysSupported(): boolean {
  if (__ANDROID__) return android.os.Build.VERSION.SDK_INT >= 28;
  if (__IOS__) return parseFloat(Device.osVersion) >= 16;
  return false;
}

/** Friendly default name for a new passkey, like the web's "Chrome on Android". */
export function thisDeviceName(): string {
  const name = __IOS__ ? `GuroKonekt app on ${Device.model}` : `GuroKonekt app on ${Device.manufacturer} ${Device.model}`;
  return name.slice(0, 60);
}

export function createPasskey(options: PasskeyOptionsJSON): Promise<PasskeyResponseJSON> {
  if (!passkeysSupported()) return Promise.reject(new PasskeyUnsupportedError());
  return __ANDROID__ ? androidCreate(options) : iosCreate(options);
}

export function getPasskey(options: PasskeyOptionsJSON): Promise<PasskeyResponseJSON> {
  if (!passkeysSupported()) return Promise.reject(new PasskeyUnsupportedError());
  return __ANDROID__ ? androidGet(options) : iosGet(options);
}

// --- Android ----------------------------------------------------------------

/* eslint-disable @typescript-eslint/no-explicit-any */
const credentials = (): any => (globalThis as any).androidx.credentials;

function credentialManager(context: any): any {
  const manager = credentials().CredentialManager;
  // Kotlin companion factory; exposed as a static or through Companion depending on the build.
  return manager.create ? manager.create(context) : manager.Companion.create(context);
}

function androidContext(): { activity: any; executor: any } {
  const activity = Utils.android.getCurrentActivity() ?? Utils.android.getApplicationContext();
  const executor = (globalThis as any).androidx.core.content.ContextCompat.getMainExecutor(activity);
  return { activity, executor };
}

function androidCreate(options: PasskeyOptionsJSON): Promise<PasskeyResponseJSON> {
  return new Promise((resolve, reject) => {
    const { activity, executor } = androidContext();
    const request = new (credentials().CreatePublicKeyCredentialRequest)(JSON.stringify(options));
    credentialManager(activity).createCredentialAsync(
      activity,
      request,
      null,
      executor,
      new (credentials().CredentialManagerCallback)({
        onResult: (response: any) => resolve(JSON.parse(response.getRegistrationResponseJson())),
        onError: (error: any) => reject(androidError(error)),
      }),
    );
  });
}

function androidGet(options: PasskeyOptionsJSON): Promise<PasskeyResponseJSON> {
  return new Promise((resolve, reject) => {
    const { activity, executor } = androidContext();
    const option = new (credentials().GetPublicKeyCredentialOption)(JSON.stringify(options));
    const request = new (credentials().GetCredentialRequest.Builder)().addCredentialOption(option).build();
    credentialManager(activity).getCredentialAsync(
      activity,
      request,
      null,
      executor,
      new (credentials().CredentialManagerCallback)({
        onResult: (response: any) => {
          const credential = response.getCredential();
          if (credential instanceof credentials().PublicKeyCredential) {
            resolve(JSON.parse(credential.getAuthenticationResponseJson()));
          } else {
            reject(new NoPasskeyError());
          }
        },
        onError: (error: any) => reject(androidError(error)),
      }),
    );
  });
}

function androidError(error: any): Error {
  const className = `${error?.getClass?.().getName?.() ?? ''}`;
  const type = `${error?.getType?.() ?? ''}`;
  const message = `${error?.getErrorMessage?.() ?? error?.getMessage?.() ?? ''}`;
  if (/Cancellation/.test(className) || /USER_CANCELED/.test(type)) return new PasskeyCancelledError(message);
  if (/NoCredentialException/.test(className)) return new NoPasskeyError(message);
  // excludeCredentials match is reported as a DOM InvalidStateError.
  if (/InvalidStateError/.test(type) || /already/i.test(message)) return new PasskeyExistsError(message);
  if (/Unsupported|ProviderConfiguration/.test(className)) return new PasskeyUnsupportedError(message);
  return new Error(message || 'Passkey request failed');
}

// --- iOS --------------------------------------------------------------------

const ERROR_CANCELED = 1001; // ASAuthorizationErrorCanceled
const ERROR_MATCHED_EXCLUDED = 1006; // ASAuthorizationErrorMatchedExcludedCredential (iOS 18)

const dataFrom = (value: string): any =>
  (globalThis as any).NSData.alloc().initWithBase64EncodedStringOptions(base64UrlToBase64(value), 0);
const encode = (data: any): string | null => (data ? base64ToBase64Url(data.base64EncodedStringWithOptions(0)) : null);

/** Keeps each delegate alive until the system sheet finishes. */
const pending = new Set<unknown>();

function iosPerform(request: any, toJson: (credential: any) => PasskeyResponseJSON): Promise<PasskeyResponseJSON> {
  const g = globalThis as any;
  return new Promise((resolve, reject) => {
    const Delegate = g.NSObject.extend(
      {
        authorizationControllerDidCompleteWithAuthorization(_controller: any, authorization: any) {
          pending.delete(delegate);
          try {
            resolve(toJson(authorization.credential));
          } catch (error) {
            reject(error);
          }
        },
        authorizationControllerDidCompleteWithError(_controller: any, error: any) {
          pending.delete(delegate);
          if (error?.code === ERROR_CANCELED) reject(new PasskeyCancelledError(error.localizedDescription));
          else if (error?.code === ERROR_MATCHED_EXCLUDED) reject(new PasskeyExistsError(error.localizedDescription));
          else reject(new Error(error?.localizedDescription || 'Passkey request failed'));
        },
        presentationAnchorForAuthorizationController() {
          return Utils.ios.getWindow();
        },
      },
      { protocols: [g.ASAuthorizationControllerDelegate, g.ASAuthorizationControllerPresentationContextProviding] },
    );
    const delegate = Delegate.new();
    pending.add(delegate);
    const controller = g.ASAuthorizationController.alloc().initWithAuthorizationRequests([request]);
    controller.delegate = delegate;
    controller.presentationContextProvider = delegate;
    controller.performRequests();
  });
}

function iosProvider(options: PasskeyOptionsJSON): any {
  const rpId = options['rp']?.id ?? options['rpId'] ?? environment.passkeyRpId;
  return (globalThis as any).ASAuthorizationPlatformPublicKeyCredentialProvider.alloc().initWithRelyingPartyIdentifier(rpId);
}

function iosCreate(options: PasskeyOptionsJSON): Promise<PasskeyResponseJSON> {
  const request = iosProvider(options).createCredentialRegistrationRequestWithChallengeNameUserID(
    dataFrom(options['challenge']),
    options['user']?.name ?? '',
    dataFrom(options['user']?.id ?? ''),
  );
  request.userVerificationPreference = 'required';
  return iosPerform(request, (credential) => {
    const id = encode(credential.credentialID);
    return {
      id,
      rawId: id,
      type: 'public-key',
      authenticatorAttachment: 'platform',
      clientExtensionResults: {},
      response: {
        clientDataJSON: encode(credential.rawClientDataJSON),
        attestationObject: encode(credential.rawAttestationObject),
        transports: ['internal', 'hybrid'],
      },
    };
  });
}

function iosGet(options: PasskeyOptionsJSON): Promise<PasskeyResponseJSON> {
  const request = iosProvider(options).createCredentialAssertionRequestWithChallenge(dataFrom(options['challenge']));
  request.userVerificationPreference = 'required';
  return iosPerform(request, (credential) => {
    const id = encode(credential.credentialID);
    return {
      id,
      rawId: id,
      type: 'public-key',
      authenticatorAttachment: 'platform',
      clientExtensionResults: {},
      response: {
        clientDataJSON: encode(credential.rawClientDataJSON),
        authenticatorData: encode(credential.rawAuthenticatorData),
        signature: encode(credential.signature),
        userHandle: encode(credential.userID) ?? undefined,
      },
    };
  });
}
