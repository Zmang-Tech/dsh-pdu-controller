# PDU Smart Power (dsh-pdu-controller)

**English** | [简体中文](README.zh-CN.md)

A DeepSeek Harness (DSH) bundle that puts a PDU power panel in the left sidebar. Sign in to a
Terpress/DPDU power distribution unit with its IP address, user name and password, read live
electrical data, and switch every outlet on, off or restart. The same connection is exposed to the
agent as the `pdu_power` tool.

## Screenshot

![PDU smart power page in the DSH sidebar](https://raw.githubusercontent.com/Zmang-Tech/dsh-pdu-controller/dev/images/overview.png)

The connected page: device identity, live voltage/current/power readings, and one switch per outlet
with an inline restart action. The address and account in the screenshot are a lab example.

## What you get

- **Sidebar entry** named **PDU Smart Power**, with a full panel in the main column.
- **Sign in with IP + user name + password**; `http://` may be omitted. The plugin performs the
  device web UI's HMAC-SHA1 challenge login and re-authenticates automatically when the device drops
  the session.
- **Live readings**: voltage, current, active power, power factor, active energy, frequency, carbon
  emission and the device alarm summary.
- **Outlet control**: one switch per outlet, restart, all on and all off. Destructive actions ask for
  confirmation; locked outlets are disabled with a hint; every write is read back to confirm the new
  relay state.
- **Device identity**: model, firmware, hardware version, outlet count, uptime and device time.
- **Agent tool** `pdu_power` with `status`, `refresh`, `device_info`, `on`, `off`, `reboot`, `rename`,
  `lock`, `unlock`, `all_on`, `all_off` and `all_reboot`.
- **Shared connection**: the page and the agent use the same saved login, so the agent can act
  immediately after the user signs in once.
- **No plaintext password in state**: the password is stored in the DSH profile credential store;
  snapshots, tool arguments and tool results never contain it.

## Compatibility

Tested against a **DPDUV3L** (4 outlets, firmware **1.0.77**, hardware 1.3-1.3) at
`http://10.203.247.75/`. Other Terpress/DPDU models should work when their web UI exposes the same
`/switch_*` and `/home_Upload.cgi` endpoints; the host (master) page is supported, not cascaded slave
pages.

## Install into DSH

The npm package and bundle row are named **`dsh-pdu-controller`**; the sidebar entry is
**PDU Smart Power**. The earlier development name `dsh-pdu-power` is retired — remove that bundle
before installing this one, as described in *Upgrading from dsh-pdu-power* below.

The package is a DSH bundle: `cordis.patch.yml` inserts the `pdu-controller` Host row and the
`dsh.client` declaration loads `client.js` into the Web GUI.

### From npm (recommended)

The package is published as **`dsh-pdu-controller`** on npm:
<https://www.npmjs.com/package/dsh-pdu-controller>.

1. Open **Plugins → Add plugin**.
2. Enter the bare package name:

   ```text
   dsh-pdu-controller
   ```

3. Choose the npm registry in **安装源 / Install source**: the default npm registry or the mainland
   China mirror (`npmmirror`). The package is synced to `registry.npmmirror.com`; if the mirror
   has not caught up yet, install from the default source first or retry shortly.
4. Click **安装 / Install** and wait for activation.
5. The `pdu-controller` row becomes active. Refresh the page once if **PDU Smart Power** is not in
   the sidebar yet.

From an agent session the same install is:

```text
plugin_manager install_bundle target = "dsh-pdu-controller"
```

### From the Add plugin dialog (Git repository)

DSH's **Plugins → Add plugin** dialog also accepts a Git repository address, which is useful when
you want the latest source instead of the npm release:

1. Open **Plugins → Add plugin**.
2. Paste the repository address into **包名或地址 / Package or address**:

   ```text
   https://github.com/Zmang-Tech/dsh-pdu-controller
   ```

3. Leave **安装源 / Install source** at the default (or choose the mainland-China mirror). The
   source only selects the npm registry used for package dependencies; this plugin has no npm
   dependencies, and a registry mirror does **not** replace GitHub access for the repository itself.
4. Click **安装 / Install** and wait for the plugin to be downloaded, selected and activated. If DSH
   asks whether to enable it, confirm; the `pdu-controller` row should be active and the **PDU Smart
   Power** entry appears in the sidebar after a page refresh.

The same GitHub address works with the agent tool:

```text
plugin_manager install_bundle target = "https://github.com/Zmang-Tech/dsh-pdu-controller"
```

If GitHub is unreachable from your network, use npm above, the release ZIP, or a locally cloned
directory below.

### From a git checkout (recommended for development)

```bash
git clone https://github.com/Zmang-Tech/dsh-pdu-controller.git
cd dsh-pdu-controller
```

Then in DSH open **Plugins → Add plugin** and select the cloned directory, or from an agent session:

```text
plugin_manager install_bundle target = "<absolute path to the cloned directory>"
```

The checkout itself is the bundle root (`package.json`, `index.js`, `client.js`). Reload the Web GUI
after installation.

### From the release zip

Download `dsh-pdu-controller-v<version>.zip` from
[GitHub Releases](https://github.com/Zmang-Tech/dsh-pdu-controller/releases), unpack it, and add the
extracted `dsh-pdu-controller-<version>/` folder in **Plugins → Add plugin**. The zip contains the
runtime files listed in `package.json` and needs no build step.

### Upgrading from `dsh-pdu-power`

The package was renamed from `dsh-pdu-power` to `dsh-pdu-controller`; the old bundle row and the new
one must not be enabled together.

1. Open **Plugins**, disable or remove the old **`dsh-pdu-power`** bundle.
2. Install **`dsh-pdu-controller`** using one of the methods above.
3. Sign in once on the **PDU Smart Power** page. The saved login belongs to the old package name and
   is not reused, so the address, user name and password must be entered again.
4. The sidebar label stays **PDU Smart Power**; only the package and bundle row names changed.

### After installation

The plugin row **`pdu-controller`** must be active. Open **PDU Smart Power** in the sidebar, enter
the device address, user name and password, and click **Connect**. The agent tool `pdu_power` becomes
available at the same time and shares that connection.

## Use

1. Open **PDU Smart Power** in the left sidebar.
2. Enter the device address (for example `http://10.203.247.75`), user name and password, then click
   **Connect**. The address and user name are prefilled on the next visit.
3. Read the live data and switch an outlet with its toggle, or click **Restart** for a power cycle.
   The page refreshes every 5 seconds and reports a stale banner if a refresh fails.
4. Ask the agent, for example: “Read the PDU status”, “Restart outlet 3”, “Turn off every outlet”.
   The agent calls `pdu_power`; `status` lists outlet numbers and names before it acts.

## Agent tool

| Action | Purpose |
| --- | --- |
| `status` | Connection, device, live metrics and every outlet |
| `refresh` | Force a fresh read |
| `device_info` | Device identity and metrics only |
| `on` / `off` / `reboot` | Switch one outlet, with the `outlet` number |
| `rename` | Rename an outlet (`outlet`, `name`, max 20 characters) |
| `lock` / `unlock` | Lock or unlock an outlet |
| `all_on` / `all_off` / `all_reboot` | Apply the action to every outlet, sequentially |

Powering off or restarting cuts real equipment. The tool description asks the agent to verify the
outlet number and name from `status` before acting, and a locked outlet is skipped and reported.

## Device API

The device web UI has no published API. These endpoints were confirmed from its page scripts and
against the live device:

| Purpose | Request |
| --- | --- |
| Login | `POST /EN/login.cgi` with `ip`, `port`, `radom`; `port = HMAC-SHA1(key=SHA1(password), msg=radom)` |
| Outlet page + CSRF token | `GET /switch_data_Onceload.cgi?` |
| Live outlet states | `GET /switch_control_Upload.cgi` |
| Live electrical data | `GET /home_Upload.cgi` |
| Device identity | `GET /about_Onceload.cgi` |
| Control | `POST /switch_control_post.cgi` with `switch_info_csrftoken1`, `No`, `Switch_Name`, `switchONOFF` (0 open, 1 closed, 2 restart), `Lock` |

The device keeps its session per client IP and sets no cookie; a repeated login answers “already
logged in”, and the plugin reuses that session.

## Data and security

- Address and user name: `%DSH_HOME%/pdu-controller/state.json`
- Password: DSH profile credential store, record `dsh-pdu-controller/device`
- Turning the plugin off removes the sidebar entry, the `pdu_power` tool and the device connection.

## Limitations

- Only the host page is controlled; cascaded slave pages are not switched.
- Power and energy are whole-device values; the device does not meter individual outlets.
- The device has no atomic batch endpoint, so “all on/off” is sent outlet by outlet; locked outlets
  are skipped.
- One web session exists per client IP. A browser login and the plugin share it, and 20 seconds
  without requests can expire it; the plugin logs in again on the next request.
- A restart puts the device offline briefly, so the result is reported as “command sent” and its new
  state cannot be read back immediately.

## Development

```text
dsh-pdu-controller/
  index.js            Host entry: routes + pdu_power tool
  lib/pdu-client.js   Device protocol client (login, parsing, control)
  lib/service.js      Connection state, credentials, serialized writes
  lib/routes.js       /api/pdu/state and /api/pdu/action
  lib/tool.js         Agent tool definition
  lib/state-store.js  Non-secret connection persistence
  client.js           Sidebar entry and React page
  scripts/validate.mjs  Package and bundle validation used by CI
```

```bash
npm run check
node --check index.js
node --check client.js
```

## License

[Apache-2.0](LICENSE)
