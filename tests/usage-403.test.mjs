import test from "node:test"
import assert from "node:assert/strict"

// 用 fetch 桩替换全局 fetch，模拟灵犀 credits/balance 的各种响应。
const realFetch = globalThis.fetch
function stubFetch(balanceStatus, balanceBody) {
  globalThis.fetch = async (url) => {
    const u = String(url)
    if (u.includes("/credits/balance")) {
      return new Response(
        typeof balanceBody === "string" ? balanceBody : JSON.stringify(balanceBody),
        { status: balanceStatus, headers: { "content-type": "application/json" } }
      )
    }
    // fetchProfile 等其它请求给一个空成功，不影响分支判断
    return new Response(JSON.stringify({ data: {} }), { status: 200 })
  }
}
function restore() { globalThis.fetch = realFetch }

const { default: plugin } = await import("../index.mjs")
const instance = await plugin({ client: {} })
const usage = instance.auth.usage
const getAuth = async () => ({
  access: "V02Stest",
  cookie: "wps_sid=V02Stest; uid=1",
  metadata: { sid: "V02Stest", uid: "1" },
})

test("401 → signIn expired（凭据真失效）", async () => {
  stubFetch(401, { code: "UserUnauthorized" })
  try {
    const r = await usage(getAuth)
    assert.equal(r.signIn, "expired", "401 必须标 expired")
  } finally { restore() }
})

test("403 + 额度文案 → kept（限流伪装成额度耗尽）", async () => {
  stubFetch(403, { message: "智点额度已用完～可在灵犀客户端查看智点使用明细" })
  try {
    const r = await usage(getAuth)
    assert.equal(r.signIn, "kept", "403 不得标 expired")
    assert.match(String(r.error), /403|受限|额度/)
  } finally { restore() }
})

test("403 + HTML 空体 → kept（原版这里误标 expired）", async () => {
  stubFetch(403, "<!doctype html><html><body>403</body></html>")
  try {
    const r = await usage(getAuth)
    assert.equal(r.signIn, "kept", "无法识别的 403 也不得标 expired")
  } finally { restore() }
})

test("403 + v7code 40301 → 识别为额度受限", async () => {
  stubFetch(403, { v7code: "40301" })
  try {
    const r = await usage(getAuth)
    assert.equal(r.signIn, "kept")
    assert.match(String(r.error), /额度|受限/)
  } finally { restore() }
})

test("200 → 正常返回余额", async () => {
  stubFetch(200, {
    data: {
      total_balance: 2345,
      bonus_summary: { total_value: 2500, total_consumed: 155 },
      bonus_credits: [],
    },
  })
  try {
    const r = await usage(getAuth)
    assert.equal(r.signIn, "kept")
    assert.match(String(r.balance || ""), /2,345|2345/)
  } finally { restore() }
})
