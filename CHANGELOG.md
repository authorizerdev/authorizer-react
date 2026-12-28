# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.2.3] - 2026-12-28

### Fixed

- **A code that does not finish the login no longer looks like a completed one.** When `verify_otp` answers without an access token and asks for another factor, `AuthorizerVerifyOtp` now shows that factor (authenticator code, email or SMS code, or passkey). Before, it called `onLogin` without a token. Any other reply without a token is shown as an error.
- **"Resend OTP" no longer calls `onLogin`.** After a social login it closed the code screen before the user could enter the new code.
- A locked account now sees the locked-account message after submitting a code, as on the login form.

## [2.2.2] - 2026-12-17

### Security

- **Redirects to script URLs are refused.** A `redirect_uri` or `redirectURL` taken from the page URL is checked before any navigation. `AuthorizerRoot` drops one that uses `javascript:`, `data:`, `vbscript:` or `blob:` and falls back to the page origin. `AuthorizerMagicLinkLogin` does not navigate to it. `AuthorizerResetPassword` now follows only an http(s) URL on the same origin or the configured `redirectURL`'s origin. Before, such a link could run script on the login page's origin.
  - **Native and hybrid apps keep working:** custom-scheme callbacks such as `myapp://callback` or `capacitor://localhost/cb` are still followed, as in authorizer-js.

### Changed

- Requires `@authorizerdev/authorizer-js` **^4.2.1**, which checks the schemes of `authorizerURL` and `redirectURL` passed to the provider: `authorizerURL` must be http(s), and `redirectURL` must not be a script URL.

## [2.2.1] - 2026-11-17

### Fixed

- **Social login on Authorizer's login page now resumes the authorization request** ([authorizerdev/authorizer#855](https://github.com/authorizerdev/authorizer/issues/855)). When `/authorize` opens the login page (`/app` or `/app/signup`), `AuthorizerSocialLogin` sends that page's own URL as `redirect_uri`, with the `/authorize` parameters in the query string, instead of the client's callback. The login then comes back to `/app`, which replays the request to `/authorize`. A client whose callback is outside `--allowed-origins` can now use social login, and self-registered clients get the consent screen. Fragment parameters (`response_mode=fragment`) move into the query string.
  - **Requires Authorizer 2.4.6 or later**, which accepts its own `/app` as a social-login `redirect_uri`. The hosted login page ships in the same image as the server, so it always meets this.
  - **No change anywhere else:** it applies only when the page's origin equals `authorizerURL` and its URL carries both `client_id` and `response_type`. On your own site, `AuthorizerSocialLogin` sends the same `redirect_uri` as before.

## [2.0.0-rc.1] - 2025-12-30

### 🚀 Major Changes

#### Build System Migration
- **BREAKING**: Migrated from `tsdx` to `tsup` for faster builds and better TypeScript support
- Updated build output format:
  - CJS: `dist/index.cjs` (was `dist/index.js`)
  - ESM: `dist/index.mjs` (was `dist/authorizer-react.esm.js`)
  - Types: `dist/index.d.ts`
- Added modern `exports` field in package.json for better module resolution

#### Dependencies Update
- **BREAKING**: Updated `@authorizerdev/authorizer-js` from `^2.0.3` to `3.0.0-rc.1`
- Updated React from `^18.2.0` to `^18.3.1` (dev dependency)
- Updated TypeScript from `^5.2.2` to `^5.7.2`
- Updated Storybook from `^8.2.7` to `8.4.0` (pinned versions)
- Updated all other dev dependencies to latest stable versions
- **BREAKING**: Minimum Node.js version increased from `>=10` to `>=18`

#### Type System Updates
- **BREAKING**: Updated type imports to match authorizer-js v3:
  - `SignupInput` → `SignUpRequest`
  - `LoginInput` → `LoginRequest`
  - `VerifyOtpInput` → `VerifyOTPRequest`
  - `MagicLinkLoginInput` → `MagicLinkLoginRequest`
- Fixed token type handling to use full `AuthResponse` instead of partial objects
- Added null safety checks for `expires_in` field

#### Code Modernization
- Removed unused React imports (using new JSX transform)
- Updated all components to use modern React patterns
- Fixed TypeScript strict mode compliance
- Improved type safety throughout the codebase

### ✨ New Features
- Added `type-check` script for TypeScript validation
- Improved ESLint configuration with React and TypeScript support
- Better error handling and type safety

### 🔧 Technical Improvements
- Faster build times with tsup (esbuild-based)
- Better tree-shaking and code splitting
- Improved source maps
- Modern module resolution with package.json exports

### 📝 Migration Guide

If you're upgrading from v1.x:

1. **Update your imports** (if using types directly):
   ```typescript
   // Old
   import { SignupInput, LoginInput } from '@authorizerdev/authorizer-js';
   
   // New
   import { SignUpRequest, LoginRequest } from '@authorizerdev/authorizer-js';
   ```

2. **Ensure Node.js >= 18** is installed

3. **Rebuild your project** after updating the package

### ⚠️ Breaking Changes
- Build output file names changed (CJS/ESM)
- Type names updated to match authorizer-js v3
- Minimum Node.js version is now 18+
- Some internal APIs may have changed

---

## [1.3.3] - Previous Release

Previous stable release before major v2.0.0 update.

