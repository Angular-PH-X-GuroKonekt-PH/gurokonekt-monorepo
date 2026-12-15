# GuroKonekt Mobile — Design Spec

> Source of truth: the Angular web app (`apps/web`). This document turns the web app's visual language and screens into a NativeScript + Angular mobile app (`apps/mobile`).
> Status: **v1 draft**. Nothing here is implemented yet; the mobile app is still the Nx starter.

---

## 1. Purpose & principles

1. **Same brand as the web app.** Orange primary, navy brand, Inter font, rounded and soft surfaces. A user moving between web and mobile should feel they are in the same product.
2. **Native navigation, not a web port.** Sidebar → bottom tabs, modals → bottom sheets, tables → card lists, hover → pressed states.
3. **One-hand reach.** Primary actions sit in the lower half of the screen (sticky footer CTAs, bottom sheets, tab bar).
4. **Same data, same words.** Labels, status names and copy match the web app, and types come from `@gurokonekt/models`.

### Intentional differences from web

| Web | Mobile |
|---|---|
| Fixed top navbar + left sidebar (Flowbite drawer below `sm`) | ActionBar + bottom tab bar per role |
| Notification dropdown in navbar | Dedicated **Notifications** screen (bell in ActionBar) |
| Centered modal dialogs (`bg-black/40`, `rounded-2xl`) | Bottom sheets (`rounded-t-3xl`) and native confirm dialogs |
| Data tables (bookings, availability) | Vertical card lists with a status badge and an action sheet |
| Hover lift (`hover:-translate-y-1`, `hover:shadow-xl`) | Pressed state (opacity 0.85 / darker shade) |
| Toast top-right | Snackbar/toast at top, under the safe area |
| Gradient-clipped heading text | Solid `blue-900` heading (NativeScript can't clip a gradient to text) |

---

## 2. Design tokens

The web app uses Tailwind v4 default palettes, while `@nativescript/tailwind` 2.x is Tailwind v3. **The class names are identical** (`orange-500`, `gray-200`…), so mobile templates can use the same utility classes as web. The hex values below are the Tailwind v3 equivalents. v4 defines colors in oklch, and the hex values are visually equivalent.

### 2.1 Color

#### Brand

| Token | Tailwind class | Hex | Web usage |
|---|---|---|---|
| `primary` | `orange-500` | `#F97316` | Primary buttons, active nav, focus borders, badges (bg ×48, text ×65, border ×54) |
| `primary-pressed` | `orange-600` | `#EA580C` | Hover/pressed, link text |
| `primary-soft` | `orange-50` | `#FFF7ED` | Active nav item bg, subtle highlights |
| `primary-tint` | `orange-100` | `#FFEDD5` | Pending badge bg, chips |
| `primary-light` | `orange-400` | `#FB923C` | Gradient end |
| `accent-warm` | `amber-400` | `#FBBF24` | Greeting-card CTA gradient end |
| `brand` | `blue-900` | `#1E3A8A` | "Guro" wordmark, headings |
| `brand-deep` | `blue-950` / `slate-950` | `#172554` / `#020617` | Hero / greeting card background |
| `brand-indigo` | `indigo-900` | `#312E81` | Hero card gradient stop |
| Logo blue | — | `#1800AD` | Logo only (`apps/web/src/assets/logos/`) |
| Logo orange | — | `#FF751F` | Logo only |

#### Neutrals

| Role | Class | Hex |
|---|---|---|
| Heading text | `gray-900` | `#111827` |
| Strong body | `gray-700` | `#374151` |
| Body text | `gray-600` | `#4B5563` |
| Secondary text | `gray-500` | `#6B7280` |
| Muted / icons | `gray-400` | `#9CA3AF` |
| Placeholder | `gray-300` | `#D1D5DB` |
| Border (default) | `gray-200` | `#E5E7EB` |
| Border (subtle) / skeleton | `gray-100` | `#F3F4F6` |
| Surface (alt) | `gray-50` | `#F9FAFB` |
| Surface | `white` | `#FFFFFF` |
| Scrim | `black/40` | `rgba(0,0,0,0.4)` |

#### Semantic (from toast / alert / badges)

| State | Background | Border | Foreground |
|---|---|---|---|
| Success | `green-50` `#F0FDF4` | `green-200` `#BBF7D0` | `green-700` `#15803D` (icon `green-400`) |
| Error | `red-50` `#FEF2F2` | `red-200` `#FECACA` | `red-700` `#B91C1C` (actions `red-600` `#DC2626`) |
| Warning | `yellow-50` `#FEFCE8` | `yellow-200` `#FEF08A` | `yellow-700` `#A16207` (icon `yellow-400`) |
| Info | `blue-50` `#EFF6FF` | `blue-200` `#BFDBFE` | `blue-700` `#1D4ED8` (icon `blue-400`) |
| Rating star | — | — | `yellow-400` `#FACC15` |

### 2.2 Gradients

NativeScript supports `background: linear-gradient(...)` on views. NS can't clip a gradient to text, so text is always solid.

| Name | Definition | Use on mobile |
|---|---|---|
| `gradient-primary` | `linear-gradient(to right, #F97316, #FB923C)` | Primary button, FAB |
| `gradient-cta-warm` | `linear-gradient(to right, #F97316, #FB923C, #FBBF24)` | Greeting-card CTA |
| `gradient-hero` | `linear-gradient(135deg, #020617, #172554, #312E81)` | Dashboard greeting card |
| `gradient-page` | `linear-gradient(to bottom right, #EFF6FF, #FFF7ED, #EFF6FF)` | Auth screens background only |
| Heading gradient (web) | `blue-900 → orange-600 → blue-900` text | **Dropped**: use solid `brand` `#1E3A8A` |

Disabled primary button: solid `gray-300` `#D1D5DB`, with no shadow.

### 2.3 Typography

**Font family: Inter** (same as web). Ship the TTFs in `apps/mobile/src/fonts/`:
`Inter-Regular.ttf` (400), `Inter-Medium.ttf` (500), `Inter-SemiBold.ttf` (600), `Inter-Bold.ttf` (700).

```css
/* iOS resolves by family name, Android by file name, so list both */
.font-sans      { font-family: "Inter", "Inter-Regular"; }
.font-medium    { font-family: "Inter", "Inter-Medium";   font-weight: 500; }
.font-semibold  { font-family: "Inter", "Inter-SemiBold"; font-weight: 600; }
.font-bold      { font-family: "Inter", "Inter-Bold";     font-weight: 700; }
```

Type scale, mapped from web usage. The web's main body size is `text-sm` (×461), and mobile bumps body to 15–16 for readability.

| Style | Size / line | Weight | Color | Web equivalent |
|---|---|---|---|---|
| Display | 30 / 36 | Bold | `brand` | Auth hero `sm:text-3xl` |
| Title (screen) | 24 / 32 | Bold | `gray-900` | Page title `text-2xl font-bold` |
| Section heading | 18 / 26 | SemiBold | `gray-900` | Modal/section `text-lg font-semibold` |
| Card title | 16 / 24 | SemiBold | `gray-900` | Card names |
| Body | 15 / 22 | Regular | `gray-600` | `text-sm` |
| Body strong | 15 / 22 | Medium | `gray-700` | `text-sm font-medium` |
| Caption | 13 / 18 | Regular | `gray-500` | `text-xs` |
| Badge | 12 / 16 | Bold | per status | `text-[0.8rem] font-bold` |
| Button | 16 / 20 | Bold | white / primary | `.btn-gradient-primary text-base font-bold` |

The wordmark is "Guro" (`brand`, Bold) + "Konekt" (`primary`, Bold) in one `FormattedString`, 20pt.

### 2.4 Spacing

A 4-pt scale, using Tailwind's default spacing (`1` = 4 DIP).

- Screen horizontal padding: **16** (`px-4`), the same as web's mobile `px-4`
- Card padding: **16** (`p-4`); hero cards **20–24** (`p-5`/`p-6`)
- Gap between cards / sections: **12** / **24** (`gap-3` / `mb-6`)
- Form field vertical rhythm: **16** between fields, **6** label→input
- List row min height: **56**

### 2.5 Radius

| Token | Value | Use | Web source |
|---|---|---|---|
| `rounded-lg` | 8 | Small buttons, nav items, pagination | `rounded-lg` ×142 |
| `rounded-xl` | 12 | **Inputs**, mentor card, chips (square) | `.form-control-input`, `mentor-card` |
| `rounded-2xl` | 16 | **Cards**, sheets' inner panels | `rounded-2xl` ×78, modals |
| `rounded-3xl` | 24 | Section cards, **bottom sheet top corners** | `section-card` |
| `rounded-[32]` | 32 | Greeting/hero card | `rounded-4xl` |
| `rounded-full` | 9999 | **Primary buttons**, badges, avatars, pills | `rounded-full` ×172 |

### 2.6 Elevation / shadow

NativeScript 8+ supports `box-shadow` on both platforms. Keep shadows soft.

| Level | Web | Mobile |
|---|---|---|
| 0 | — | Flat with `border-gray-200` (default for list cards) |
| 1 | `shadow-sm` | `box-shadow: 0 1 2 rgba(0,0,0,0.05)` (cards) |
| 2 | `shadow-lg` | `box-shadow: 0 6 16 rgba(0,0,0,0.10)` (primary button, toast) |
| 3 | `shadow-xl` | `box-shadow: 0 12 24 rgba(0,0,0,0.12)` (bottom sheet, hero card) |

### 2.7 Dark mode

The web app has no dark mode, so **v1 ships light-only**. Force light appearance (iOS `UIUserInterfaceStyle = Light` in `Info.plist`; Android `Theme.*.Light` / `AppCompatDelegate.MODE_NIGHT_NO`). The Tailwind config keeps `darkMode: ['class', '.ns-dark']` so dark mode can be added later.

---

## 3. Tailwind setup (applied)

The source of truth is the files themselves. The snippets below are summaries.

- **Tailwind v3 is installed locally** in `apps/mobile` (`tailwindcss@^3.4.17` devDependency), because `@nativescript/tailwind` needs v3 and the monorepo root has v4 for the web apps.
- **`@nativescript/tailwind` autoload is off** (`tailwind: { autoload: false }` in `nativescript.config.ts`). Autoload passes plugin *names* to `postcss-loader`, which resolves them from the root `node_modules` and loads v4. Instead, `webpack.config.js` resolves `tailwindcss`, `@nativescript/tailwind` and `@csstools/postcss-is-pseudo-class` from `apps/mobile` and injects them in a final `chainWebpack` step.
- **Fonts:** Inter 400/500/600/700 TTFs (Google Fonts, OFL; license in `src/fonts/Inter-OFL.txt`) are in `src/fonts/`. Their PostScript names match their file names, so `font-family: 'Inter-Bold'` works on both iOS and Android.
- `.gitignore` ignores `*.css` (a template default); `!src/app.css` keeps the global stylesheet tracked.

`apps/mobile/tailwind.config.js`:

```js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{css,xml,html,vue,svelte,ts,tsx}'],
  darkMode: ['class', '.ns-dark'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#FFF7ED', 100: '#FFEDD5', 400: '#FB923C',
          DEFAULT: '#F97316', 500: '#F97316', 600: '#EA580C', 700: '#C2410C',
        },
        brand: { DEFAULT: '#1E3A8A', deep: '#172554', ink: '#020617' },
      },
      fontFamily: {
        sans: ['Inter', 'Inter-Regular'],
      },
      borderRadius: { '4xl': '32px' },
    },
  },
  corePlugins: { preflight: false },
};
```

`apps/mobile/src/app.css` (picked up automatically by the NS webpack config; see the file for the full set: `.btn-primary`, `.btn-outline`, `.input`, `.input-focused`, `.input-error`, `.card` and the per-weight font overrides):

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

Page { background-color: #FFFFFF; font-family: "Inter", "Inter-Regular"; color: #4B5563; }

@layer components {
  .btn-primary   { @apply rounded-full px-8 py-4 text-base font-bold text-white text-center;
                   background: linear-gradient(to right, #F97316, #FB923C); }
  .btn-primary[isEnabled="false"] { background: #D1D5DB; }
  .input         { @apply rounded-xl border-2 border-gray-200 px-4 py-3 text-base text-gray-900 bg-white;
                   placeholder-color: #D1D5DB; }
  .input-focused { @apply border-orange-500; }
  .input-error   { @apply border-red-600; }
  .card          { @apply rounded-2xl bg-white border border-gray-200 p-4; }
}
```

NativeScript Tailwind limits:
- `hover:` / `focus:` don't apply. Use `:highlighted` for pressed state on Button, and toggle a class for focus on `TextField`.
- Use the `android:` / `ios:` variants for platform tweaks.
- `gap-*` only works inside `FlexboxLayout`. Use margins in `StackLayout`/`GridLayout`.
- No `transition`; use NS `animate()` for motion.

> Unlike web, mobile *does* define a `primary-*` palette. On web, `lib/ui` `gk-button` references `bg-primary-600`, which is undefined there, so callers patch it with `bg-orange-500`. See §9.

---

## 4. Components

Each entry lists the web source and then the mobile spec.

### 4.1 Buttons

| Variant | Web source | Mobile spec |
|---|---|---|
| **Primary** | `.btn-gradient-primary` (`apps/web/src/styles.css`) | Full-width, height **52**, `rounded-full`, `gradient-primary`, white Bold 16, shadow L2. Pressed: opacity 0.85. Disabled: `gray-300`, no shadow. Loading: ActivityIndicator (white) replaces the label |
| **Secondary / Outline** | `gk-button` outline (`lib/ui/src/lib/button/button.ts`) | Height 48, `rounded-full`, `border-2 border-orange-500`, text `orange-600` SemiBold, transparent bg. Pressed: `bg-orange-50` |
| **Danger** | cancel/reject modals | Height 48, `rounded-full`, bg `red-600`, white SemiBold. Use only in destructive confirmations |
| **Text / link** | inline links | `orange-600` SemiBold 15, min touch target 44×44 |
| **Small** | `gk-button size=sm` | Height 36, `rounded-lg`, px-3, 13pt SemiBold (inline card actions) |
| **Auth provider** (Google, Passkey) | `.auth-provider-button`, `core/auth/components/*-sign-in-button` | Height 48, `rounded-full`, white bg, `border #DADCE0`, text `#3C4043` Medium 14, icon 18 left-aligned at 12. Follow Google's branding: use the native Google Sign-In button where the plugin provides one |
| **Icon button** | navbar bell/hamburger | 44×44 hit area, 24 icon `gray-600`. Notification badge: `orange-500` circle, min 18, white Bold 11 |

### 4.2 Text inputs

From `.form-control-input`:

- `TextField` / `TextView`, height **52**, `rounded-xl`, `border-2 border-gray-200`, `px-4`, text 16 `gray-900`, placeholder `gray-300`.
- **Focused:** border `orange-500`. **Error:** border `red-600`, with an error message below it (13pt `red-600`, from `form-field-error`).
- **Label** above: 14 Medium `gray-700`, 6 gap. Mark required fields with `*` in `orange-500`.
- **Password:** trailing eye icon toggles `secure`.
- **Phone:** country-code picker on the left (reuse `lib/utils` phone/country helpers), then the number field.
- **Select / dropdown** (timezone, country, expertise): read-only field with a chevron that opens a searchable list screen or bottom sheet.
- Set `keyboardType` (`email`, `phone`, `number`), `autocapitalizationType="none"` for email, and `returnKeyType="next"` to chain fields.

### 4.3 Cards

| Card | Web source | Mobile spec |
|---|---|---|
| **Base card** | `section-card` | `rounded-2xl`, white, `border-gray-200`, p-4, shadow L1 |
| **Greeting / hero** | `shared/components/greeting-card` | `rounded-[32]`, `gradient-hero`, p-6. Greeting in white Bold 22, subtitle `blue-100`. CTA pill uses `gradient-cta-warm`. Decorative blurred blobs → two semi-transparent circles (`orange-500/30`, `blue-500/30`) behind the content |
| **Mentor card** | `features/mentor/components/mentor-card` | Row: avatar 56 `rounded-xl`, then name (SemiBold 16), expertise (13 `gray-500`) and rating (stars `yellow-400` + count). Tags as chips below. Whole card is tappable → Mentor Profile |
| **Stat card** (mentor dashboard) | `mentor-dashboard-page` | 2-column grid, `rounded-2xl`, p-4, icon in `orange-50` circle, value Bold 24 `gray-900`, label 13 `gray-500` |
| **Booking card** (replaces tables) | `bookings-table`, `mentor-bookings-table` | Top row: avatar + name + status badge. Below: date/time (icon + 14 `gray-700`), session type. Footer: role-specific actions (mentor: Approve / Reject; both: Details). The overflow `⋯` opens an action sheet |
| **Availability slot card** | `mentor-manage-availability-page` | Day header, then time-range rows with edit/delete icon buttons. Swipe-to-delete is optional |

### 4.4 Status badge

From `shared/components/session-badge`: `rounded-full`, px-3 py-1, Bold 12, a 14pt icon, then the label.

| Status | Background | Text / icon | Icon |
|---|---|---|---|
| Pending | `orange-100` | `orange-700` `#C2410C` | clock |
| Approved | `blue-100` | `blue-700` | check |
| Completed | `blue-100` | `blue-700` | check |
| Rejected | `red-100` | `red-700` | alert-circle |
| Cancelled | `gray-100` | `gray-700` | alert-circle |

### 4.5 Feedback

- **Toast / snackbar** (`shared/components/toast`, `toast.service.ts`): slides in from the top, under the safe area. Margin 16, `rounded-xl`, `border-2`, semantic bg/border (§2.1), icon + 14 Medium text, shadow L2. Auto-dismisses after 4s; swipe up to dismiss. Same API shape as the web `ToastService` (`success | error | warning | info`).
- **Inline alert** (`shared/components/alert`): same colors as toast, embedded in content, `rounded-xl` p-3.
- **Confirmations:** native `Dialogs.confirm` for simple yes/no (logout, delete slot). Use a bottom sheet when input is needed.
- **Loading:** skeleton blocks (`gray-100`, `rounded-lg`, pulse via opacity animation 0.5↔1), mirroring `shared/components/skeleton-loaders/*`. Full-screen loading is only for app start.
- **Empty states:** centered 48 icon (`gray-300`), title SemiBold 16 `gray-900`, a caption, and an optional primary/outline CTA.

### 4.6 Bottom sheets (replace web modals)

Web modals: `cancel-booking-modal`, approve/reject/update/booking-details, `availability-slot-modal`, `mentee-review-modal`, `avatar-crop-modal`.

- Scrim `black/40`. Sheet is white, `rounded-t-3xl`, shadow L3, and has a grab handle (36×4 `gray-300` pill, 8 from the top).
- Header: title SemiBold 18 + close icon, with `border-b border-gray-100` and px-6 py-4.
- Body: p-6. Footer: buttons stacked full-width (primary on top), padded by the safe-area bottom inset.
- `avatar-crop-modal` → a full-screen crop page (native image cropper), not a sheet.

### 4.7 Other components

| Component | Web source | Mobile spec |
|---|---|---|
| Avatar | navbar `h-8 w-8 rounded-full`, fallback `assets/img/no_profile_avatar.png` | Sizes 32 / 40 / 56 / 96. `rounded-full` for people and `rounded-xl` in mentor cards. Fallback is the same PNG, copied to `src/assets/images/` |
| Star rating | `shared/components/star-rating` | `yellow-400` filled, `gray-300` empty, 16 (display) / 32 (input, in the review sheet) |
| Option chips | `shared/components/profile-setup` chips | `rounded-full`, px-4 py-2, `border-2 border-gray-200`, 14 Medium `gray-700`. Selected: `bg-orange-50 border-orange-500 text-orange-600`. Wrap in a `FlexboxLayout flexWrap="wrap"` |
| Stepper | `profile-setup` stepper, registration stepper | Top progress bar (4 high, `gray-100` track, `orange-500` fill) + "Step 2 of 5" caption. Back in the ActionBar; Continue in the sticky footer |
| Week picker | `shared/components/week-picker` (Flowbite datepicker) | Horizontal scroll of 7 day pills. Selected: `bg-orange-500` white text. Chevrons step a week; tapping the month label opens a native date picker |
| Time slots | `book-session` slots | 3-column grid of `rounded-xl` slot pills, styled like the chips |
| Segmented control | notification All/Unread/Read tabs (`border-orange-500` underline) | Underlined tabs: active `orange-600` SemiBold with a 2pt `orange-500` underline, inactive `gray-500` |
| Search bar | find-mentors search | `rounded-xl` `bg-gray-50` field with a leading search icon; filter icon button on the right opens the filter sheet |
| Timezone mismatch banner | `shared/components/timezone-mismatch` | Warning inline alert at the top of the booking screens |

### 4.8 Icons

The web uses `app-icon` (`apps/web/src/app/shared/components/icon/icon.component.ts`): Heroicons-style outline SVGs, 24×24, stroke 1.5, plus SVGs in `apps/web/src/assets/icons/`.

Mobile options, in order of preference:
1. **Heroicons outline as an icon font** (or `@nativescript-community/ui-svg` to render the same SVG paths). This keeps names consistent with web `IconName`.
2. Use the same names everywhere: `chart-bar`, `squares-2x2`, `users`, `book-open`, `calendar-days`, `cog-6-tooth`, `bell`, `clock`, `check-mark`, `alert-circle`, `search`, `chevron-*`, `eye`.

Sizes: 24 (nav/actions), 20 (inline in inputs), 16 (badges/meta). Default color `gray-500`; active `orange-500`.

---

## 5. Navigation & app shell

### 5.1 Structure

```
Root (page-router-outlet)
├── Auth stack (no tabs, gradient-page background)
│   ├── Login
│   ├── Register → role select → stepper → confirmation
│   ├── Forgot password / Reset password
│   └── Verify email (success / expired / already-verified)
├── Onboarding stack (profile-setup, after first login)
└── Main (bottom tabs, role-based)
    ├── Mentee: Home · Find Mentors · Bookings · Profile
    └── Mentor: Home · Bookings · Availability · Profile
        (each tab has its own stack: e.g. Find Mentors → Mentor Profile → Book Session)
```

Implementation: `@nativescript/angular` `page-router-outlet` with a `TabView` (or the bottom-navigation pattern), and a named `page-router-outlet` per tab. Guards mirror the web's `menteeCanMatch` / `mentorCanMatch` to pick the tab set.

### 5.2 Bottom tab bar

The tab bar replaces `layouts/components/sidebars/sidebar` and its nav items in `layouts/layout.ts`.

| Mentee tab | Icon | Web route |
|---|---|---|
| Home | `chart-bar` | `dashboard` |
| Find Mentors | `users` | `find-mentors` |
| Bookings | `book-open` | `booking-overview` |
| Profile | avatar / `user` | `settings/*` |

| Mentor tab | Icon | Web route |
|---|---|---|
| Home | `squares-2x2` | `dashboard` |
| Bookings | `book-open` | `booking-overview` |
| Availability | `calendar-days` | `manage-availability` |
| Profile | avatar / `user` | `settings/*` |

- Bar is white with `border-t border-gray-200`. Height 56 + bottom safe area.
- Active: icon + label `orange-500`, label SemiBold 11. Inactive: `gray-400`, Medium 11.
- Mirrors the web active style (`bg-orange-50 text-orange-600 border-l-4 border-orange-500`), turned horizontal.
- **Logout** moves from the sidebar bottom to the bottom of the Profile tab (red text row + confirm dialog).

### 5.3 ActionBar

- White background, no bottom shadow; `border-b border-gray-100` once content scrolls.
- Tab root screens: wordmark (Guro**Konekt**) left-aligned on Home; other roots show the screen title (SemiBold 18 `gray-900`).
- Right side on every tab root: **bell** with an `orange-500` unread-count badge → Notifications screen.
- Pushed screens: back chevron (`gray-700`) + title. iOS uses the native back; Android uses `NavigationButton`.
- Status bar: dark content on a white background (update `src/utils/status-bar.ts`). Auth screens use the gradient background with dark content.

---

## 6. Screen inventory

Web paths are relative to `apps/web/src/app/`. Every route from `shared/constants/routes.ts` is covered.

### 6.1 Auth

| Screen | Web source | Mobile layout |
|---|---|---|
| **Login** | `core/auth/pages/login-page` | `gradient-page` bg. Logo + display title "Welcome back" (solid `brand`). White card `rounded-3xl` p-6 with email + password inputs, "Forgot password?" link (right), primary **Log in**. Then an "or" divider, the Google button and the Passkey button. Footer: "Don't have an account? **Sign up**" |
| **Register: role select** | `registration-page/registration-container` | Two large selectable cards (Mentee / Mentor) with an icon, title and description. Selected: `border-orange-500 bg-orange-50`. Continue in the sticky footer |
| **Register: stepper** | same, mentee/mentor steppers | One step per screen (name → email → phone → location/timezone → password → review), with a progress bar on top. The Google-secured step uses the Google button. Review step: grouped summary card with "Edit" links |
| **Register confirmation** | `registration-confirmation-page` | Centered illustration/icon (mail, `orange-500` in an `orange-50` circle), title, body copy, and an "Open email app" primary + "Back to login" text button |
| **Forgot password** | `forget-password-page` | Email field + primary "Send reset link"; success state replaces the form |
| **Reset password** | `reset-password-page` | Opened via deep link. New + confirm password, strength hint, primary CTA |
| **Verify email** (+ success / expired / already-verified) | `verify-email-page/*` | Deep-link handler shows a spinner, then a result screen: icon (green check / yellow clock / blue info), title, copy and a CTA (Login / Resend link) |

### 6.2 Onboarding (`profile-setup`)

| Screen | Web source | Mobile layout |
|---|---|---|
| **Mentee setup** | `features/mentee/pages/mentee-post-login-page` | Stepper: avatar upload (96 avatar + camera/gallery action sheet) → interests (chips) → preferred session type (selectable cards) → done |
| **Mentor setup** | `features/mentor/pages/mentor-post-login-page` | Stepper: avatar → expertise/bio → session types → **weekly availability** (`mentor-weekly-availability`: per-day toggle + time-range rows, "Add range" text button) → done |

### 6.3 Mentee

| Screen | Web source | Mobile layout |
|---|---|---|
| **Home (Dashboard)** | `features/mentee/pages/mentee-dashboard-page` | Scroll: greeting hero card (CTA "Find a mentor") → upcoming booking widget (booking card) → "Recommended mentors" horizontal carousel of compact mentor cards + "View all" → session history (last 3 booking cards + "View all" → Bookings tab). Pull-to-refresh |
| **Find Mentors** | `features/mentee/pages/mentee-find-mentors-page` | Sticky search bar + filter button (filters open a bottom sheet: expertise, language, session type, rating; "Apply" / "Reset"). Active filters show as removable chips. A `ListView` of mentor cards with infinite scroll in place of web pagination |
| **Mentor Profile** | `features/mentee/pages/mentee-mentor-profile-page` | Header: avatar 96, name (Title), expertise, rating. Info sections as cards (about, expertise chips, languages, session types, timezone). Reviews list (star rating + text + author/date). Sticky footer: primary **Book a session** |
| **Book Session** | `features/mentee/pages/mentee-book-session-page` | Timezone mismatch banner (if any) → week picker → slot grid for the selected day → form (session type, topic/notes `TextView`). Sticky footer: summary line ("Tue, Dec 16 · 10:00 AM") + primary **Confirm booking** |
| **Bookings** | `features/mentee/pages/mentee-booking-overview-page` | Segmented control (Upcoming / Pending / Past). List of booking cards with status badges. Tap → booking details (pushed screen). Completed sessions show "Leave a review", which opens the review sheet (`mentee-review-modal`) |

### 6.4 Mentor

| Screen | Web source | Mobile layout |
|---|---|---|
| **Home (Dashboard)** | `features/mentor/pages/mentor-dashboard-page` | Greeting hero → 2×2 stat cards → "Upcoming bookings" (booking cards) → recommended cards. Pull-to-refresh |
| **Bookings** | `features/mentor/pages/mentor-booking-overview-page`, `components/mentor-bookings-table/*` | Segmented control (Pending / Upcoming / Past). Pending cards show inline **Approve** (small primary) / **Reject** (small outline red). `⋯` opens an action sheet (Update, Cancel, Details). Each action opens its own bottom sheet (approve / reject-with-reason / update / cancel-with-reason / details) |
| **Availability** | `features/mentor/pages/mentor-manage-availability-page` | Grouped by day with slot cards (time range, edit/delete). FAB or ActionBar "+" → slot sheet (`availability-slot-modal`: day, start/end native time pickers). Delete uses a confirm dialog |

### 6.5 Profile & settings (both roles)

| Screen | Web source | Mobile layout |
|---|---|---|
| **Profile (tab root)** | `core/profile/pages/profile-settings-page` → `overview` | Header card: avatar 96, name, role pill, email. Grouped list rows (iOS Settings style, `rounded-2xl` groups): Edit profile · Passkeys · Sign-in methods · Timezone · Deactivate account. Then **Log out** (`red-600`) |
| **Edit profile** | `settings/edit` | Avatar with "Change photo" (action sheet: camera / library → full-screen crop). Personal info form, then mentee/mentor extra fields. Sticky **Save** |
| **Passkeys** | `settings/passkeys` | List of passkeys (name, created date, delete) + primary "Add passkey" (native platform authenticator) |
| **Sign-in methods** | `settings/sign-in-methods` | Rows for Password / Google, each with a status (Linked / Not linked) and a Link / Unlink / Change action |
| **Deactivate account** | `core/profile/pages/account-deactivation-page/account-deactivation.page` | Warning alert, explanation, optional reason, password confirm, and a **Danger** button with a final confirm dialog |
| **Activate account** | `.../account-activation.page` | Deep-link landing page: result state + "Log in" CTA |

### 6.6 Notifications

| Screen | Web source | Mobile layout |
|---|---|---|
| **Notifications** | navbar dropdown (`layouts/components/navbar/navbar`), `navbar-notification-item`, `notification.service.ts` | Pushed from the bell. Segmented control All / Unread / Read. Rows: icon circle (`orange-50`), title SemiBold 15, body 14 `gray-600`, relative time 12 `gray-400`, unread dot `orange-500`. Tap marks it read and deep-links to the related booking. ActionBar action: "Mark all read" |

---

## 7. Platform & layout rules

- **Safe areas:** respect top/bottom insets. Sticky footers and the tab bar pad by the bottom inset. Auth gradient backgrounds bleed under the status bar (`iosOverflowSafeArea`).
- **Keyboard:** forms go in a `ScrollView`; the focused field scrolls into view. Android `windowSoftInputMode="adjustResize"`. Dismiss the keyboard on tap outside / scroll.
- **Touch targets:** at least 44×44 (iOS) / 48×48 (Android). Spacing between tappable items is at least 8.
- **Lists:** use `ListView` / `CollectionView` (virtualized) for mentors, bookings and notifications, with pull-to-refresh and infinite scroll.
- **Sticky footer CTA:** white bg, `border-t border-gray-100`, p-4 + safe area, primary button full-width.
- **Deep links:** verify-email, reset-password and activate-account web links must open the app (universal links / Android App Links) and route to the matching screen.
- **Platform differences:**
  - Back navigation: iOS edge swipe; Android hardware back.
  - Date/time: use the native pickers (`DatePicker` / `TimePicker`) on both.
  - Action sheets: `Dialogs.action` (native on both).
  - Haptics: light impact on primary success actions (booking confirmed, approve).
- **Accessibility:** support Dynamic Type / font scaling up to 1.3× without clipping. Color is never the only signal (badges always include an icon + label). Every icon button gets an `accessibilityLabel`.
- **Contrast:** white on `orange-500` is ~2.8:1, which is acceptable only for **Bold ≥16** text (button labels). For small orange text on white, use `orange-600`/`orange-700`.

---

## 8. Assets checklist

| Asset | Source | Target |
|---|---|---|
| App icon | `apps/web/src/assets/logos/logo.svg` (embeds a PNG; get the original vector/1024 PNG from design if possible) | `App_Resources/iOS/Assets.xcassets/AppIcon.appiconset/*`, `App_Resources/Android/src/main/res/mipmap-*` + adaptive `ic_launcher_foreground.xml` (bg `#FFFFFF`) |
| Splash | `logo-full.svg` | iOS `LaunchScreen.storyboard` + `LaunchScreen.Center` images; Android `drawable-*/logo.png`, `background.png` → white |
| Android theme colors | — | `App_Resources/Android/src/main/res/values/colors.xml`: `ns_primary` → `#FFFFFF`, `ns_primaryDark` → `#FFFFFF`, `ns_accent` → `#F97316` (currently `#F5F5F5` / `#757575` / `#65ADF1`) |
| Fonts | Google Fonts Inter (OFL) | `apps/mobile/src/fonts/Inter-{Regular,Medium,SemiBold,Bold}.ttf` |
| Avatar fallback | `apps/web/src/assets/img/no_profile_avatar.png` | `apps/mobile/src/assets/images/` |
| Icons | `apps/web/src/assets/icons/*.svg` + `icon.component.ts` paths | Icon font or `src/assets/icons/` |
| Remove starter | `src/assets/images/nx-nativescript.png`, `features/home`, `features/detail`, `core/services/item.service.ts` | Delete when the first real screens land |

---

## 9. Open questions & known web inconsistencies

1. **Undefined `primary-*` on web:** `lib/ui/src/lib/button/button.ts` and `lib/ui/src/lib/tailwind-components.scss` use `bg-primary-600`, which no web config defines, so callers override it with `bg-orange-500`. Mobile defines `primary` explicitly (§3). Should web add the same `@theme` tokens so both stay in sync?
2. **Logo source:** `logo.svg` wraps an embedded PNG. We need a true vector or a 1024×1024 PNG for app icons.
3. **Two blues:** the logo uses `#1800AD`, while the UI uses Tailwind `blue-900` `#1E3A8A`. This spec keeps `blue-900` for UI and the logo blue for the logo only. Confirm with design.
4. **Messaging:** there are no chat screens on web, so none are planned for mobile v1.
5. **Push notifications:** web has in-app notifications only. Mobile v1 mirrors that; FCM/APNs push needs API support and is a later phase.
6. **Dark mode:** out of scope for v1 (web has none).
7. **Shared logic:** services, NGXS stores and `API_ENDPOINTS` live inside `apps/web`. Moving them to libs is a separate architecture task; this document covers design only.
