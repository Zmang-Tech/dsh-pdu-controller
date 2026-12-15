window.__ModuleLoader__.load({
  id: 'dsh-pdu-controller',
  factory(require) {
    'use strict'
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useCallback, useRef } = React

    const NS = 'pduPower'
    const PANEL_ID = 'pdu-controller'
    const API = '/api/pdu'
    const POLL_MS = 5000
    const TOAST_MS = 4000

    const ZH = {
      'sidebar.label': 'PDU 智能电源',
      'app.title': 'PDU 智能电源',
      'app.subtitle': '通过 IP、用户名和密码连接电源分配单元',
      'app.errorTitle': '无法读取设备状态',
      'app.stale': '刷新失败，当前显示的是上一次的数据',
      'login.title': '连接 PDU',
      'login.hint': '填写设备地址和登录信息，连接后可查看实时数据并控制各路插座。',
      'login.address': '设备地址',
      'login.addressHint': '例如 http://10.203.247.75，可省略 http://',
      'login.username': '用户名',
      'login.password': '密码',
      'login.connect': '连接',
      'login.connecting': '正在连接…',
      'login.required': '请填写设备地址、用户名和密码',
      'header.connected': '已连接',
      'header.refresh': '刷新',
      'header.logout': '断开连接',
      'header.refreshing': '刷新中…',
      'device.title': '设备信息',
      'device.model': '产品型号',
      'device.version': '固件版本',
      'device.hardware': '硬件版本',
      'device.outlets': '插座数量',
      'device.uptime': '运行时长',
      'device.time': '设备时间',
      'device.address': '设备地址',
      'metrics.title': '实时数据',
      'metrics.voltage': '电压',
      'metrics.current': '电流',
      'metrics.power': '有功功率',
      'metrics.powerFactor': '功率因数',
      'metrics.energy': '有功电能',
      'metrics.frequency': '频率',
      'metrics.carbon': '碳排放量',
      'metrics.alarm': '告警状态',
      'metrics.normal': '无告警',
      'outlets.title': '插座控制',
      'outlets.count': '共 {count} 路',
      'outlets.on': '已开启',
      'outlets.off': '已关闭',
      'outlets.locked': '已锁定',
      'outlets.ungrouped': '未分组',
      'outlets.group': '分组 {group}',
      'outlets.lockHint': '该路已锁定，请先在设备网页端解除锁定',
      'outlets.turnOn': '开启',
      'outlets.turnOff': '关闭',
      'outlets.reboot': '重启',
      'outlets.allOn': '全部开启',
      'outlets.allOff': '全部关闭',
      'outlets.empty': '设备没有返回任何插座',
      'confirm.offTitle': '关闭电源？',
      'confirm.offBody': '将切断「{name}」的供电，连接的设备会立即断电。',
      'confirm.rebootTitle': '重启电源？',
      'confirm.rebootBody': '将先断开再恢复「{name}」的供电，连接的设备会重启。',
      'confirm.allOffTitle': '关闭全部插座？',
      'confirm.allOffBody': '将切断全部 {count} 路插座的供电。',
      'confirm.confirm': '确认执行',
      'confirm.cancel': '取消',
      'confirm.processing': '执行中…',
      'toast.on': '已开启「{name}」',
      'toast.off': '已关闭「{name}」',
      'toast.reboot': '已重启「{name}」',
      'toast.allOn': '已开启全部插座',
      'toast.allOff': '已关闭全部插座',
      'toast.disconnected': '已断开设备连接',
      'common.unknown': '未知',
      'common.none': '—',
      'common.processing': '执行中…',
      'error.auth': '用户名或密码错误',
      'error.unreachable': '无法连接设备，请检查地址和网络',
      'error.http': '设备返回了错误响应',
      'error.notConfigured': '还没有连接设备',
      'error.generic': '操作失败，请稍后重试',
      'toast.connected': '已连接 {model}',
      'toast.unverified': '指令已发送，但未确认「{name}」的新状态',
      'toast.partial': '部分插座未执行，请查看列表状态',
      'unavailable.title': '无法读取设备状态',
      'unavailable.hint': '设备地址和登录信息已保存，但当前无法读取。请检查设备电源和网络后重试。',
      'unavailable.retry': '重试',
      'unavailable.disconnect': '断开连接',
      'app.autoRefresh': '状态每 5 秒自动刷新',
      'app.lastUpdated': '最后更新 {time}',
      'login.persistenceWarning': '登录成功，但凭据未能写入 profile，重启后需要重新登录',
    }

    const EN = {
      'sidebar.label': 'PDU power',
      'app.title': 'PDU power control',
      'app.subtitle': 'Connect to a power distribution unit with its IP address, user name and password',
      'app.errorTitle': 'Cannot read device state',
      'app.stale': 'Refresh failed; showing the last successful reading',
      'login.title': 'Connect to a PDU',
      'login.hint': 'Enter the device address and credentials to read live data and switch outlets.',
      'login.address': 'Device address',
      'login.addressHint': 'For example http://10.203.247.75; http:// may be omitted',
      'login.username': 'User name',
      'login.password': 'Password',
      'login.connect': 'Connect',
      'login.connecting': 'Connecting…',
      'login.required': 'Device address, user name and password are required',
      'header.connected': 'Connected',
      'header.refresh': 'Refresh',
      'header.logout': 'Disconnect',
      'header.refreshing': 'Refreshing…',
      'device.title': 'Device',
      'device.model': 'Model',
      'device.version': 'Firmware',
      'device.hardware': 'Hardware',
      'device.outlets': 'Outlets',
      'device.uptime': 'Uptime',
      'device.time': 'Device time',
      'device.address': 'Address',
      'metrics.title': 'Live readings',
      'metrics.voltage': 'Voltage',
      'metrics.current': 'Current',
      'metrics.power': 'Active power',
      'metrics.powerFactor': 'Power factor',
      'metrics.energy': 'Active energy',
      'metrics.frequency': 'Frequency',
      'metrics.carbon': 'Carbon',
      'metrics.alarm': 'Alarm',
      'metrics.normal': 'No alarm',
      'outlets.title': 'Outlet control',
      'outlets.count': '{count} outlets',
      'outlets.on': 'On',
      'outlets.off': 'Off',
      'outlets.locked': 'Locked',
      'outlets.ungrouped': 'Ungrouped',
      'outlets.group': 'Group {group}',
      'outlets.lockHint': 'This outlet is locked; unlock it in the device web page first',
      'outlets.turnOn': 'Turn on',
      'outlets.turnOff': 'Turn off',
      'outlets.reboot': 'Restart',
      'outlets.allOn': 'All on',
      'outlets.allOff': 'All off',
      'outlets.empty': 'The device returned no outlets',
      'confirm.offTitle': 'Cut power?',
      'confirm.offBody': 'This removes power from {name}; connected equipment loses power immediately.',
      'confirm.rebootTitle': 'Restart power?',
      'confirm.rebootBody': 'This cuts and restores power to {name}; connected equipment restarts.',
      'confirm.allOffTitle': 'Turn off every outlet?',
      'confirm.allOffBody': 'This removes power from all {count} outlets.',
      'confirm.confirm': 'Confirm',
      'confirm.cancel': 'Cancel',
      'confirm.processing': 'Working…',
      'toast.on': 'Turned on {name}',
      'toast.off': 'Turned off {name}',
      'toast.reboot': 'Restarted {name}',
      'toast.allOn': 'All outlets turned on',
      'toast.allOff': 'All outlets turned off',
      'toast.disconnected': 'Device disconnected',
      'common.unknown': 'Unknown',
      'common.none': '—',
      'common.processing': 'Working…',
      'error.auth': 'Wrong user name or password',
      'error.unreachable': 'Cannot reach the device; check the address and network',
      'error.http': 'The device returned an error response',
      'error.notConfigured': 'No device is connected',
      'error.generic': 'The operation failed; try again',
      'toast.connected': 'Connected to {model}',
      'toast.unverified': 'Command sent, but the new state of {name} was not confirmed',
      'toast.partial': 'Some outlets were not switched; check the list',
      'unavailable.title': 'Cannot read device state',
      'unavailable.hint': 'The address and login are saved, but the device cannot be read. Check its power and network, then retry.',
      'unavailable.retry': 'Retry',
      'unavailable.disconnect': 'Disconnect',
      'app.autoRefresh': 'State refreshes every 5 seconds',
      'app.lastUpdated': 'Last updated {time}',
      'login.persistenceWarning': 'Connected, but the credential could not be saved to the profile; you will need to sign in again after a restart',
    }

    const CSS = `
.pdu-page { min-height: 100%; padding: var(--dsh-frame-top-clearance, 48px) 32px 48px; box-sizing: border-box; color: var(--dsw-alias-label-primary); }
.pdu-inner { max-width: 1080px; margin: 0 auto; display: flex; flex-direction: column; gap: 18px; container-type: inline-size; }
.pdu-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.pdu-titlebar { display: flex; align-items: center; gap: 12px; min-width: 0; }
.pdu-logo { width: 38px; height: 38px; flex: none; border-radius: 10px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l2); display: flex; align-items: center; justify-content: center; color: var(--dsw-alias-brand-primary); }
.pdu-title { margin: 0; font-size: 19px; line-height: 26px; font-weight: 600; }
.pdu-subtitle { margin: 2px 0 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); }
.pdu-header-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.pdu-card { background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 12px; overflow: visible; }
.pdu-card-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 18px; border-bottom: 1px solid var(--dsw-alias-border-l1); flex-wrap: wrap; }
.pdu-card-title { margin: 0; font-size: 14px; font-weight: 600; }
.pdu-card-sub { margin: 2px 0 0; font-size: 12px; color: var(--dsw-alias-label-tertiary); }
.pdu-card-actions { display: flex; gap: 8px; align-items: center; }
.pdu-card-body { padding: 16px 18px; }
.pdu-btn { appearance: none; border: 0.5px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); border-radius: 8px; padding: 7px 13px; font-size: 13px; line-height: 18px; cursor: pointer; font-family: inherit; display: inline-flex; align-items: center; gap: 6px; }
.pdu-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.pdu-btn:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.pdu-btn:disabled { opacity: .55; cursor: not-allowed; }
.pdu-btn-primary { background: var(--dsw-alias-button-primary-fill); border-color: transparent; color: var(--dsw-alias-label-primary-foreground, var(--dsw-alias-label-on-color, #fff)); font-weight: 500; }
.pdu-btn-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); }
.pdu-btn-danger { color: var(--dsw-alias-state-error-primary); color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 80%, var(--dsw-alias-label-primary)); border-color: var(--dsw-alias-border-l2); }
.pdu-btn-danger:hover:not(:disabled) { border-color: var(--dsw-alias-state-error-primary); }
.pdu-btn-danger .pdu-spin { color: var(--dsw-alias-label-primary); }
.pdu-btn-sm { padding: 4px 9px; font-size: 12px; border-radius: 7px; }
.pdu-btn-ghost { background: transparent; border-color: transparent; color: var(--dsw-alias-label-secondary); }
.pdu-btn-ghost:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.pdu-chip { display: inline-flex; align-items: center; gap: 6px; border-radius: 999px; padding: 3px 9px; font-size: 12px; line-height: 16px; border: 0.5px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); white-space: nowrap; }
.pdu-chip-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-idle-primary); flex: none; }
.pdu-chip[data-tone="success"] { color: var(--dsw-alias-state-success-primary); border-color: var(--dsw-alias-state-success-primary); }
.pdu-chip[data-tone="success"] .pdu-chip-dot { background: var(--dsw-alias-state-success-primary); }
.pdu-chip[data-tone="error"] { color: var(--dsw-alias-state-error-primary); border-color: var(--dsw-alias-state-error-primary); }
.pdu-chip[data-tone="error"] .pdu-chip-dot { background: var(--dsw-alias-state-error-primary); }
.pdu-chip[data-tone="warn"] { color: var(--dsw-alias-state-warn-primary); border-color: var(--dsw-alias-state-warn-primary); }
.pdu-chip[data-tone="warn"] .pdu-chip-dot { background: var(--dsw-alias-state-warn-primary); }
.pdu-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(148px, 1fr)); gap: 10px; }
.pdu-metric { border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 10px; padding: 11px 13px; background: var(--dsw-alias-bg-layer-2); min-width: 0; }
.pdu-metric-label { font-size: 12px; line-height: 16px; color: var(--dsw-alias-label-tertiary); }
.pdu-metric-value { margin-top: 4px; font-size: 18px; line-height: 24px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
.pdu-metric-value[data-tone="error"] { color: var(--dsw-alias-state-error-primary); }
.pdu-metric-unit { font-size: 12px; font-weight: 400; color: var(--dsw-alias-label-tertiary); margin-left: 3px; }
.pdu-kv { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px 20px; }
.pdu-kv-item { min-width: 0; }
.pdu-kv-label { font-size: 12px; line-height: 16px; color: var(--dsw-alias-label-tertiary); }
.pdu-kv-value { margin-top: 3px; font-size: 13px; line-height: 20px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pdu-outlets { display: flex; flex-direction: column; }
.pdu-outlet { display: grid; grid-template-columns: 40px minmax(96px, 1fr) 86px 92px 132px; align-items: center; gap: 10px; padding: 12px 18px; border-top: 0.5px solid var(--dsw-alias-border-l1); }
.pdu-outlet:first-child { border-top: 0; }
.pdu-outlet-no { width: 30px; height: 30px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 600; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-secondary); }
.pdu-outlet-name { font-size: 13px; line-height: 18px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pdu-outlet-meta { font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-tertiary); margin-top: 2px; }
.pdu-outlet-actions { display: flex; gap: 6px; justify-content: flex-end; }
.pdu-switch { position: relative; width: 46px; height: 26px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l3); background: var(--dsw-alias-bg-layer-2); cursor: pointer; padding: 0; flex: none; transition: background .15s ease, border-color .15s ease; }
.pdu-switch[aria-checked="true"] { background: var(--dsw-alias-state-success-primary); border-color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 70%, var(--dsw-alias-label-primary)); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 70%, var(--dsw-alias-label-primary)); }
.pdu-switch:disabled { opacity: .5; cursor: not-allowed; }
.pdu-switch:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.pdu-switch-knob { position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%; background: var(--dsw-alias-switch-thumb); box-shadow: 0 1px 2px rgba(0,0,0,.35); transition: transform .15s ease; }
.pdu-switch[aria-checked="true"] .pdu-switch-knob { background: var(--dsw-alias-label-primary-foreground); transform: translateX(20px); }
.pdu-hint { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); }
.pdu-error { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-state-error-primary); }
.pdu-banner { border: 1px solid var(--dsw-alias-state-warn-primary); color: var(--dsw-alias-state-warn-primary); background: var(--dsw-alias-bg-layer-2); border-radius: 9px; padding: 8px 12px; font-size: 12px; line-height: 18px; }
.pdu-login-wrap { display: flex; justify-content: center; padding: 18px 0 30px; }
.pdu-login { width: 100%; max-width: 430px; background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 14px; padding: 22px; box-sizing: border-box; }
.pdu-login-title { margin: 0 0 4px; font-size: 16px; font-weight: 600; }
.pdu-field { display: flex; flex-direction: column; gap: 5px; margin-top: 14px; }
.pdu-label { font-size: 12px; line-height: 16px; color: var(--dsw-alias-label-secondary); }
.pdu-input { width: 100%; box-sizing: border-box; height: 34px; padding: 0 10px; border-radius: 8px; border: 0.5px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-size: 13px; font-family: inherit; outline: none; }
.pdu-input:focus { border-color: var(--dsw-alias-brand-primary); box-shadow: 0 0 0 2px var(--dsw-alias-brand-primary); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-brand-primary) 25%, transparent); }
.pdu-input::placeholder { color: var(--dsw-alias-label-caption); }
.pdu-input-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.pdu-secret-row { display: flex; gap: 8px; align-items: center; }
.pdu-checkline { display: flex; align-items: center; gap: 8px; margin-top: 16px; font-size: 12px; color: var(--dsw-alias-label-tertiary); }
.pdu-login-actions { display: flex; justify-content: flex-end; margin-top: 20px; }
.pdu-empty { padding: 22px; text-align: center; color: var(--dsw-alias-label-tertiary); font-size: 13px; }
.pdu-overlay { position: fixed; inset: 0; background: var(--dsw-alias-bg-mask-1, rgba(0, 0, 0, .45)); backdrop-filter: var(--dsw-mask-blur, blur(2px)); display: flex; align-items: center; justify-content: center; padding: 20px; z-index: 70; }
.pdu-dialog { width: 100%; max-width: 400px; background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 13px; padding: 20px; box-shadow: 0 18px 50px rgba(0,0,0,.35); }
.pdu-dialog-title { margin: 0 0 8px; font-size: 16px; font-weight: 600; }
.pdu-dialog-body { margin: 0; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary); }
.pdu-dialog-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 20px; }
.pdu-toast { position: fixed; right: 22px; bottom: 22px; z-index: 80; max-width: 360px; border-radius: 9px; padding: 9px 13px; font-size: 13px; line-height: 18px; background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-primary); box-shadow: 0 8px 26px rgba(0,0,0,.28); }
.pdu-toast[data-tone="error"] { border-color: var(--dsw-alias-state-error-primary); color: var(--dsw-alias-state-error-primary); }
.pdu-toast[data-tone="warn"] { border-color: var(--dsw-alias-state-warn-primary); color: var(--dsw-alias-state-warn-primary); }
.pdu-toast[data-tone="success"] { border-color: var(--dsw-alias-state-success-primary); }
.pdu-skeleton { height: 120px; border-radius: 12px; background: var(--dsw-alias-bg-layer-2); animation: pdu-pulse 1.4s ease-in-out infinite; }
@keyframes pdu-pulse { 0%,100% { opacity: .55 } 50% { opacity: 1 } }
.pdu-spin { width: 13px; height: 13px; flex: none; border-radius: 50%; border: 2px solid currentColor; border-right-color: transparent; opacity: .85; animation: pdu-rotate .8s linear infinite; }
@keyframes pdu-rotate { to { transform: rotate(360deg) } }
@media (max-width: 720px) {
  .pdu-page { padding: var(--dsh-frame-top-clearance, 44px) 14px 40px; }
  .pdu-outlet { grid-template-columns: 34px minmax(90px, 1fr) auto; row-gap: 8px; }
  .pdu-outlet-state { grid-column: 3; justify-self: end; }
  .pdu-switch { grid-column: 2; grid-row: 2; justify-self: start; }
  .pdu-outlet-actions { grid-column: 3; grid-row: 2; justify-content: flex-end; }
  .pdu-outlet-no { width: 28px; height: 28px; }
}
@container (max-width: 620px) {
  .pdu-outlet { grid-template-columns: 34px minmax(90px, 1fr) auto; row-gap: 8px; }
  .pdu-outlet-state { grid-column: 3; justify-self: end; }
  .pdu-switch { grid-column: 2; grid-row: 2; justify-self: start; }
  .pdu-outlet-actions { grid-column: 3; grid-row: 2; justify-content: flex-end; }
}
`

    function translate(dict, key, params) {
      let text = dict[key] ?? key
      if (params) {
        for (const name of Object.keys(params)) {
          text = text.split('{' + name + '}').join(String(params[name]))
        }
      }
      return text
    }

    function api(path, options) {
      return fetch(API + path, {
        method: options?.method ?? 'GET',
        headers: options?.body ? { 'content-type': 'application/json' } : undefined,
        body: options?.body ? JSON.stringify(options.body) : undefined,
        cache: 'no-store',
      }).then(async response => {
        let data = null
        try {
          data = await response.json()
        } catch {
          data = null
        }
        if (!response.ok || !data || data.ok === false) {
          const message = data?.error?.message || 'HTTP ' + response.status
          const error = new Error(message)
          error.code = data?.error?.code || 'http-' + response.status
          throw error
        }
        return data
      })
    }

    function SidebarIcon() {
      return h('svg', {
        width: 18,
        height: 18,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.7,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        style: { display: 'block' },
      },
        h('rect', { key: 'body', x: 5, y: 3.5, width: 14, height: 17, rx: 2.6 }),
        h('path', { key: 'slot1', d: 'M8.2 8.2h2.2v2.2H8.2zM13.6 8.2h2.2v2.2h-2.2z' }),
        h('path', { key: 'slot2', d: 'M8.2 13.4h2.2v2.2H8.2zM13.6 13.4h2.2v2.2h-2.2z' }))
    }

    function Logo() {
      return h('span', { className: 'pdu-logo' },
        h('svg', {
          width: 22,
          height: 22,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
        },
          h('path', { key: 'body', d: 'M7 3.5h10a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2z' }),
          h('path', { key: 'pin', d: 'M12 14.2v-1.4M9.8 15a3.4 3.4 0 1 1 4.4 0' })))
    }

    function Spinner() {
      return h('span', { className: 'pdu-spin', 'aria-hidden': 'true' })
    }

    function Chip(props) {
      return h('span', { className: 'pdu-chip', 'data-tone': props.tone || 'idle' },
        h('span', { className: 'pdu-chip-dot', 'aria-hidden': 'true' }),
        h('span', null, props.children))
    }

    function Card(props) {
      const hasHead = props.title !== undefined || !!props.actions
      return h('section', { className: 'pdu-card' },
        hasHead
          ? h('div', { className: 'pdu-card-head' },
            h('div', null,
              props.title !== undefined ? h('h2', { className: 'pdu-card-title' }, props.title) : null,
              props.subtitle ? h('p', { className: 'pdu-card-sub' }, props.subtitle) : null),
            props.actions ? h('div', { className: 'pdu-card-actions' }, props.actions) : null)
          : null,
        props.children)
    }

    function Field(props) {
      return h('div', { className: 'pdu-field' },
        h('label', { className: 'pdu-label', htmlFor: props.id }, props.label),
        h('input', {
          id: props.id,
          className: 'pdu-input' + (props.mono ? ' pdu-input-mono' : ''),
          type: props.type || 'text',
          value: props.value,
          placeholder: props.placeholder,
          autoComplete: props.autoComplete || 'off',
          spellCheck: false,
          disabled: !!props.disabled,
          onChange: event => props.onChange(event.target.value),
        }),
        props.hint ? h('p', { className: 'pdu-hint' }, props.hint) : null)
    }

    function LoginView(props) {
      const { t, saved, onConnect, busy, initialError } = props
      const [baseUrl, setBaseUrl] = useState(saved?.baseUrl || 'http://10.203.247.75')
      const [username, setUsername] = useState(saved?.username || 'admin')
      const [password, setPassword] = useState('')
      const [error, setError] = useState(initialError || '')

      useEffect(() => {
        if (saved?.baseUrl) setBaseUrl(saved.baseUrl)
        if (saved?.username) setUsername(saved.username)
      }, [saved?.baseUrl, saved?.username])

      async function submit(event) {
        event.preventDefault()
        setError('')
        if (!baseUrl.trim() || !username.trim() || !password) {
          setError(t('login.required'))
          return
        }
        try {
          await onConnect({ baseUrl: baseUrl.trim(), username: username.trim(), password })
        } catch (cause) {
          setError(localizeError(t, cause))
        }
      }

      return h('div', { className: 'pdu-login-wrap' },
        h('form', { className: 'pdu-login', onSubmit: submit },
          h('h2', { className: 'pdu-login-title' }, t('login.title')),
          h('p', { className: 'pdu-hint' }, t('login.hint')),
          h(Field, {
            id: 'pdu-address',
            label: t('login.address'),
            hint: t('login.addressHint'),
            value: baseUrl,
            mono: true,
            disabled: busy,
            onChange: setBaseUrl,
          }),
          h(Field, {
            id: 'pdu-username',
            label: t('login.username'),
            value: username,
            autoComplete: 'username',
            disabled: busy,
            onChange: setUsername,
          }),
          h(Field, {
            id: 'pdu-password',
            label: t('login.password'),
            type: 'password',
            value: password,
            autoComplete: 'current-password',
            disabled: busy,
            onChange: setPassword,
          }),
          error ? h('p', { className: 'pdu-error', role: 'alert' }, error) : null,
          h('div', { className: 'pdu-login-actions' },
            h('button', { className: 'pdu-btn pdu-btn-primary', type: 'submit', disabled: busy },
              busy ? h(Spinner) : null,
              busy ? t('login.connecting') : t('login.connect')))))
    }

    function Metric(props) {
      return h('div', { className: 'pdu-metric' },
        h('div', { className: 'pdu-metric-label' }, props.label),
        h('div', { className: 'pdu-metric-value', 'data-tone': props.tone || undefined },
          props.value,
          props.unit ? h('span', { className: 'pdu-metric-unit' }, props.unit) : null))
    }

    function formatNumber(value, digits) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
      return value.toFixed(digits)
    }

    /** Map Host error codes to localized copy, keeping unknown messages. */
    function localizeError(t, error) {
      const code = error && error.code
      if (code === 'auth-failed' || code === 'session-expired') return t('error.auth')
      if (code === 'unreachable') return t('error.unreachable')
      if (code === 'http-error') return t('error.http')
      if (code === 'not-configured') return t('error.notConfigured')
      return error && error.message ? String(error.message) : t('error.generic')
    }

    function ConfirmDialog(props) {
      const { t, busy } = props
      const dialogRef = useRef(null)
      const cancelRef = useRef(null)
      const restoreRef = useRef(null)
      const latestRef = useRef({ busy: busy, onCancel: props.onCancel })
      latestRef.current = { busy: busy, onCancel: props.onCancel }

      useEffect(() => {
        restoreRef.current = typeof document !== 'undefined' ? document.activeElement : null
        if (cancelRef.current && typeof cancelRef.current.focus === 'function') cancelRef.current.focus()
        return () => {
          const node = restoreRef.current
          restoreRef.current = null
          if (node && typeof node.focus === 'function') {
            try { node.focus() } catch { /* trigger is gone */ }
          }
        }
      }, [])

      useEffect(() => {
        function onKey(event) {
          const latest = latestRef.current
          if (event.key === 'Escape' && !latest.busy) {
            event.preventDefault()
            latest.onCancel()
            return
          }
          if (event.key !== 'Tab' || !dialogRef.current) return
          const nodes = Array.from(dialogRef.current.querySelectorAll('button:not([disabled])'))
          if (!nodes.length) return
          const first = nodes[0]
          const last = nodes[nodes.length - 1]
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first.focus()
          }
        }
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
      }, [])

      return h('div', { className: 'pdu-overlay', onMouseDown: event => { if (event.target === event.currentTarget && !latestRef.current.busy) latestRef.current.onCancel() } },
        h('div', {
          className: 'pdu-dialog',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-labelledby': 'pdu-dialog-title',
          'aria-describedby': 'pdu-dialog-body',
          ref: dialogRef,
        },
          h('h2', { className: 'pdu-dialog-title', id: 'pdu-dialog-title' }, props.title),
          h('p', { className: 'pdu-dialog-body', id: 'pdu-dialog-body' }, props.body),
          h('div', { className: 'pdu-dialog-actions' },
            h('button', { ref: cancelRef, className: 'pdu-btn', type: 'button', disabled: busy, onClick: props.onCancel }, t('confirm.cancel')),
            h('button', { className: 'pdu-btn pdu-btn-danger', type: 'button', disabled: busy, onClick: props.onConfirm },
              busy ? h(Spinner) : null,
              busy ? t('confirm.processing') : t('confirm.confirm')))))
    }

    function ToolbarButton(props) {
      return h('button', {
        className: 'pdu-btn' + (props.variant === 'ghost' ? ' pdu-btn-ghost' : ''),
        type: 'button',
        disabled: !!props.disabled,
        title: props.title,
        onClick: props.onClick,
      }, props.children)
    }

    function App(props) {
      const t = props.t
      const [snapshot, setSnapshot] = useState(null)
      const [status, setStatus] = useState('loading')
      const [loadError, setLoadError] = useState(null)
      const [stale, setStale] = useState(null)
      const [busy, setBusy] = useState(null)
      const [confirm, setConfirm] = useState(null)
      const [toast, setToast] = useState(null)
      const [refreshing, setRefreshing] = useState(false)
      const aliveRef = useRef(true)
      const toastTimerRef = useRef(null)
      const snapshotRef = useRef(null)

      useEffect(() => () => { aliveRef.current = false }, [])

      const notify = useCallback((tone, text) => {
        if (!aliveRef.current) return
        setToast({ tone, text })
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
        toastTimerRef.current = setTimeout(() => {
          toastTimerRef.current = null
          if (aliveRef.current) setToast(null)
        }, TOAST_MS)
      }, [])

      const applyState = useCallback(result => {
        if (!aliveRef.current) return
        if (result?.snapshot) {
          snapshotRef.current = result.snapshot
          setSnapshot(result.snapshot)
        }
        setStatus('ready')
        setLoadError(null)
        setStale(null)
      }, [])

      const load = useCallback(async (refresh, silent) => {
        if (refresh && !silent) setRefreshing(true)
        try {
          const result = await api('/state' + (refresh ? '?refresh=1' : ''))
          applyState(result)
          return result
        } catch (cause) {
          if (!aliveRef.current) return null
          if (silent || snapshotRef.current) {
            setStale(t('app.stale'))
          } else {
            setStatus('error')
            setLoadError(localizeError(t, cause))
          }
          return null
        } finally {
          if (aliveRef.current) setRefreshing(false)
        }
      }, [applyState, t])

      useEffect(() => {
        void load(false, false)
      }, [load])

      useEffect(() => {
        if (!snapshot?.connected) return undefined
        const timer = setInterval(() => {
          if (typeof document !== 'undefined' && document.hidden) return
          void load(true, true)
        }, POLL_MS)
        return () => clearInterval(timer)
      }, [snapshot?.connected, load])

      const act = useCallback(async (action, payload, successText) => {
        setBusy(action + (payload?.outlet ?? '') + (payload?.mode ?? ''))
        try {
          const result = await api('/action', { method: 'POST', body: Object.assign({ action }, payload || {}) })
          if (result.snapshot) {
            snapshotRef.current = result.snapshot
            setSnapshot(result.snapshot)
          }
          if (result.verified === false) {
            notify('warn', t('toast.unverified', { name: result.outlet?.name || String(payload?.outlet ?? '') }))
          } else if (result.tone === 'warn' && action === 'all') {
            notify('warn', t('toast.partial'))
          } else {
            notify('success', successText || result.message || t('error.generic'))
          }
          return result
        } catch (cause) {
          notify('error', localizeError(t, cause))
          return null
        } finally {
          if (aliveRef.current) setBusy(null)
        }
      }, [notify, t])

      async function connect(values) {
        setBusy('connect')
        try {
          const result = await api('/action', { method: 'POST', body: Object.assign({ action: 'connect' }, values) })
          if (aliveRef.current) {
            snapshotRef.current = result.snapshot || null
            setSnapshot(result.snapshot)
            setStatus('ready')
            setLoadError(null)
          }
          notify('success', t('toast.connected', { model: result.probe?.model || 'PDU' }))
          if (result.persisted === false) {
            notify('error', t('login.persistenceWarning'))
          }
        } finally {
          if (aliveRef.current) setBusy(null)
        }
      }

      async function disconnect() {
        setBusy('disconnect')
        try {
          await api('/action', { method: 'POST', body: { action: 'disconnect' } })
          if (!aliveRef.current) return
          snapshotRef.current = null
          setSnapshot({ connected: false, connection: null })
          notify('success', t('toast.disconnected'))
        } catch (cause) {
          notify('error', localizeError(t, cause))
        } finally {
          if (aliveRef.current) setBusy(null)
        }
      }

      function requestPower(outlet, mode) {
        if (mode === 'on') {
          void act('set', { outlet: outlet.no, mode: 'on' }, t('toast.on', { name: outlet.name }))
          return
        }
        setConfirm({ kind: mode, outlet })
      }

      function requestAllOff() {
        setConfirm({ kind: 'all-off' })
      }

      async function confirmPower() {
        if (!confirm) return
        const current = confirm
        if (current.kind === 'all-off') {
          await act('all', { mode: 'off' }, t('toast.allOff'))
        } else {
          await act('set', { outlet: current.outlet.no, mode: current.kind },
            current.kind === 'off' ? t('toast.off', { name: current.outlet.name }) : t('toast.reboot', { name: current.outlet.name }))
        }
        if (aliveRef.current) setConfirm(null)
      }

      const connected = !!(snapshot && snapshot.connected)
      const outlets = connected && Array.isArray(snapshot.outlets) ? snapshot.outlets : []
      const metrics = connected ? snapshot.metrics : null
      const device = connected ? snapshot.device : null
      const alarmActive = !!(metrics && metrics.alarm && metrics.alarm !== '无告警' && metrics.alarm !== 'No alarm')

      const header = h('div', { className: 'pdu-header' },
        h('div', { className: 'pdu-titlebar' },
          h(Logo),
          h('div', null,
            h('h1', { className: 'pdu-title' }, t('app.title')),
            h('p', { className: 'pdu-subtitle' }, connected && snapshot.connection
              ? snapshot.connection.baseUrl + ' · ' + snapshot.connection.username
              : t('app.subtitle')))),
        h('div', { className: 'pdu-header-actions' },
          connected ? h(Chip, { tone: 'success' }, t('header.connected')) : null,
          connected
            ? h(ToolbarButton, {
              disabled: refreshing || !!busy,
              onClick: () => { void load(true, false) },
              title: t('header.refresh'),
            }, refreshing ? h(Spinner) : null, refreshing ? t('header.refreshing') : t('header.refresh'))
            : null,
          connected
            ? h(ToolbarButton, {
              variant: 'ghost',
              disabled: busy === 'disconnect',
              onClick: () => { void disconnect() },
            }, t('header.logout'))
            : null))

      if (status === 'loading') {
        return h('div', { className: 'pdu-page' },
          h('style', null, CSS),
          h('div', { className: 'pdu-inner' }, header, h('div', { className: 'pdu-skeleton' })))
      }

      if (status === 'error' && !snapshot) {
        return h('div', { className: 'pdu-page' },
          h('style', null, CSS),
          h('div', { className: 'pdu-inner' }, header,
            h('div', { className: 'pdu-banner', role: 'status' }, loadError || t('app.errorTitle')),
            h(LoginView, {
              t,
              saved: null,
              busy: busy === 'connect',
              initialError: loadError || '',
              onConnect: connect,
            }),
            toast ? h('div', { className: 'pdu-toast', 'data-tone': toast.tone, role: 'status' }, toast.text) : null))
      }

      if (snapshot && snapshot.configured === true && snapshot.connected === false) {
        return h('div', { className: 'pdu-page' },
          h('style', null, CSS),
          h('div', { className: 'pdu-inner' }, header,
            stale ? h('div', { className: 'pdu-banner', role: 'status' }, stale) : null,
            h(Card, { title: t('unavailable.title') },
              h('div', { className: 'pdu-card-body' },
                h('p', { className: 'pdu-hint' }, t('unavailable.hint')),
                snapshot.connection
                  ? h('p', { className: 'pdu-hint' }, snapshot.connection.baseUrl + ' · ' + snapshot.connection.username)
                  : null,
                h('p', { className: 'pdu-error', role: 'alert' }, localizeError(t, snapshot.error)),
                h('div', { style: { display: 'flex', gap: 8, marginTop: 12 } },
                  h('button', {
                    className: 'pdu-btn pdu-btn-primary',
                    type: 'button',
                    disabled: refreshing,
                    onClick: () => { void load(true, false) },
                  }, refreshing ? h(Spinner) : null, refreshing ? t('header.refreshing') : t('unavailable.retry')),
                  h('button', {
                    className: 'pdu-btn',
                    type: 'button',
                    disabled: busy === 'disconnect',
                    onClick: () => { void disconnect() },
                  }, t('unavailable.disconnect'))))),
            toast ? h('div', { className: 'pdu-toast', 'data-tone': toast.tone, role: 'status' }, toast.text) : null))
      }

      if (!connected) {
        return h('div', { className: 'pdu-page' },
          h('style', null, CSS),
          h('div', { className: 'pdu-inner' }, header,
            h(LoginView, {
              t,
              saved: snapshot?.connection || null,
              busy: busy === 'connect',
              onConnect: connect,
            }),
            toast ? h('div', { className: 'pdu-toast', 'data-tone': toast.tone, role: 'status' }, toast.text) : null))
      }

      const metricItems = [
        { key: 'voltage', label: t('metrics.voltage'), value: formatNumber(metrics.voltageV, 1), unit: 'V' },
        { key: 'current', label: t('metrics.current'), value: formatNumber(metrics.currentA, 3), unit: 'A' },
        { key: 'power', label: t('metrics.power'), value: formatNumber(metrics.activePowerKw == null ? null : metrics.activePowerKw * 1000, 1), unit: 'W' },
        { key: 'pf', label: t('metrics.powerFactor'), value: formatNumber(metrics.powerFactor, 3) },
        { key: 'energy', label: t('metrics.energy'), value: formatNumber(metrics.energyKwh, 3), unit: 'kWh' },
        { key: 'freq', label: t('metrics.frequency'), value: formatNumber(metrics.frequencyHz, 2), unit: 'Hz' },
        { key: 'carbon', label: t('metrics.carbon'), value: formatNumber(metrics.carbonKg, 3), unit: 'kg' },
        {
          key: 'alarm',
          label: t('metrics.alarm'),
          value: alarmActive ? metrics.alarm : t('metrics.normal'),
          tone: alarmActive ? 'error' : undefined,
        },
      ]

      const deviceCard = h(Card, { title: t('device.title') },
        h('div', { className: 'pdu-card-body' },
          h('div', { className: 'pdu-kv' },
            h('div', { className: 'pdu-kv-item' },
              h('div', { className: 'pdu-kv-label' }, t('device.model')),
              h('div', { className: 'pdu-kv-value' }, device.model || t('common.unknown'))),
            h('div', { className: 'pdu-kv-item' },
              h('div', { className: 'pdu-kv-label' }, t('device.version')),
              h('div', { className: 'pdu-kv-value' }, device.version || t('common.unknown'))),
            h('div', { className: 'pdu-kv-item' },
              h('div', { className: 'pdu-kv-label' }, t('device.hardware')),
              h('div', { className: 'pdu-kv-value' }, device.hardware || t('common.none'))),
            h('div', { className: 'pdu-kv-item' },
              h('div', { className: 'pdu-kv-label' }, t('device.outlets')),
              h('div', { className: 'pdu-kv-value' }, String(device.outletCount ?? outlets.length))),
            h('div', { className: 'pdu-kv-item' },
              h('div', { className: 'pdu-kv-label' }, t('device.uptime')),
              h('div', { className: 'pdu-kv-value' }, device.uptime || t('common.none'))),
            h('div', { className: 'pdu-kv-item' },
              h('div', { className: 'pdu-kv-label' }, t('device.time')),
              h('div', { className: 'pdu-kv-value' }, snapshot.deviceTime || t('common.none'))),
            h('div', { className: 'pdu-kv-item' },
              h('div', { className: 'pdu-kv-label' }, t('device.address')),
              h('div', { className: 'pdu-kv-value' }, snapshot.connection.baseUrl)))))

      const metricsCard = h(Card, { title: t('metrics.title') },
        h('div', { className: 'pdu-card-body' },
          h('div', { className: 'pdu-grid' },
            metricItems.map(item => h(Metric, {
              key: item.key,
              label: item.label,
              value: item.value,
              unit: item.unit,
              tone: item.tone,
            })))))

      const outletRows = outlets.map(outlet => {
        const key = String(outlet.no)
        const actionKey = 'set' + outlet.no
        const switching = busy === actionKey + 'on' || busy === actionKey + 'off' || busy === actionKey + 'reboot'
        return h('div', { className: 'pdu-outlet', key },
          h('div', { className: 'pdu-outlet-no' }, String(outlet.no)),
          h('div', { style: { minWidth: 0 } },
            h('div', { className: 'pdu-outlet-name', title: outlet.name }, outlet.name),
            h('div', { className: 'pdu-outlet-meta' },
              outlet.group ? t('outlets.group', { group: outlet.group }) : t('outlets.ungrouped'),
              outlet.locked ? ' · ' + t('outlets.locked') : '')),
          h('div', { className: 'pdu-outlet-state' },
            h(Chip, { tone: outlet.on ? 'success' : 'idle' }, outlet.on ? t('outlets.on') : t('outlets.off'))),
          h('button', {
            type: 'button',
            className: 'pdu-switch',
            role: 'switch',
            'aria-checked': outlet.on ? 'true' : 'false',
            'aria-label': outlet.name + ' ' + (outlet.on ? t('outlets.turnOff') : t('outlets.turnOn')),
            title: outlet.locked ? t('outlets.lockHint') : (outlet.on ? t('outlets.turnOff') : t('outlets.turnOn')),
            disabled: switching || outlet.locked,
            onClick: () => requestPower(outlet, outlet.on ? 'off' : 'on'),
          }, h('span', { className: 'pdu-switch-knob', 'aria-hidden': 'true' })),
          h('div', { className: 'pdu-outlet-actions' },
            h('button', {
              type: 'button',
              className: 'pdu-btn pdu-btn-sm',
              disabled: switching || outlet.locked,
              title: outlet.locked ? t('outlets.lockHint') : t('outlets.reboot'),
              'aria-label': outlet.name + ' ' + t('outlets.reboot'),
              onClick: () => requestPower(outlet, 'reboot'),
            }, t('outlets.reboot'))))
      })

      const outletsCard = h(Card, {
        title: t('outlets.title'),
        subtitle: t('outlets.count', { count: outlets.length }),
        actions: h(React.Fragment, null,
          h('button', {
            type: 'button',
            className: 'pdu-btn pdu-btn-sm',
            disabled: !!busy,
            onClick: () => { void act('all', { mode: 'on' }, t('toast.allOn')) },
          }, busy === 'allon' ? h(Spinner) : null, busy === 'allon' ? t('common.processing') : t('outlets.allOn')),
          h('button', {
            type: 'button',
            className: 'pdu-btn pdu-btn-sm pdu-btn-danger',
            disabled: !!busy,
            onClick: requestAllOff,
          }, busy === 'alloff' ? h(Spinner) : null, busy === 'alloff' ? t('common.processing') : t('outlets.allOff'))),
      },
        outlets.length
          ? h('div', { className: 'pdu-outlets' }, outletRows)
          : h('div', { className: 'pdu-empty' }, t('outlets.empty')))

      let dialog = null
      if (confirm) {
        if (confirm.kind === 'all-off') {
          dialog = h(ConfirmDialog, {
            t,
            busy: busy === 'alloff',
            title: t('confirm.allOffTitle'),
            body: t('confirm.allOffBody', { count: outlets.length }),
            onCancel: () => setConfirm(null),
            onConfirm: () => { void confirmPower() },
          })
        } else {
          const outlet = confirm.outlet
          dialog = h(ConfirmDialog, {
            t,
            busy: busy === 'set' + outlet.no + confirm.kind,
            title: confirm.kind === 'off' ? t('confirm.offTitle') : t('confirm.rebootTitle'),
            body: t(confirm.kind === 'off' ? 'confirm.offBody' : 'confirm.rebootBody', { name: outlet.name }),
            onCancel: () => setConfirm(null),
            onConfirm: () => { void confirmPower() },
          })
        }
      }

      return h('div', { className: 'pdu-page' },
        h('style', null, CSS),
        h('div', { className: 'pdu-inner' },
          header,
          stale ? h('div', { className: 'pdu-banner', role: 'status' }, stale) : null,
          deviceCard,
          metricsCard,
          outletsCard,
          h('p', { className: 'pdu-hint' },
            t('app.autoRefresh') + (snapshot.fetchedAt
              ? ' · ' + t('app.lastUpdated', { time: new Date(snapshot.fetchedAt).toLocaleTimeString() })
              : '')),
          toast ? h('div', { className: 'pdu-toast', 'data-tone': toast.tone, role: 'status' }, toast.text) : null,
          dialog))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(function () {
          return ctx.locale.register(NS, { zh: ZH, en: EN })
        }, 'pdu-controller: dictionaries')
        const t = typeof ctx.locale.bind === 'function'
          ? ctx.locale.bind(NS)
          : (key, params) => translate(ZH, key, params)
        ctx.slots.inject('main', function () {
          return ctx.slots.register({
            name: 'main',
            key: PANEL_ID,
            locale: NS,
          }, function PduPanel() {
            return h(App, { t })
          })
        })
        ctx.slots.inject('sidebar.panellist', function () {
          return ctx.slots.register({
            name: 'sidebar.panellist',
            id: PANEL_ID,
            order: 11,
            locale: NS,
            label: function () {
              return t('sidebar.label')
            },
          }, SidebarIcon)
        })
      },
    }
  },
})
