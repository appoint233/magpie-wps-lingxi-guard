# magpie-wps-lingxi-guard

[![CI](https://github.com/appoint233/magpie-wps-lingxi-guard/actions/workflows/ci.yml/badge.svg)](https://github.com/appoint233/magpie-wps-lingxi-guard/actions/workflows/ci.yml)

> Magpie / OpenCode provider plugin for **WPS 灵犀 (Lingxi Claw)** — with a guard against the
> `403 → lapsed` misclassification that silently drops healthy accounts from routing.

<div align="center">
<img src="./icon.png" width="100" height="100" alt="WPS 灵犀" />
</div>

## 为什么有这个仓库

**上游已停止公开维护**：`KevinFX-code/magpie-wps-lingxi` 与更早的
`baijiu666/magpie-wps-lingxi` 两个 GitHub 仓库均已删除，npm 上的 `0.3.9` 成了唯一公开基线。
本仓库在此基础上继续维护，并优先修复一个会直接影响可用性的语义 bug。

`@kevinfx/magpie-wps-lingxi` 0.3.9 的 `auth.usage` 把 **401 和 403 合并成一个分支**：

```js
if (res.status === 401 || res.status === 403) {
  let balancePayload = {}
  try { balancePayload = await res.json() } catch { balancePayload = {} }
  if (isQuotaError(balancePayload)) return { ..., signIn: "kept" }
  return { error: "登录态失效，请重新登录", signIn: "expired" }
}
```

灵犀在**速率限流**时也回 403，并且文案就是「智点额度已用完」。当 `credits/balance` 的
403 响应体不是预期 JSON 时，`balancePayload` 变成 `{}`，`isQuotaError({})` 判 false，
于是走到 `signIn: "expired"` —— 宿主机随即把账号标记 `lapsed` 并从路由里摘掉。

**实测证据（2026-12-05）**：

| 项 | 值 |
|---|---|
| 账号 | `wps-<已隐去>`（已隐去） |
| 界面显示 | 「额度用尽 · 4 分钟后恢复」 |
| 同一时刻余额 | **2,345 / 2,500 智点（剩余 93.8%）** |
| `providers-state.json` 记录 | `{"why":"quota","status":429,"until":"…12:41:09"}` |
| 上游 error 原文 | `WPS 灵犀上游返回 403：智点额度已用完～` |

余额充足却显示「用尽」并掉线 —— 这不是登录失效，是**限流被误判成失效**。

## 本分支的改动

### 1. `auth.usage`：拆开 401 / 403

- **401** → `signIn: "expired"`（凭据被拒，唯一可信的登录失效信号）
- **403** → `signIn: "kept"`（权限 / 额度 / 限流语义，绝不标记账号掉线）

```js
if (res.status === 401) {
  return { error: "登录态失效，请重新登录", signIn: "expired" }
}
if (res.status === 403) {
  let balancePayload = {}
  try { balancePayload = await res.json() } catch { balancePayload = {} }
  const quota = isQuotaError(balancePayload)
  return {
    error: quota ? "智点额度或速率受限（403），稍后自动恢复"
                 : "上游拒绝（403）：权限或限流，非登录失效",
    signIn: "kept",
  }
}
```

### 2. `auth.refresh`：只有 401 才 expired

403 与其他瞬时故障一起抛给宿主退避，不再返回 `signIn: "expired"`。

### 3. `isQuotaError`：补读 `v7code`，兼容数字业务码

灵犀把业务码放在 `v7code`（与 `code` / `result` 并存）。原实现漏读该字段，
导致 `40301` 这类额度拒绝识别不出来。同时把 `40301` 当数字传入的情况也纳入判断。

## 测试

```bash
npm install
npm test
```

`npm test` 由 `tests/run.mjs` 枚举 `tests/*.test.mjs` 后交给 `node --test`，不依赖 shell 或 Node 的
glob 行为。CI（`.github/workflows/ci.yml`）在 Node 20 / 22 / 24 上运行同一组测试。

`tests/usage-403.test.mjs` 用 fetch 桩覆盖五种响应：

| 用例 | 期望 |
|---|---|
| 401 + `UserUnauthorized` | `expired` |
| 403 + 额度文案 | `kept` |
| **403 + HTML 空体** | `kept` ← 原版此处误标 `expired` |
| 403 + `v7code: 40301` | `kept`，识别为额度受限 |
| 200 + 正常余额 | 正常返回 `balance` / `windows` |

```
ℹ tests 5
ℹ pass 5
ℹ fail 0
```

真实账号验证（`tests/refresh-fix.mjs`）：`usage` 返回 2,479 / 2,500 智点，
`refresh` 三个账号全部成功，`models` 目录返回 14 个模型。

## 安装

```
github:appoint233/magpie-wps-lingxi-guard
```

写进 Magpie 的 `plugins.json`：

```json
{ "spec": "github:appoint233/magpie-wps-lingxi-guard" }
```

## 登录方式

灵犀没有 OAuth，凭证就是 Cookie 里的 `wps_sid`（`V02S` 前缀）。三种方式：

1. **浏览器登录** — 插件拉起独立 profile 的 Chrome/Edge，通过 CDP 读 HttpOnly Cookie
2. **导入本机登录态** — Windows 下读灵犀客户端 Cookie 库
3. **粘贴 `wps_sid`** — 一行一个，兜底最稳

## 来源与许可

MIT。协议实现基线取自 `@kevinfx/magpie-wps-lingxi` 0.3.9（npm 发布包），
其 README 记录的更早来源链为 `baijiu666/magpie-wps-lingxi` 0.4.11。
上述两个 GitHub 仓库在 2026-12 时已不可访问，因此此处仅保留包名与版本号作为出处。

本仓库在此基线上继续维护：已修复上文的 403 语义误判，并配套回归测试。
后续版本变化见 [CHANGELOG](./CHANGELOG.md)。

素材与商标归 WPS / 金山办公所有；本项目仅作本地客户端接入用途。

素材与商标归 WPS / 金山办公所有；本项目仅作本地客户端接入用途。
