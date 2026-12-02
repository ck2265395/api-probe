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
  "scheduleName": "测试环境冒烟",
  "scenarioVersionId": "uuid",
  "scenarioName": "moondrop-service-smoke-e2e",
  "scenarioVersion": 3,
  "runId": "uuid",
  "occurredAt": "2026-11-18T00:00:00.000Z"
}
```

`event` 可能为 `FAILURE`、`RECOVERY`、`CLEANUP_FAILURE`、`CLEANUP_RECOVERY`、`MANUAL_FAILURE`、`MANUAL_CLEANUP_FAILURE`。接收方应按 `Idempotency-Key` 去重，并以原始请求体计算签名。

## 飞书群机器人

地址匹配 `open.feishu.cn` 或 `open.larksuite.com` 的 `/open-apis/bot/` 时，发送体自动转换为飞书文本消息 `{"msg_type":"text","content":{"text":"..."}}`，文案包含事件类型、调度名称、场景名称/版本和北京时间；渠道配置了密钥时会同时附加飞书的 `timestamp` 与 `sign`。其它地址仍发送上面的通用 JSON。
