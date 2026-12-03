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

## Before you connect

Only an organization funded by a top-up or a manual credit can connect. An Owner, Admin or Developer approves the connection. Without credit the sign-in is refused, so add credit on the dashboard's Billing page first.

<!-- tabs -->

## claude.ai

1. Open Customize → Connectors and choose Add → Add custom connector. On a Team or Enterprise plan, an Owner adds it in Organization settings → Connectors.
2. Name it secondfactor, paste `https://api.secondfactor.ai/mcp` as the URL, and continue.
3. Under Authentication choose Sign in now and add the connector. Then sign in to secondfactor and approve the connection on the consent page.

## ChatGPT

1. Open Plugins in ChatGPT, select +, then Add custom MCP server.
2. Name it secondfactor, enter `https://api.secondfactor.ai/mcp` as the server URL, and choose OAuth for authentication.
3. Accept the risk warning and select Create as a plugin.
4. Install the plugin, sign in to secondfactor, and approve the connection on the consent page.

## Codex

Add the server, then sign in:

```shell
codex mcp add secondfactor --url https://api.secondfactor.ai/mcp
codex mcp login secondfactor
```

Sign in to secondfactor and approve the connection on the consent page.

## Claude Code

Add the server:

```shell
claude mcp add --transport http secondfactor https://api.secondfactor.ai/mcp
```

Then run `/mcp` inside Claude Code. Choose secondfactor, sign in, and approve the connection on the consent page.

<!-- /tabs -->

## Connect with an API key

For scripts, CI, or a client that can send its own request headers, send a key from the dashboard's API keys page in the `X-API-Key` header instead of signing in. See [Authentication](./authentication.md#keys) for creating API keys. For example, in Claude Code:

```shell
claude mcp add --transport http secondfactor https://api.secondfactor.ai/mcp --header "X-API-Key: <your key>"
```

A request carries either an API key or a sign-in token, never both. A request with both is refused with `401`.

## What the assistant can do

| Tool | What it does |
|---|---|
| `send_verification` | Sends a one-time code to a phone number over the cheapest channel that reaches it, and returns the verification. Every call sends a new code and charges the account. |
| `check_verification` | Checks the code the person typed against a verification. |
| `get_verification` | Returns the current state of a verification (`PENDING`, `VERIFIED`, `EXPIRED` or `LOCKED`) and the channel that delivered it. |
| `get_balance` | Returns the account's prepaid credit, its currency, and whether it is low enough to top up. |
| `get_price` | Returns what one verification sent to a country costs the account. |

## Managing connections

Every app you approve appears under Connected apps on the dashboard's API keys page, where you can revoke it at any time.
