# PDU 智能电源（dsh-pdu-controller）

[English](README.md) | **简体中文**

一款 DeepSeek Harness（DSH）插件：在左侧边栏提供 PDU 电源控制面板。通过 IP 地址、用户名和密码登录
特普雷斯（Terpress）/DPDU 电源分配单元，查看实时电气数据，并按路开启、关闭或重启插座。同一连接以
`pdu_power` 工具开放给智能体使用。

## 界面截图

![DSH 侧边栏中的 PDU 智能电源页面](https://raw.githubusercontent.com/Zmang-Tech/dsh-pdu-controller/dev/images/overview.png)

连接后的页面：设备信息、实时电压/电流/功率，以及每路插座的开关和独立的重启按钮。截图中的地址与账号
为实验环境示例。

## 功能

- **侧边栏入口**「PDU 智能电源」，主区域提供完整控制面板。
- **IP + 用户名 + 密码登录**，可省略 `http://`；自动完成设备网页端的 HMAC-SHA1 挑战登录，会话失效时
  自动重新登录。
- **实时数据**：电压、电流、有功功率、功率因数、有功电能、频率、碳排放量和设备告警。
- **插座控制**：每路独立开关、重启、全部开启与全部关闭；危险操作二次确认；已锁定插座禁用并提示；
  每次写入后回读继电器状态确认。
- **设备信息**：型号、固件版本、硬件版本、插座数量、运行时长和设备时间。
- **智能体工具** `pdu_power`：`status`、`refresh`、`device_info`、`on`、`off`、`reboot`、`rename`、
  `lock`、`unlock`、`all_on`、`all_off`、`all_reboot`。
- **页面与 AI 共用连接**：用户登录一次后，智能体可直接读取和控制。
- **密码不落明文状态文件**：保存在 DSH profile 的凭据存储中，快照、工具参数和工具返回值都不包含密码。

## 兼容性

已在 **DPDUV3L**（4 路，固件 **1.0.77**，硬件 1.3-1.3，地址 `http://10.203.247.75/`）上验证。
其他特普雷斯/DPDU 型号只要网页端提供相同的 `/switch_*` 与 `/home_Upload.cgi` 接口即可使用；当前
只控制主机页，不切换级联从机页。

## 安装到 DSH

npm 包名和 bundle 行名都是 **`dsh-pdu-controller`**，侧边栏入口显示为 **PDU 智能电源**。早期的开发
名称 `dsh-pdu-power` 已废弃，安装前请先移除旧 bundle，见下方「从 dsh-pdu-power 升级」。

本包是一个 DSH bundle：`cordis.patch.yml` 插入 `pdu-controller` Host 行，`dsh.client` 声明把
`client.js` 加载进 Web GUI。

### 从 npm 安装（推荐）

npm 包地址：<https://www.npmjs.com/package/dsh-pdu-controller>

1. 打开 **插件 → 添加插件**。
2. 在包名处填写：

   ```text
   dsh-pdu-controller
   ```

3. 在 **安装源 / Install source** 中选择 npm 源：默认 npm 官方源，或国内镜像（`npmmirror`）。
   包会同步到 `registry.npmmirror.com`；若镜像尚未同步，请先用默认源安装或稍后重试。
4. 点击 **安装 / Install**，等待激活完成。
5. `pdu-controller` 行变为已启用。若左侧边栏暂时没有 **PDU 智能电源**，刷新一次页面。

在智能体会话中也可以直接安装：

```text
plugin_manager install_bundle target = "dsh-pdu-controller"
```

### 从「添加插件」对话框安装（Git 仓库）

**插件 → 添加插件** 的输入框也接受 Git 仓库地址，适合想直接用最新源码而不是 npm 版本的情况：

1. 打开 **插件 → 添加插件**。
2. 在 **包名或地址 / Package or address** 中填入：

   ```text
   https://github.com/Zmang-Tech/dsh-pdu-controller
   ```

3. **安装源 / Install source** 保持默认（或选择国内镜像）。安装源只决定依赖使用哪个 npm 源；
   本插件没有 npm 依赖，镜像**不会**替代访问 GitHub 仓库本身。
4. 点击 **安装 / Install**，等待下载、选中并激活。若 DSH 询问是否启用，请确认；`pdu-controller`
   行应处于启用状态，刷新页面后侧边栏出现 **PDU 智能电源**。

同样的 GitHub 地址也可以交给智能体安装：

```text
plugin_manager install_bundle target = "https://github.com/Zmang-Tech/dsh-pdu-controller"
```

如果当前网络无法访问 GitHub，请使用上面的 npm、Release ZIP，或下面本地克隆目录的方式。

### 从 git 检出安装（开发推荐）

```bash
git clone https://github.com/Zmang-Tech/dsh-pdu-controller.git
cd dsh-pdu-controller
```

然后在 DSH 的 **插件 → 添加插件** 中选择该目录，或在智能体会话中执行：

```text
plugin_manager install_bundle target = "<克隆目录的绝对路径>"
```

克隆目录本身就是 bundle 根目录（含 `package.json`、`index.js`、`client.js`）。安装后刷新一次 Web GUI。

### 从 Release ZIP 安装

从 [GitHub Releases](https://github.com/Zmang-Tech/dsh-pdu-controller/releases) 下载
`dsh-pdu-controller-v<版本>.zip`，解压后在 **插件 → 添加插件** 中选择解压出的
`dsh-pdu-controller-<版本>/` 目录。ZIP 已包含 `package.json` 列出的运行文件，无需构建。

### 从 dsh-pdu-power 升级

插件已从 `dsh-pdu-power` 更名为 `dsh-pdu-controller`，新旧 bundle 不要同时启用。

1. 打开 **插件**，停用或移除旧的 **`dsh-pdu-power`** bundle。
2. 用上面的任一方式安装 **`dsh-pdu-controller`**。
3. 在 **PDU 智能电源** 页面重新登录一次。旧包里保存的登录信息属于旧包名，不会自动复用，需要重新
   填写地址、用户名和密码。
4. 侧边栏显示名仍是 **PDU 智能电源**，只有包名和 bundle 行名变了。

### 安装完成后

插件行 **`pdu-controller`** 应处于启用状态。打开左侧边栏的 **PDU 智能电源**，填写设备地址、用户名
和密码，点击 **连接**。此时智能体工具 `pdu_power` 也已可用，并与页面共用同一连接。

## 使用

1. 打开左侧边栏的 **PDU 智能电源**。
2. 填写设备地址（例如 `http://10.203.247.75`）、用户名和密码，点击 **连接**。下次进入会预填地址和
   用户名。
3. 查看实时数据，用开关控制某一路，或点击 **重启** 执行断电重启。页面每 5 秒自动刷新，刷新失败会
   显示过期提示。
4. 对智能体说：“读取 PDU 状态”“重启 3 号插座”“关闭全部插座”。智能体会调用 `pdu_power`；执行前
   可用 `status` 核对插座编号和名称。

## 智能体工具

| 操作 | 用途 |
| --- | --- |
| `status` | 连接、设备、实时数据和全部插座状态 |
| `refresh` | 强制重新读取 |
| `device_info` | 仅设备信息和实时数据 |
| `on` / `off` / `reboot` | 按 `outlet` 编号控制单路插座 |
| `rename` | 重命名插座（`outlet`、`name`，最多 20 字符） |
| `lock` / `unlock` | 锁定或解锁插座 |
| `all_on` / `all_off` / `all_reboot` | 逐路执行全部插座操作 |

断电和重启会切断真实设备电源。工具描述会要求智能体先用 `status` 核对插座编号与名称；已锁定插座会被
跳过并在结果中报告。

## 设备接口

设备网页端没有公开 API，以下接口由页面脚本与真机实测确认：

| 用途 | 请求 |
| --- | --- |
| 登录 | `POST /EN/login.cgi`，参数 `ip`、`port`、`radom`；`port = HMAC-SHA1(key=SHA1(密码), msg=radom)` |
| 插座页 + CSRF 令牌 | `GET /switch_data_Onceload.cgi?` |
| 插座实时状态 | `GET /switch_control_Upload.cgi` |
| 实时电气数据 | `GET /home_Upload.cgi` |
| 设备信息 | `GET /about_Onceload.cgi` |
| 控制 | `POST /switch_control_post.cgi`，参数 `switch_info_csrftoken1`、`No`、`Switch_Name`、`switchONOFF`（0 断开、1 闭合、2 重启）、`Lock` |

设备按客户端 IP 维持会话、不设 Cookie；重复登录会返回“已登录”，插件会复用现有会话。

## 数据与安全

- 地址与用户名：`%DSH_HOME%/pdu-controller/state.json`
- 密码：DSH profile 凭据存储，记录名 `dsh-pdu-controller/device`
- 关闭插件后，侧边栏入口、`pdu_power` 工具和设备连接都不再生效。

## 限制

- 只控制主机页，不切换级联从机页。
- 功率和电能是整机数据，设备不提供单路计量。
- 设备没有原子批量接口，“全部开启/关闭”是逐路下发；已锁定插座会跳过。
- 同一客户端 IP 只有一个网页会话，浏览器登录与插件共享；20 秒无请求可能失效，插件会在下一次请求时
  自动重新登录。
- 重启会让设备短暂离线，因此只报告“指令已发送”，无法立即回读新状态。

## 开发

```text
dsh-pdu-controller/
  index.js            Host 入口：路由与 pdu_power 工具
  lib/pdu-client.js   设备协议客户端（登录、解析、控制）
  lib/service.js      连接状态、凭据、写入串行化
  lib/routes.js       /api/pdu/state 与 /api/pdu/action
  lib/tool.js         智能体工具定义
  lib/state-store.js  非敏感连接信息持久化
  client.js           侧边栏入口与 React 页面
  scripts/validate.mjs  CI 使用的包与 bundle 校验
```

```bash
npm run check
node --check index.js
node --check client.js
```

## 许可证

[Apache-2.0](LICENSE)
