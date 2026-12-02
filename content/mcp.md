---
title: AI assistants (MCP)
description: Connect Claude, ChatGPT or Codex to secondfactor, so your assistant can send and check verifications for you.
order: 9
---

# AI assistants (MCP)

Connect Claude, ChatGPT or Codex to secondfactor, so your assistant can send and check verifications for you.

## Server address

Every client below connects to this address.

```
https://api.secondfactor.ai/mcp
```

## Who can connect

Only organizations funded by a top-up or a manual credit can connect an assistant. Only an Owner, Admin or Developer can approve the connection. Add credit on the dashboard's Billing page first, or the sign-in is refused.

## Connect your assistant

Pick your assistant. Each one connects to the server address above.

<!-- tabs -->

### claude.ai

1. Open Settings → Connectors → Add custom connector.
2. Paste `https://api.secondfactor.ai/mcp` as the URL and add the connector.
3. Connect it, sign in to secondfactor, and approve the connection on the consent page.

### ChatGPT and Codex

1. Turn on developer mode in the connector settings.
2. Add a connector with `https://api.secondfactor.ai/mcp` as the URL and OAuth as its sign-in.
3. Sign in to secondfactor and approve the connection on the consent page.

### Claude Code

Add the server:

```shell
claude mcp add --transport http secondfactor https://api.secondfactor.ai/mcp
```

Then run `/mcp` inside Claude Code, choose secondfactor, sign in, and approve the connection on the consent page.

### API key

For scripts and CI, or wherever a browser sign-in is not possible, send an API key in the `X-API-Key` header instead of signing in. See [Authentication](./authentication.md#keys) for how to get one.

```shell
claude mcp add --transport http secondfactor https://api.secondfactor.ai/mcp --header "X-API-Key: <your key>"
```

A request carries either the API key or a sign-in token, never both. A request with both is refused with `401`.

<!-- /tabs -->

## What the assistant can do

| Tool | What it does |
|---|---|
| `send_verification` | Sends a one-time code to a phone number over the cheapest channel that reaches it, and returns the verification. Every call sends a new code and charges the account. |
| `check_verification` | Checks the code the person typed against a verification. |
| `get_verification` | Returns the current state of a verification (`PENDING`, `VERIFIED`, `EXPIRED` or `LOCKED`) and the channel that delivered it. |
| `get_balance` | Returns the account's prepaid credit, its currency, and whether it is low enough to top up. |
| `get_price` | Returns what one verification sent to a country costs the account. |

## Managing connections

Each app you approve appears under Connected apps on the dashboard's API keys page, where you can revoke it at any time.
