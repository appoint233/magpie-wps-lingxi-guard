# Changelog

## 0.1.1 — 2026-12-05

### 修复

- **`npm test` 在 Node 24 下无法运行**
  `node --test tests/` 会把目录当模块解析并报 `Cannot find module`。
  改为 `node --test "tests/**/*.test.mjs"`。此前只有直接指定测试文件才能跑通，
  克隆仓库后 `npm test` 必然失败。

## 0.1.0 — 2026-12-05

首个版本。基于 `@kevinfx/magpie-wps-lingxi` 0.3.9 基线，聚焦 `403` 误判修复。

### 修复

- **`auth.usage` 不再把 403 判为登录失效**
  401 与 403 拆分成独立分支；403 一律返回 `signIn: "kept"`。
  此前 403（含速率限流）会把余额充足的账号标记 `lapsed` 并摘出路由。
  实测案例：`wps-<已隐去>` 余额 2,345 / 2,500 仍被标「额度用尽」。

- **`auth.refresh` 只有 401 返回 `expired`**
  403 改为抛给宿主退避，与瞬时故障同等处理。

- **`isQuotaError` 补读 `v7code`**
  灵犀业务码存放于 `v7code`，原实现漏读导致 `40301` 识别失败。
  同时兼容业务码为数字（非字符串）的情况。

### 新增

- `tests/usage-403.test.mjs` — 5 个用例覆盖 401 / 403 / 空体 / `v7code` / 200
- `tests/refresh-fix.mjs` — 真实账号 refresh / usage / models 跑通验证
- `tests/kso-ab.mjs` — KSO cookie 对两套端点的 AB 影响测试
- `tests/live-probe.mjs` — 真实账号 usage / refresh / models 探测

### 说明

- 协议实现、模型目录、签到、群聊任务等能力沿用 0.3.9 基线，未改动。
