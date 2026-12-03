# Code map (client)

The app is a PWA (React + TypeScript). The source is in `src/`. The Google Apps Script server is in `apps-script/`.

## Client: `src/`
- `main.tsx` starts the app. `app/App.tsx` is the shell: it declares the shared state, wires it to the feature handlers, and hands everything to the screens. No page markup and no action logic lives there.
- `app/AppView.tsx` the shell's own markup: routes, overlays, dialogs and banners. Each screen's markup lives in its feature, for example `features/attendance/presentation/AttendanceScreen.tsx`. A screen receives what it needs from the shell as typed props (`...Props`).
- `app/actions/` actions that span more than one feature (bootstrap, refresh, the shared delete confirm).
- `core/` holds what every feature shares, with no feature logic:
  - `api/` the one place that talks to the server (`apiCall`), plus the offline queue in `offline/`; `api/actions/` the mutation runner and server-error mapping
  - `i18n/` Arabic and English texts, icons, name translations
  - `format/` dates and phone numbers
  - `ui/` small shared pieces (sheet, confirm dialog, phone field, date inputs, error boundary); `ui/actions/` shared UI actions (flash messages, bulk-selection bar)
  - `pwa/`, `storage/`, `assets/` install prompt, local storage, images
- `features/<feature>/` one folder per part of the product. Inside each:
  - `domain/` plain rules and types, no screens (for example how a kid is matched, how a report is built)
  - `domain/actions/` the feature's handlers (add a kid, record attendance, save permissions). Each is a factory `makeX(deps)`; the shell passes everything the handler needs.
  - `data/` calls to the server for that feature
  - `presentation/` the screens and components people see
- Features: `auth`, `attendance`, `kids`, `families`, `followup`, `notifications`, `competitions`, `contests`, `events`, `schedule`, `files`, `staff`, `parent`, `admin`.

## Server: `apps-script/`
Google Apps Script files, with the sheet id and owner emails replaced by placeholders (`SHEET_ID_HERE`, `OWNER_EMAIL_1/2`).

## Rule of this refactor
Restructure only. The built app (texts, layout, light/dark colours, behaviour) is meant to be identical to the live version.
