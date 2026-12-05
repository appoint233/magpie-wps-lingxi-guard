# Changelog

## 0.1.3 — 2026-12-06

### 修正

- **`index.mjs` 一处格式问题**
  `chatErrorCode` 的函数头与首条语句被并到了同一行（语法合法，仅影响阅读），恢复为两行。
  无逻辑变化。

## 0.1.2 — 2026-12-06

### 修复

- **`npm test` 在 Node 20 下无法运行**
  0.1.1 改用的 `node --test "tests/**/*.test.mjs"` 依赖的 glob 位置参数在 Node 20 下不受支持，
  通配符会被当作字面路径，报 `Could not find '…/tests/**/*.test.mjs'`。
  改为 `node tests/run.mjs`：由脚本枚举 `tests/*.test.mjs` 后显式传给 `node --test`，
  不依赖 shell 或 Node 的 glob 行为。

### 变更

- 新增 GitHub Actions（`.github/workflows/ci.yml`）：在 Node 20 / 22 / 24 上依次执行
  `npm ci`、`npm run check`、`npm test`。上面这个问题就是首次 CI 运行时暴露的。
- `package-lock.json` 的版本号与 `package.json` 对齐（此前停留在 0.1.0）。

### 更正

- 0.1.0 的「新增」一节曾把 `tests/local/` 下的三个本机探测脚本写成 `tests/` 下的公开文件，
  已改正。公开的测试文件只有 `tests/usage-403.test.mjs`。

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
  实测案例：某账号余额 2,345 / 2,500 仍被标「额度用尽」。

- **`auth.refresh` 只有 401 返回 `expired`**
  403 改为抛给宿主退避，与瞬时故障同等处理。

- **`isQuotaError` 补读 `v7code`**
  灵犀业务码存放于 `v7code`，原实现漏读导致 `40301` 识别失败。
  同时兼容业务码为数字（非字符串）的情况。

### 新增

- `tests/usage-403.test.mjs` — 5 个用例覆盖 401 / 403 / 空体 / `v7code` / 200（随仓库发布）
- `tests/local/` — 本机探测脚本（`refresh-fix.mjs`、`kso-ab.mjs`、`live-probe.mjs` 等）。
  含本机账号探测代码，已由 `.gitignore` 排除，不随仓库发布。

### 说明

- 协议实现、模型目录、签到、群聊任务等能力沿用 0.3.9 基线，未改动。
