## Step 1 · Three things to account for

> **In one line:** This constructed request sends prepared text, one model name and one API key to the service selected by its address.

### On the stage

- The picture builds in order: the empty service box appears first, then the three cards arrive one at a time, and the arrows and the `1 + 1 + 1` count appear last.
- The blue card holds Chapter 4's raw text, “Good morning.” Blue means text content throughout this chapter.
- The middle card holds `demo-model`, a constructed model ID. The model name selects a model at the service; Voxt does not upload model weights in this request.
- The orange card holds a masked teaching API key. An API key is a secret that identifies or authorizes this client to the configured service. The real request uses the complete key, not the masked display.
- The three arrows meet at one configured service. They are parts of one request, not three separate requests.
- `api.example.com` is a constructed external host. The subtitle states this example's consequence: the words and secret leave this Mac. The example supposes that this setup has a key; some local and custom services allow an empty key.

### Formula

$$
N=T+M+K
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $N$ | Kinds of request content counted here | Calculated in this step |
| $T$ | Prepared text content | One constructed input |
| $M$ | Model name | One constructed `demo-model` |
| $K$ | API key | One configured key in this example |

### The numbers on the stage

| Quantity | Calculation | Result |
|---|---|---:|
| Request items to account for | $1+1+1$ | 3 |

This is a count of content kinds, not bytes, cost or latency. The endpoint determines the destination; it is not a fourth item inside the request.

### Request boundary

`partRequest` gives the backend a message list. `OpenAI.body` writes that list and the model into the JSON body. `OpenAI.send` puts a non-empty key into the HTTP `Authorization` header. The next steps unpack those parts.

The chapter follows the ordinary OpenAI-compatible Chat Completions route. Voxt also supports a Responses API and a signed-in ChatGPT route; their different fields are outside this opening example.

### Next

Three things have one destination. Next, compare an address on this Mac with an address on another computer.

### Sources

Public baseline: `sglang-omni@14046fc02c5268df8b7d4a9a3094b15e1150060e`; paths are relative to that repository.

- Session messages passed to the language model: `Voxt/internal/session/headstart.go:349-352`.
- Model and messages in the request body: `Voxt/internal/llm/openai.go:73-85,103-104`.
- Request destination and authorization header: `Voxt/internal/llm/openai.go:177-211`; `Voxt/internal/llm/openai_http.go:22-25,38-66`.
- Key retrieval when a session opens a provider: `Voxt/remote_link.go:189-200`.
- Key-optional presets, including custom and local services: `Voxt/internal/llm/presets.json:6-7,14,20`.

## Step 2 · The address picks the destination

> **In one line:** Changing only the request address can keep the same three parts on this Mac or send them to another computer.

### On the stage

- The picture builds in order: the top card, then both address panels with their hosts, then each panel's destination result, then the selection of address B, and finally the `2 · 1` count.
- The top card repeats Step 1's text, model name and key. Only the address changes in the two panels.
- A host is the computer named in an address. The panels show only host portions so this step can focus on the destination.
- Address A shows `127.0.0.1`, a loopback address: it refers to this same machine. The public Ollama preset is `http://localhost:11434/v1`, also a local address. This constructed panel uses `127.0.0.1` and omits the scheme, port and path.
- Address B shows `api.example.com`, a constructed host on another computer. Both services are assumed reachable.
- The arrows are alternatives. One setup selects one address, so the request has one destination; Voxt does not send both copies.
- Both examples carry a key to keep the comparison unchanged. A key-optional local service can instead send no key.

### The numbers on the stage

| Quantity | Where it comes from | Result |
|---|---|---:|
| Candidate addresses | Two constructed panels | 2 |
| Destinations for one setup | One selected address | 1 |

These counts describe the drawing, not a Voxt limit. Voxt can store more setups.

### Address boundaries

An external address means that the text and any configured key leave this Mac. A loopback address keeps the HTTP exchange on this Mac; it does not mean the model runs inside Voxt's process. The local model server is a separate program.

Voxt also distinguishes internet destinations from private-network and local-name destinations. That classification does not perform a DNS lookup. Those extra address classes are outside this two-panel comparison. A private-network address can still leave this Mac.

### Next

The address chooses the destination. Next, open one setup and see where Voxt gets its full key.

### Sources

Public baseline: `sglang-omni@14046fc02c5268df8b7d4a9a3094b15e1150060e`; paths are relative to that repository.

- Address resolution and allowed URL forms: `Voxt/internal/llm/presets.go:92-138`.
- Loopback, private-network and local-name classification without DNS lookup: `Voxt/internal/providers/providers.go:92-117`.
- The resolved address used for the chat request: `Voxt/internal/llm/openai.go:177-211`.
- The HTTP request sent to that URL: `Voxt/internal/llm/openai_http.go:22-38,63-71`.
- Ollama's public local preset and optional key: `Voxt/internal/llm/presets.json:6`.

## Step 3 · Settings and Keychain

> **In one line:** Voxt saves the setup's address and model separately from its complete API key, and the Keychain item's name carries the kind.

### On the stage

- The picture builds in order: two empty boxes, then the setup name, address and model name fill the settings box one at a time, the `NO API KEY HERE` line appears, and finally the Keychain item gains its name and the full key, followed by two derivations and the access boundary.
- `demo` is a constructed setup ID. Its saved settings contain the constructed address and model name, but no API key.
- Keychain is the Mac's password store. Voxt uses a generic-password item in the login Keychain, under service `VoxtNew`.
- The item's account name is `llm.demo`: `llm` identifies a language-model setup, `demo` is its ID. The real item holds the complete key; only the teaching display masks it.
- The second derivation shows the speech side: a speech-recognition setup uses `asr.<id>`. The two lists can share an ID (the preset `openai` is in both), so `llm.openai` and `asr.openai` are two separate Keychain items with separate keys.
- The final lines state the access boundary: any process running as this user can read the key without another prompt. This item is not restricted to Voxt alone.

### Item-name derivation

Voxt joins the kind and the ID with a dot:

`Account(kind, "demo") = kind + "." + "demo"`

- Language-model setup: `llm. + demo = llm.demo`.
- Speech-recognition setup: `asr. + demo = asr.demo`.

The two kinds never overwrite each other because the kind is part of the name. When Voxt opens a speech connection it reads `asr.<id>`; when it opens a language-model connection it reads `llm.<id>`.

### Where the settings live

The settings are a versioned JSON document under `settings:app` in the store's `documents` table, not a separate `settings.json` file. A provider entry has `id`, optional `endpoint`, optional `model` and generation settings. Its API key is not a field in that entry.

When the dialog saves a newly typed key, Voxt writes the Keychain item first and then updates the setup. `Set` sends the secret to `/usr/bin/security` on standard input, not in the process arguments.

### Read and access boundaries

Opening a language-model connection reads `llm.<id>` in the background and passes the complete key to the provider client. A missing item reads as an empty key. A later step follows that key into the request.

The Keychain item has no application access list. The `/usr/bin/security` tool and other processes of the same user can read it without a prompt. Keychain storage therefore does not protect the key from another process already running as this user.

### Next

The saved setup supplies the address and model, and the Keychain supplies the key. Next, check which saved setups are usable right now.

### Sources

Public baseline: `sglang-omni@14046fc02c5268df8b7d4a9a3094b15e1150060e`; paths are relative to that repository.

- Settings document and storage boundary: `Voxt/internal/settings/settings.go:1-5`; `Voxt/internal/settings/service.go:16`.
- Provider fields and excluded key: `Voxt/internal/settings/providers.go:17-28,39-43`.
- Keychain account naming, kind included: `Voxt/internal/providers/providers.go:35-37`.
- Keychain service, access boundary and background-call requirement: `Voxt/internal/secrets/secrets.go:1-19,34-49`.
- Key retrieval and saving through standard input: `Voxt/internal/secrets/secrets.go:85-117`.
- Save order and setup update: `Voxt/remote_dialog_controller.go:229-274`.
- Session-time key retrieval: `Voxt/remote_link.go:189-200`.

## Step 4 · Which setups are ready

> **In one line:** Before a setup can be used, Voxt checks it for a missing endpoint, model, key or allowed address; only setups with nothing missing are offered.

### On the stage

- The picture builds in order: three saved setups arrive by name, then each shows its address, model and key lines, then a status appears, and finally the counts `3 saved · 2 ready · 1 missing a key`.
- `demo` is a constructed external setup. It has an address and a model but no saved key, and its service requires one, so it is not ready.
- `ollama` is a constructed local setup. It has no key, but its preset is key-optional, so it is ready without one.
- `office` is a constructed external setup with a saved key, so it is ready.
- Red marks the one blocked setup. Red here means “missing”, not “error” or “secret”; the key itself stays neutral in this step.
- `Ready()` keeps the ready setups and lists them in the presets' own order, not the order they were saved.

### What Missing() checks, in order

`Missing(p, hasKey)` returns the first thing a setup lacks, or `""` when it is ready:

1. **endpoint** — the preset has a base URL, or the setup saved one. Otherwise `MissingEndpoint`.
2. **model** — the setup's model, or the preset's default, is non-empty. Otherwise `MissingModel`.
3. **key** — a key is saved, or the preset is `keyOptional`. Otherwise `MissingKey`.
4. **address** — the address resolves to an allowed URL form. Otherwise `MissingAddress`.

`Ready(s, hasKey)` walks the presets in their order and keeps each setup whose `Missing` is `""`. The order on the stage is preset order, so the local `ollama` setup can appear before an external one even if it was saved later.

### The numbers on the stage

| Quantity | Where it comes from | Result |
|---|---|---:|
| Saved setups shown | Three constructed cards | 3 |
| Ready setups | `demo` blocked, `ollama` and `office` pass | 2 |
| Missing a key | `demo` only | 1 |

The count is about this constructed drawing. Voxt can save more setups, and a setup can also be blocked by a missing endpoint, model or disallowed address, which this small set does not show.

### Scope

This step covers the language-model list. The speech-recognition list has the same readiness idea (`SpeechReady`) and the same `asr.<id>` account from Step 3, but that list belongs to the speech-recognition chapters. The signed-in ChatGPT route has its own readiness rules and is outside this step.

### Next

Only a ready setup gets used. Next, put the text and model into the request body.

### Sources

Public baseline: `sglang-omni@14046fc02c5268df8b7d4a9a3094b15e1150060e`; paths are relative to that repository.

- `Missing` checks and the four missing kinds: `Voxt/internal/providers/providers.go:120-143`.
- `Ready` filters setups in preset order: `Voxt/internal/providers/providers.go:145-157`.
- Account naming used by both lists: `Voxt/internal/providers/providers.go:35-37`.
- Speech-recognition readiness via the same idea: `Voxt/internal/providers/speech.go:137`.
- Key-optional presets (`ollama`, `omlx`): `Voxt/internal/llm/presets.json:6-7`.
- Required-key check before transport: `Voxt/internal/llm/openai.go:187-190`.

## Step 5 · Text and model in the body

> **In one line:** The request body names the model and carries the text inside its message list.

### On the stage

- The picture builds in order: the two source cards and an empty body, then the model name enters as the `model` field, then the text enters as the `messages` field, and the no-key line appears last.
- The neutral model card and blue text card repeat Step 1's values. Their arrows point to the fields that receive them.
- The body is the request's main content. `model` contains `demo-model`; `messages` contains “Good morning.” within an abbreviated message list.
- The orange line excludes the API key from this body. The next step shows its separate location.
- The brackets and ellipses mark a constructed, abbreviated body, not complete JSON. Generation and other request settings are omitted.

### Request construction

`partRequest` supplies an already assembled `llm.Request.Messages` list. This chapter does not assemble that list; chapter 6 covers the roles, instructions and cleanup inputs inside it.

For the ordinary OpenAI-compatible Chat Completions route, `chat` uses the request's model or falls back to the setup's default. `body` copies each message's `role` and `content`, and writes `model` and `messages` into a map. Other request settings can add fields to the same map.

`send` serializes that map as JSON, uses HTTP `POST`, and sets `Content-Type: application/json`. The destination is the resolved base address plus `/chat/completions`. The API key is not part of this map.

### Scope

The picture follows Chat Completions only. Voxt's Responses API converts the body differently, and its signed-in route has additional rules. Those alternatives and all generation fields are outside this step.

### Next

The text and model now have their body fields. Next, attach the Keychain key without putting it in the message content.

### Sources

Public baseline: `sglang-omni@14046fc02c5268df8b7d4a9a3094b15e1150060e`; paths are relative to that repository.

- Assembled messages supplied to the backend: `Voxt/internal/session/headstart.go:349-352`.
- Message roles and content, model fallback and body fields: `Voxt/internal/llm/openai.go:73-85,103-104,177-211`.
- Chat Completions path selection: `Voxt/internal/llm/responses.go:33-39`.
- JSON serialization, POST and content type: `Voxt/internal/llm/openai_http.go:22-50`.
- The key's separate header: `Voxt/internal/llm/openai_http.go:51-65`.

## Step 6 · The key enters the header

> **In one line:** Voxt puts the complete key after `Bearer` in the `Authorization` header, outside the request body.

### On the stage

- The picture builds in order: the Keychain item and a request whose body is already finished, then the `Authorization` label, the word `Bearer`, and finally the key flying from the Keychain into the header. The body never holds a key in any phase.
- The left card repeats Step 3's constructed Keychain item, `llm.demo`. Voxt reads the complete key from this item when it opens the language-model connection.
- `Authorization` is the header's name. `Bearer` identifies the authentication scheme. One space separates `Bearer` from the key.
- The teaching display masks the key. The real header value contains the complete key, not the ellipsis or a shortened key.
- The same request also has the body from Step 5. Its model and messages remain separate from this header. Both parts go to the one selected address from Step 2.

### Header construction and empty keys

Voxt constructs the value as `"Bearer " + token` and sets it with `req.Header.Set`. The saved key does not include the word `Bearer` or the separating space.

An empty key produces no `Authorization` header. A preset that requires a key rejects the request before transport (the same `MissingKey` check as Step 4). A preset with an optional key can send the request without this header. Signed-in token routes have extra rules outside this chapter.

### Transport and error boundaries

Keychain storage does not keep the key on this Mac after Voxt sends a request to an external service. The selected service receives the header, and the request's text travels in the body.

Voxt's public setup guide permits HTTP for API-key services but warns that HTTP sends the API key and text without encryption. Use HTTPS for an external service. Header placement and error redaction do not make HTTP confidential.

A server can quote a key in its error response. `Chat` calls `scrub`, which replaces known secrets in structured error parameters with `[key]`. This limits what the session history retains when Voxt records that error.

### Next

The request is complete. Next, see what Voxt does when the server rejects one field of it.

### Sources

Public baseline: `sglang-omni@14046fc02c5268df8b7d4a9a3094b15e1150060e`; paths are relative to that repository.

- Session-time key retrieval: `Voxt/remote_link.go:189-200`.
- Required and optional keys before transport: `Voxt/internal/llm/openai.go:177-190`.
- `Bearer` prefix, empty-key behavior and header placement: `Voxt/internal/llm/openai_http.go:22-25,51-66`.
- HTTP plaintext warning: `docs/get_started/voxt-tutorials/en/byok.md:17-19`; Chinese: `docs/get_started/voxt-tutorials/byok.md:17-19`.
- Error scrubbing: `Voxt/internal/llm/openai.go:154-174`; rejection, malformed-body and stream cases: `Voxt/internal/llm/openai_test.go:241-269`.

## Step 7 · Drop a rejected field and resend

> **In one line:** When a server rejects one request field with code 400, Voxt removes that field, rebuilds the body and sends once more, at most three fields.

### On the stage

- The picture builds in order: the request body with `model`, `messages`, `stream_options` and `temperature` appears beside an empty server box; the first send gets a `400` that names `stream_options`; that row is struck out and marked dropped; a second send gets `200`; the three-field limit appears.
- The red `400` is the server's refusal. Red here means “rejected”, not “secret”.
- `stream_options` is the one field shown being dropped. The same rule can drop `temperature`/`top_p`, the preset's extra body, or an optional image, one at a time.
- The two arrows are two sends of the same request, not two different requests. The second send carries the body without the dropped field.

### The relax loop

After `send`, if the error is a `CodeBadRequest`, Voxt looks at the error detail and drops one thing, once each, up to three times:

1. `stream_options` — when streaming requested usage and the server does not accept that option.
2. `temperature` / `top_p` — a reasoning model that only allows its default.
3. the preset's `ExtraBody` (for example a thinking switch) — a model that cannot turn it off.
4. optional images — a model that takes no images.

Then it rebuilds the body and sends again. If the detail names none of these, or the fourth kind is not droppable, the loop stops and the error surfaces. Usage after dropping `stream_options` is estimated instead of read from the server.

### The numbers on the stage

| Quantity | Where it comes from | Result |
|---|---|---:|
| Fields this constructed request drops | `stream_options` only | 1 |
| Relax attempts allowed | `for range 3` | 3 |

The `3` is the loop's cap across all four kinds, not three attempts per kind. This drawing shows the one-field case; other requests may drop a different field.

### Next

The server now accepts the request. Next, see how the reply arrives in pieces.

### Sources

Public baseline: `sglang-omni@14046fc02c5268df8b7d4a9a3094b15e1150060e`; paths are relative to that repository.

- The relax loop, its four cases and the cap: `Voxt/internal/llm/openai.go:212-237`.
- The `CodeBadRequest` check before relaxing: `Voxt/internal/llm/openai.go:216-221`.
- Body rebuild between sends: `Voxt/internal/llm/openai.go:235-236`.
- `ExtraBody` and thinking mentions: `Voxt/internal/llm/openai.go:333-343`.

## Step 8 · The reply arrives as a stream

> **In one line:** A streamed reply arrives as small `data` events that build the text, a final `[DONE]` closes it, and a stream that stops before `[DONE]` is a truncated, retried error.

### On the stage

- The picture builds in order: the event rows arrive one at a time, each `data` row carries a text delta, the text box on the right grows to `Hello there` and then `Hello there.`; the closing row first shows a broken connection with `TRUNCATED · retried`, then returns as the `[DONE]` row with `COMPLETE`.
- The blue text box repeats the chapter's meaning: blue is text content. Each delta appends to the same text.
- `[DONE]` is the service's “this reply is finished” marker. `COMPLETE` means the stream reached it.
- The broken row is the comparison: the same stream, but the connection closes before `[DONE]` and no finish reason was sent.

### Reading the stream

`readSSE` splits the body into Server-Sent Events and calls `readStream` with each event's `data`. The first `data: [DONE]` sets `done` and stops reading. Every other `data` is JSON: its `choices[].delta.content` is appended to the text and passed to `OnDelta`, so the app can show words as they arrive.

When the stream ends without `[DONE]` and without a finish reason, `readStream` returns a `CodeNetwork` error with detail `stream ended early` and marks it retryable. That is the `TRUNCATED` state: the text is incomplete, so Voxt does not treat it as a finished answer. A stream that ends with `[DONE]`, or with a finish reason, is complete.

### The numbers on the stage

| Quantity | Where it comes from | Result |
|---|---|---|
| Text | Three deltas joined in order | `Hello there.` |
| Normal end | `data: [DONE]` | complete |
| Early end | no `[DONE]`, no finish reason | truncated · retried |

The deltas here are constructed. The rule is that the text is the ordered join of the deltas received before the stream ends, and only `[DONE]` or a finish reason makes the join complete.

### Scope

This step shows the Chat Completions stream. The Responses API streams a different event shape, and the signed-in route has its own stream rules; both are outside this step. Non-streaming requests read one whole body instead and do not use `[DONE]`.

### Next: Chapter 6

The connection now has its destination, body, authorization, a retry for rejected fields, and a way to read the reply. This chapter leaves the inside of `messages` assembled but unexplained. Chapter 6, **The text workshop**, explains the roles, instructions, cleanup inputs and output conventions inside that list.

### Sources

Public baseline: `sglang-omni@14046fc02c5268df8b7d4a9a3094b15e1150060e`; paths are relative to that repository.

- Streaming entry point and request path: `Voxt/internal/llm/openai.go:387-395`.
- `[DONE]` stops the read; deltas append to the text: `Voxt/internal/llm/openai.go:395-418`.
- Early end without `[DONE]` or a finish reason: `Voxt/internal/llm/openai.go:432-444`.
- SSE framing and `data` extraction: `Voxt/internal/llm/openai_http.go:307-345`.
- Streaming choice (`req.OnDelta != nil`) and the signed-in always-stream path: `Voxt/internal/llm/openai.go:196-200`.
- Message assembly for Chapter 6: `Voxt/internal/session/headstart.go:349-352`.
