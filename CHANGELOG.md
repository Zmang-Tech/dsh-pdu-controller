# Changelog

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
