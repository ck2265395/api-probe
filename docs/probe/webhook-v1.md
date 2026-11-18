# Webhook Event v1

请求使用 `POST application/json`，并携带：

- `Idempotency-Key`: `<notificationId>:<channelId>`
- `X-Probe-Signature`: `sha256=<HMAC_SHA256(rawBody, secret)>`（配置密钥时）

事件体：

```json
{
  "version": "1",
  "event": "FAILURE",
  "scheduleId": "uuid",
  "runId": "uuid",
  "occurredAt": "2026-11-18T00:00:00.000Z"
}
```

`event` 可能为 `FAILURE`、`RECOVERY`、`CLEANUP_FAILURE`、`CLEANUP_RECOVERY`。接收方应按 `Idempotency-Key` 去重，并以原始请求体计算签名。
