# Releasing the mobile app to internal testers

Pushing a release tag runs `.github/workflows/mobile-internal-release.yml`. Both kinds of tag publish to internal testers:

- **Android**: builds a signed App Bundle and publishes it to the Google Play **internal testing** track.
- **iOS**: builds and uploads to **TestFlight**. This job is skipped until the repo variable `IOS_RELEASE_ENABLED` is `true`.

The tag picks the environment the app talks to:

| Tag | Environment | API and web app |
|---|---|---|
| `v1.2.0-mobile` | test (`src/environments/environment.ts`) | test-api, test-portal |
| `release-v1.2.0` | prod (`src/environments/environment.prod.ts`) | api, app.gurokonekt.com |

The tag also sets the version: both examples become version **1.2.0**. The build number is `10000 + the GitHub run number`, so every upload is higher than the one before. Test and prod builds share the same app on Play, so testers get whichever was uploaded last; the release name in Play ends in `test` or `prod`.

```bash
git tag v1.2.0-mobile     # test
git tag release-v1.2.0    # prod
git push origin <tag>
```

To build a tag again, run the workflow from the Actions tab and enter the tag.

---

## One-time setup: Android

### 1. Create the upload key

Keep it out of the repo. `*.jks` is git-ignored, but store it somewhere safe as well: losing it means asking Google to reset it.

```bash
keytool -genkeypair -v -keystore gurokonekt-upload.jks -alias upload \
  -keyalg RSA -keysize 2048 -validity 10000
```

### 2. Create the app in Play Console

1. Create the app with package name `app.gurokonekt.com` (already done), and keep **Play App Signing** on.
2. Fill in the required App content forms (privacy policy, data safety, ads, target audience, content rating).
3. In **Testing → Internal testing**, create a tester list (email addresses) and copy the opt-in link for testers.
4. **Upload the first bundle by hand.** Play's API can't create an app's first release. Build it locally from `apps/mobile`:

   ```bash
   GK_VERSION_CODE=10000 GK_VERSION_NAME=0.1.0 ns build android --release --aab --env.production --env.uglify \
     --key-store-path /path/to/gurokonekt-upload.jks --key-store-password '…' \
     --key-store-alias upload --key-store-alias-password '…' --copy-to dist/first.aab
   ```

   Then upload `dist/first.aab` to the internal testing track and roll it out.

### 3. Give GitHub access to Play

1. In Google Cloud (any project), create a service account and download a JSON key for it.
2. In Play Console → **Users and permissions**, invite the service account's email. For this app, give it **Release apps to testing tracks** and **View app information**.

### 4. Add GitHub secrets

Add these under repo **Settings → Secrets and variables → Actions**:

| Secret | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | `base64 -i gurokonekt-upload.jks \| pbcopy` |
| `ANDROID_KEYSTORE_PASSWORD` | keystore password |
| `ANDROID_KEY_ALIAS` | `upload` |
| `ANDROID_KEY_PASSWORD` | key password |
| `PLAY_SERVICE_ACCOUNT_JSON` | contents of the service account JSON key |

Optional variable: `PLAY_RELEASE_STATUS=draft` while Play still lists the app as a draft. The workflow then leaves each release as a draft for you to roll out in Play Console. Remove the variable once releases roll out normally.

### 5. Passkeys and Google sign-in on Play builds

Play re-signs the app with **Google's app signing key**, so store builds don't carry your debug key's fingerprint. Find the SHA-256 of both the **app signing key** and the **upload key** in Play Console → **Test and release → App integrity → App signing**, then add each one in three places:

- **`apps/web/public/.well-known/assetlinks.json`**: add the fingerprints to `sha256_cert_fingerprints`, then redeploy test-portal and app.gurokonekt.com.
- **API `WEBAUTHN_ORIGINS`** (test-api, and the prod API once you push `release-v*` tags): add `android:apk-key-hash:<base64url of the SHA-256>` for each key. To convert:

  ```bash
  python3 -c "import base64,sys; print('android:apk-key-hash:'+base64.urlsafe_b64encode(bytes.fromhex(sys.argv[1].replace(':',''))).decode().rstrip('='))" AA:BB:…
  ```

- **Google Cloud → OAuth Android client** for `app.gurokonekt.com`: add the same SHA-256 values so Google sign-in works on Play builds.

---

## One-time setup: iOS (when the App Store account is ready)

1. **Apple developer account**
   1. Create the App ID `app.gurokonekt.com` with **Associated Domains** turned on.
   2. Create an **Apple Distribution** certificate and export it as a `.p12`.
   3. Create an **App Store** provisioning profile for the app.
2. **App Store Connect**
   1. Create the app.
   2. Create an API key (Users and Access → Integrations) with the **App Manager** role.
3. **Passkeys**: replace `TEAMID` in `apps/web/public/.well-known/apple-app-site-association` with your Team ID, then redeploy test-portal.
4. **GitHub secrets**:

   | Secret | Value |
   |---|---|
   | `APPLE_TEAM_ID` | 10-character Team ID |
   | `IOS_DIST_CERT_P12_BASE64` | `base64 -i dist.p12 \| pbcopy` |
   | `IOS_DIST_CERT_PASSWORD` | `.p12` export password |
   | `IOS_PROVISIONING_PROFILE_BASE64` | `base64 -i GuroKonekt_AppStore.mobileprovision \| pbcopy` |
   | `APP_STORE_CONNECT_ISSUER_ID` | Issuer ID from the API keys page |
   | `APP_STORE_CONNECT_KEY_ID` | Key ID |
   | `APP_STORE_CONNECT_KEY` | contents of the downloaded `.p8` file |

5. **Turn the job on**: set the repo variable `IOS_RELEASE_ENABLED=true`. The next `*-mobile` tag also uploads to TestFlight.
