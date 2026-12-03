# Code map (client)

The app is a PWA (React + TypeScript). The source is in `src/`. The Google Apps Script server is in `apps-script/`.

## Client: `src/`
- `main.tsx` starts the app. `app/App.tsx` is the shell: login state, routes, and wiring between features.
- `core/` holds what every feature shares, with no feature logic:
  - `api/` the one place that talks to the server (`apiCall`), plus the offline queue in `offline/`
  - `i18n/` Arabic and English texts, icons, name translations
  - `format/` dates and phone numbers
  - `ui/` small shared pieces (sheet, confirm dialog, phone field, date inputs)
  - `pwa/`, `storage/`, `assets/` install prompt, local storage, images
- `features/<feature>/` one folder per part of the product. Inside each:
  - `domain/` plain rules and types, no screens (for example how a kid is matched, how a report is built)
  - `data/` calls to the server for that feature
  - `presentation/` the screens and components people see
- Features: `auth`, `attendance`, `kids`, `families`, `followup`, `notifications`, `competitions`, `contests`, `events`, `schedule`, `files`, `staff`, `parent`, `admin`.
- `app/App.tsx` still owns the shared state and handlers. Each screen's markup lives in its feature, for example `features/attendance/presentation/AttendanceScreen.tsx`. A screen receives what it needs from the shell as typed props (`...Props`).

## Server: `apps-script/`
Google Apps Script files, with the sheet id and owner emails replaced by placeholders (`SHEET_ID_HERE`, `OWNER_EMAIL_1/2`).

## Rule of this refactor
Restructure only. The built app (texts, layout, light/dark colours, behaviour) is meant to be identical to the live version.
