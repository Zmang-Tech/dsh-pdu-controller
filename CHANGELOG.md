# Changelog

## 0.1.2

- Fixed unreadable primary buttons in the dark theme. The label now uses the theme-aware
  `--dsw-alias-label-primary-foreground` token instead of the fixed white
  `--dsw-alias-label-on-color`, so the Connect button has dark text on its light dark-theme fill
  instead of white text on white.
- Made the busy spinner inherit the button label color (neutral ink on danger buttons), so progress
  stays visible on primary, secondary and danger buttons in both themes.
- Raised danger button label contrast to WCAG AA in both themes and both default and hover states.
- Improved the outlet switch ON state: the green track is slightly deepened/lightened through
  `--dsw-alias-label-primary` and the checked knob uses `--dsw-alias-label-primary-foreground`, so
  the knob and track stay distinguishable in light and dark themes.
- Added keyboard focus rings to buttons and outlet switches, using DSH's focus-ring tokens.
- Added package checks guarding the primary button label token, spinner color, danger spinner ink
  and focus rings.

## 0.1.1

- Documented how to install the plugin in DeepSeek Harness from npm, the Add plugin dialog, a Git
  checkout, and the release ZIP, mirroring the `dsh-gitlab-flow` instructions.
- Added an upgrade note for the package rename from `dsh-pdu-power` to `dsh-pdu-controller`.

## 0.1.0

- Initial release of **dsh-pdu-controller**.
- Sidebar panel for Terpress/DPDU power distribution units: sign in with IP, user name and password.
- Live voltage, current, active power, power factor, energy, frequency, carbon emission and alarm state.
- Per-outlet on/off/restart with read-back verification, locked-outlet protection, and all-on/all-off.
- Agent tool `pdu_power` with status, refresh, device info, outlet actions, rename and lock/unlock.
- Credentials stored in the DSH profile credential store; no password in state files or tool output.
- CI on `main` and `dev`; release workflow builds `dsh-pdu-controller-v<version>.zip`.
