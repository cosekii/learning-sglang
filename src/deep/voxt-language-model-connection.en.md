## Step 1 · Three things to account for

> **In one line:** This constructed request sends prepared text, one model name and one API key to the service selected by its address.

### On the stage

- The picture builds in order: the empty service box appears first, then the three cards arrive one at a time, and the arrows and the `1 + 1 + 1` count appear last.
- The blue card holds Chapter 4 Step 9's raw text, “Good morning.” Blue means text content throughout this chapter.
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

Public baseline: <code>sglang-omni@<wbr>14046fc02c5268df8b7d<wbr>4a9a3094b15e1150060e</code>; paths are relative to that repository.

- Session messages passed to the language model: <code>Voxt/<wbr>internal/<wbr>session/<wbr>headstart.go:349-352</code>.
- Model and messages in the request body: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:73-85,<wbr>103-104</code>.
- Request destination and authorization header: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:177-211</code>; <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_http.go:22-25,<wbr>38-66</code>.
- Key retrieval when a session opens a provider: <code>Voxt/<wbr>remote_link.go:189-200</code>.
- Key-optional presets, including custom and local services: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>presets.json:6-7,<wbr>14,<wbr>20</code>.

## Step 2 · The address picks the destination

> **In one line:** Changing only the request address can keep the same three parts on this Mac or send them to another computer.

### On the stage

- The picture builds in order: the top card, then both address panels with their hosts, then each panel's destination result, then the same top card turns blue, writes its chosen address `api.example.com` and points at panel B, and finally the `2 · 1` count.
- The top card repeats Step 1's text, model name and key. Only the address changes in the two panels.
- A host is the computer named in an address. The panels show only host portions so this step can focus on the destination.
- Address A shows `127.0.0.1`, a loopback address: it refers to this same machine. The public Ollama preset is `http://localhost:11434/v1`, also a local address. This constructed panel uses `127.0.0.1` and omits the scheme, port and path.
- Address B shows `api.example.com`, a constructed host on another computer. Both services are assumed reachable.
- The two panels are alternatives. One setup selects one address, so the request has one destination; Voxt does not send both copies.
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

Public baseline: <code>sglang-omni@<wbr>14046fc02c5268df8b7d<wbr>4a9a3094b15e1150060e</code>; paths are relative to that repository.

- Address resolution and allowed URL forms: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>presets.go:92-138</code>.
- Loopback, private-network and local-name classification without DNS lookup: <code>Voxt/<wbr>internal/<wbr>providers/<wbr>providers.go:92-117</code>.
- The resolved address used for the chat request: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:177-211</code>.
- The HTTP request sent to that URL: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_http.go:22-38,<wbr>63-71</code>.
- Ollama's public local preset and optional key: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>presets.json:6</code>.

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

Public baseline: <code>sglang-omni@<wbr>14046fc02c5268df8b7d<wbr>4a9a3094b15e1150060e</code>; paths are relative to that repository.

- Settings document and storage boundary: <code>Voxt/<wbr>internal/<wbr>settings/<wbr>settings.go:1-5</code>; <code>Voxt/<wbr>internal/<wbr>settings/<wbr>service.go:16</code>.
- Provider fields and excluded key: <code>Voxt/<wbr>internal/<wbr>settings/<wbr>providers.go:17-28,<wbr>39-43</code>.
- Keychain account naming, kind included: <code>Voxt/<wbr>internal/<wbr>providers/<wbr>providers.go:35-37</code>.
- Keychain service, access boundary and background-call requirement: <code>Voxt/<wbr>internal/<wbr>secrets/<wbr>secrets.go:1-19,<wbr>34-49</code>.
- Key retrieval and saving through standard input: <code>Voxt/<wbr>internal/<wbr>secrets/<wbr>secrets.go:85-117</code>.
- Save order and setup update: <code>Voxt/<wbr>remote_dialog_controller.go:229-274</code>.
- Session-time key retrieval: <code>Voxt/<wbr>remote_link.go:189-200</code>.

## Step 4 · Which setups are ready

> **In one line:** Before a setup can be used, Voxt checks it for a missing endpoint, model, key or allowed address; only setups whose `Missing` result is empty are offered.

### On the stage

- The picture builds in order: three saved setups named `openai`, `ollama` and `deepseek` arrive, then each shows its address, model and key lines, then its `Missing()` result, then a `Ready()` line listing `ollama` then `deepseek`, and finally the count `3 saved · 2 ready`.
- `openai` is a real preset with a base URL and default model, but no key is saved and its service requires one, so `Missing(openai, false)` is `key` and it is not ready.
- `ollama` is a real preset with a base URL and model and `keyOptional: true`, so `Missing(ollama, false)` is `""` and it is ready with no key.
- `deepseek` is a real preset with a saved key and model `deepseek-v4-pro`, so `Missing(deepseek, true)` is `""` and it is ready.
- Red marks the one blocked setup and its `key` result. Red here means “missing”, not “error” or “secret”; the key itself stays neutral.
- The `Ready()` line keeps the ready setups in preset order. Among these three the preset order is `openai`, `ollama`, `deepseek`, so `Ready()` returns `ollama` then `deepseek` and leaves `openai` out.

### What Missing() checks, in order

`Missing(p, hasKey)` returns the first thing a setup lacks, or `""` when it is ready:

1. **endpoint** — the preset is known and has a base URL, or the setup saved one. An unknown ID falls here too (`!ok`), not under the key check. Otherwise `MissingEndpoint`.
2. **model** — the setup's model, or the preset's default, is non-empty. Otherwise `MissingModel`.
3. **key** — a key is saved, or the preset has `keyOptional`. Otherwise `MissingKey`.
4. **address** — the address resolves to an allowed URL form. Otherwise `MissingAddress`.

`Ready(s, hasKey)` walks `llm.Presets()` in the presets' own order and keeps each setup whose `Missing` is `""`. It never returns a setup whose ID is not a preset.

### The numbers on the stage

| Quantity | Where it comes from | Result |
|---|---|---:|
| Saved setups shown | Three real presets | 3 |
| `Missing = "key"` | `openai`, no saved key, needs one | 1 |
| `Missing = ""` | `ollama` (keyless) and `deepseek` (key saved) | 2 |
| `Ready()` output | `ollama` then `deepseek`, preset order | 2 |

The count is about this constructed drawing. Voxt can save more setups, and a setup can also be blocked by a missing endpoint, an unknown ID, a missing model or a disallowed address, which this small set does not show.

### Scope

This step covers the language-model list. The speech-recognition list has the same readiness idea (`SpeechReady`) and the same `asr.<id>` account from Step 3, but that list belongs to the speech-recognition chapters. The signed-in ChatGPT route has its own readiness rules and is outside this step.

### Next

Only a setup whose `Missing` is empty gets used. Next, put the text and model into the request body.

### Sources

Public baseline: <code>sglang-omni@<wbr>14046fc02c5268df8b7d<wbr>4a9a3094b15e1150060e</code>; paths are relative to that repository.

- `Missing` checks and the four missing kinds: <code>Voxt/<wbr>internal/<wbr>providers/<wbr>providers.go:120-143</code>.
- `Ready` filters setups in preset order: <code>Voxt/<wbr>internal/<wbr>providers/<wbr>providers.go:145-157</code>.
- Account naming used by both lists: <code>Voxt/<wbr>internal/<wbr>providers/<wbr>providers.go:35-37</code>.
- Speech-recognition readiness via the same idea: <code>Voxt/<wbr>internal/<wbr>providers/<wbr>speech.go:137</code>.
- The rig test with these three kinds: <code>Voxt/<wbr>internal/<wbr>providers/<wbr>providers_test.go:23-37</code>.
- Key-optional presets (`ollama`, `omlx`): <code>Voxt/<wbr>internal/<wbr>llm/<wbr>presets.json:6-7</code>.
- Required-key check before transport: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:187-190</code>.

## Step 5 · Text and model in the body

> **In one line:** The request body names the model and carries the text inside its message list.

### On the stage

- The picture builds in order: the two source cards and an empty body, then the same model card moves into the body and becomes the `model` field, then the same text card moves in and becomes the `messages` field, and the no-key line appears last.
- The neutral model card and blue text card repeat Step 1's values. Each card keeps its identity as it moves; a dashed outline marks the place it left.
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

Public baseline: <code>sglang-omni@<wbr>14046fc02c5268df8b7d<wbr>4a9a3094b15e1150060e</code>; paths are relative to that repository.

- Assembled messages supplied to the backend: <code>Voxt/<wbr>internal/<wbr>session/<wbr>headstart.go:349-352</code>.
- Message roles and content, model fallback and body fields: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:73-85,<wbr>103-104,<wbr>177-211</code>.
- Chat Completions path selection: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>responses.go:33-39</code>.
- JSON serialization, POST and content type: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_http.go:22-50</code>.
- The key's separate header: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_http.go:51-65</code>.

## Step 6 · The key enters the header

> **In one line:** Voxt puts the complete key after `Bearer` in the `Authorization` header, outside the request body.

### On the stage

- The picture builds in order: the Keychain item and a request whose body is already finished, then the `Authorization` label, the word `Bearer`, and finally the same key leaves the Keychain card and lands after `Bearer` in the header while the item's title changes to `STILL SAVED` and a dashed slot marks where the key was. The body never holds a key in any phase.
- The left card repeats Step 3's constructed Keychain item, `llm.demo`. Voxt reads the complete key from this item when it opens the language-model connection, so the item keeps its copy.
- `Authorization` is the header's name. `Bearer` identifies the authentication scheme. One space separates `Bearer` from the key.
- The teaching display masks the key. The real header value contains the complete key, not the ellipsis or a shortened key.
- The same request also has the body from Step 5. Its model and messages remain separate from this header. Both parts go to the one selected address from Step 2.

### Header construction and empty keys

Voxt constructs the value as `"Bearer " + token` and sets it with `req.Header.Set`. The saved key does not include the word `Bearer` or the separating space.

An empty key produces no `Authorization` header. A preset that requires a key rejects the request before transport (the same `MissingKey` check as Step 4). A preset with an optional key can send the request without this header. Signed-in token routes have extra rules outside this chapter.

### Transport boundary

Keychain storage does not keep the key on this Mac after Voxt sends a request to an external service. The selected service receives the header, and the request's text travels in the body. Step 7 follows both parts along the network path, and Step 8 follows what happens when a server quotes the key in an error.

### Next

The request is complete. Next, see what the network path can read on the way to the service.

### Sources

Public baseline: <code>sglang-omni@<wbr>14046fc02c5268df8b7d<wbr>4a9a3094b15e1150060e</code>; paths are relative to that repository.

- Session-time key retrieval: <code>Voxt/<wbr>remote_link.go:189-200</code>.
- Required and optional keys before transport: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:177-190</code>.
- `Bearer` prefix, empty-key behavior and header placement: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_http.go:22-25,<wbr>51-66</code>.

## Step 7 · The network path can read a plain HTTP request

> **In one line:** HTTP sends the same key and text without encryption, so the network path can read both; HTTPS encrypts them on the path, and the service still reads the request.

### On the stage

- The picture builds in order: the same request card appears with `Authorization: Bearer sk-…1234` and `body: “Good morning.”`; then two panels appear, `http:// · NOT ENCRYPTED` on the left and `https:// · ENCRYPTED` on the right. In the HTTP panel, `ON THE PATH` and `network path can read:` appear, then `header: Bearer sk-…1234`, then `body: “Good morning.”`. In the HTTPS panel, `ON THE PATH` and `network path sees:` appear with `8f 3a 9c 71 …` and `encrypted · not readable`. Then both panels say `service gets it`, the count line reads `readable on the path: http:// 2 · https:// 0`, and the closing line says `EXTERNAL SERVICE: USE https://`.
- One request card sits above both panels, and the comparison changes only the scheme in the address: `http://` on the left and `https://` on the right. The card shows `Authorization: Bearer sk-…1234` and `body: “Good morning.”`; the model name is not drawn in this step, and the panels do not show a second copy of the request.
- `http:// · NOT ENCRYPTED` is drawn in red. Red here means exposed on the network path, not rejected or missing.
- `Authorization: Bearer sk-…1234` is the header from Step 6 and `body: “Good morning.”` is the abbreviated body from Step 5. On the HTTP path, the network between this Mac and the service can read both parts.
- `8f 3a 9c 71 …` stands for encrypted bytes on the HTTPS path. A network path between the two ends sees those bytes instead of the key and text. The service at the other end decrypts the connection and reads the same request.
- `readable on the path: http:// 2 · https:// 0` counts how many of the two request parts (header and body) are readable on the path. The real request uses the complete key; the stage masks it.

### Formula

$$
R(\text{scheme}) = \text{readable parts on the path}
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $R$ | Request parts a network path can read | This step's count line |
| $H$ | The `Authorization` header carrying the key | Step 6 |
| $B$ | The body carrying the text | Step 5 |
| $\text{scheme}$ | Address scheme, `http` or `https` | The two panels |

### The numbers on the stage

| Quantity | Calculation | Result |
|---|---|---:|
| Parts readable on an `http://` path | $H + B = 1 + 1$ | 2 |
| Parts readable on an `https://` path | Encrypted bytes on the path | 0 |

### Transport rules

Voxt's public setup guide permits HTTP for API-key services and warns: `HTTP sends the API key and text without encryption, so use it only on a network you trust.` Use HTTPS for an external service. The address parser also rejects URLs with a user or password; sign-in token routes require HTTPS off this Mac. This chapter's setup is an API-key service, so both `http://` and `https://` parse; the rule on the stage tells the reader which one to use off this Mac.

Header placement (Step 6) and error scrubbing (Step 8) do not encrypt the path. HTTPS protects the path between the two ends; the destination service still reads the key and text. Loopback `http://` stays on this Mac (Step 2); an external `http://` leaves it unencrypted.

### Next

HTTPS protects the path. Next, see what Voxt does when the server's error quotes the key.

### Sources

Public baseline: <code>sglang-omni@<wbr>14046fc02c5268df8b7d<wbr>4a9a3094b15e1150060e</code>; paths are relative to that repository.

- HTTP plaintext warning: <code>docs/<wbr>get_started/<wbr>voxt-tutorials/<wbr>en/<wbr>byok.md:18</code>; Chinese: <code>docs/<wbr>get_started/<wbr>voxt-tutorials/<wbr>byok.md:18</code>.
- Scheme rules and address checks: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>presets.go:103-138</code>; address tests, including remote HTTP allowed for API-key services and credentials rejected: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_test.go:272-300</code>.
- The request header and body sent to the address: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_http.go:22-66</code>.

## Step 8 · An error message replaces the key with [key]

> **In one line:** A server's error response can quote the key; Voxt replaces known secrets with `[key]` before clipping and before the error is saved in session history.

### On the stage

- The subtitle defines the status: `400 = the server will not take this request`. The picture builds in order: a `SERVER · 400 RESPONSE` panel appears with a constructed JSON body whose message quotes `sk-…1234`; an arrow appears with `key replaced before the 300-byte clip`; then an `ERROR RETURNED TO SESSION` panel appears with `code: llm.bad_request` and a `detail` whose key is now `[key]`. A line says `session history keeps this error · no key`, and a separate line says `also non-JSON error bodies and bad stream events`.
- The server's body is a structured error response: `{"error": {"message": "bad header: Authorization: Bearer sk-…1234"}}`. A server can quote whatever it received; one that echoes the header puts the key in its message.
- The arrow is the transformation: `hide(raw)` replaces every known secret in the raw response bytes with `[key]` before `errorDetail` extracts the message and `clip` cuts the detail to 300 bytes. `hide` runs before the clip because a key cut in half by the clip would no longer match the full secret that `scrub` looks for.
- `ERROR RETURNED TO SESSION` is the `*Error` returned by `Chat`; its `detail` parameter holds `bad header: Authorization: Bearer [key]`. `Chat` also calls `scrub(err)`, which walks every string value in `err.Params` and replaces known secrets with `[key]`.
- The last line names the other response shapes covered by the same `hide`: a non-JSON error body and a malformed stream event. The test `TestOpenAIErrorsHideKey` checks a structured 400, an HTML body and a bad stream event, with and without a long prefix that puts the key near the clip boundary.
- The key is masked in the teaching display; the real `hide` replaces the complete key (and any remembered tokens of length at least four).

### Formula

$$
\text{kept detail} = \text{clip}(\text{errorDetail}(\text{hide}(\text{raw})), 300)
$$

| Symbol | Meaning | Where it comes from |
|---|---|---|
| $\text{raw}$ | Server's 400 response body bytes | Constructed server panel |
| $\text{hide}$ | Replace every known secret with `[key]` before parsing or clipping | Source below |
| $\text{errorDetail}$ | Pull the message out of a structured error body | Source below |
| $\text{clip}(\cdot, 300)$ | Keep at most 300 bytes of detail for a bad request | Source below |
| $\text{kept detail}$ | `detail` stored in the returned error and session history | Right panel |

### The numbers on the stage

| Quantity | Where it comes from | Result |
|---|---|---:|
| Secrets in the kept detail | The key replaced with `[key]` | 0 |
| Detail byte cap | `clip(detail, 300)` for this 400 | 300 bytes |

The constructed message is short, so the 300-byte cap does not cut it. The cap still sets the order: hiding runs on raw bytes before the clip.

### Scrubbing rules

`scrub` applies to `*Error` values only; it loops over `e.Params` values, not the request body or arbitrary strings. It replaces the configured key when its length is at least 4 bytes and any seen sign-in token of length at least 4 bytes; shorter strings are skipped so ordinary words are not blanked. `hide` applies the same replacement to the raw response body before `errorDetail` and `clip`, which also covers non-JSON bodies and malformed stream events. On signed-in routes, a stale token is remembered so the second attempt's error is scrubbed too.

This does not make a plain HTTP path confidential (Step 7) and does not change what the server already received. It limits what the returned error and session history retain.

### Next

The error is clean. Next, see what Voxt does when the server rejects one field of the request.

### Sources

Public baseline: <code>sglang-omni@<wbr>14046fc02c5268df8b7d<wbr>4a9a3094b15e1150060e</code>; paths are relative to that repository.

- `Chat` returns `o.scrub(err)`; `scrub` replaces known secrets in `e.Params`: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:154-174</code>.
- `hide` blanks secrets before clipping: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_http.go:140-197</code>.
- Structured body extraction and 300-byte detail clip: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_http.go:198-240</code>; <code>Voxt/<wbr>internal/<wbr>llm/<wbr>errors.go:167-204,<wbr>213-222</code>.
- Non-JSON response and bad stream event also call `hide`: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:352-369,<wbr>387-410</code>.
- Rejection, malformed-body and stream test cases: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_test.go:241-270</code>.

## Step 9 · Drop a rejected field and resend

> **In one line:** When a server rejects a request field with code 400, Voxt removes what the error names, rebuilds the body and sends once more, at most three rounds.

### On the stage

- The picture builds in order: the request body with `model`, `messages`, `stream_options` and `temperature` appears beside an empty server box; the first send gets a `400` that names `stream_options`; that row is struck out and marked dropped; a second send gets `200`; the three-round limit appears.
- The red `400` is the server's refusal. Red here means “rejected”, not “secret”.
- `stream_options` is the one field shown being dropped. A round can remove more than one field: rejecting `temperature` also removes `top_p`, and turning off the preset's extra body removes every field in that map at once.
- The two arrows are two sends of the same request, not two different requests. The second send carries the body without the dropped field.

### The relax loop

After `send`, if the error is a `CodeBadRequest`, Voxt looks at the error detail and drops one *thing* per round, up to three rounds:

1. `stream_options` — when streaming requested usage and the server does not accept that option.
2. `temperature` / `top_p` — a reasoning model that only allows its default; this round removes both fields together.
3. the preset's `ExtraBody` (for example a thinking switch) — a model that cannot turn it off; this round removes the whole map, however many fields it holds.
4. optional images — a model that takes no images; this round removes every image, not one.

Then it rebuilds the body and sends again. If the detail names none of these, or the fourth kind is not droppable, the loop stops and the error surfaces. When `temperature` is dropped, `top_p` goes with it; usage after dropping `stream_options` is estimated instead of read from the server.

### The numbers on the stage

| Quantity | Where it comes from | Result |
|---|---|---:|
| Fields this constructed request drops | `stream_options` in one round | 1 |
| Relax rounds allowed | `for range 3` | 3 |

The `3` caps *rounds*, not fields. One round can remove several fields (both `temperature` and `top_p`, or every key in `ExtraBody`), so the number of dropped fields can exceed three. This drawing shows the one-field case.

### Next

The server now accepts the request. Next, see how the reply arrives in pieces.

### Sources

Public baseline: <code>sglang-omni@<wbr>14046fc02c5268df8b7d<wbr>4a9a3094b15e1150060e</code>; paths are relative to that repository.

- The relax loop, its four cases and the round cap: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:212-237</code>.
- Dropping `temperature` and `top_p` together: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:203-207,<wbr>226-227</code>.
- Body rebuild between sends: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:235-236</code>.
- `ExtraBody` and thinking mentions: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:333-343</code>.

## Step 10 · The reply arrives as a stream

> **In one line:** A streamed reply arrives as small data events that build the text; a `[DONE]` marker or a finish reason closes it, and a stream that ends with neither fails once text was already sent.

### On the stage

- The picture builds in order: three text values arrive one row at a time, each read from `choices[0].delta.content`, and the text box grows to `Hello there` then `Hello there.`. A `[DONE]` row then appears with `COMPLETE`. A separate early-close case, labelled `IF IT ENDS EARLY`, shows a connection closed with neither `[DONE]` nor a finish reason, `FAILED · CodeNetwork`, and `text already sent → not retried`.
- The rows on the left are an abbreviated view: each text row shows the value the parser reads from `choices[0].delta.content`. The last row is the raw `[DONE]` data, not a content value. The full payload is `{"choices":[{"delta":{"content":"Hel"}}]}`.
- Blue is text content, as everywhere in this chapter. `[DONE]` is drawn in the neutral colour because it is a marker, not text.
- `COMPLETE` accepts either ending: `[DONE]` or a non-empty `finish_reason`. The comparison row is the only failure case: the stream ends with neither.

### Reading the stream

`readSSE` splits the body into Server-Sent Events and calls `readStream` with each event's `data`. The first `data: [DONE]` sets `done` and stops reading; the text before it is complete even if no finish reason arrived. Every other `data` is JSON: `readStream` appends each `choices[].delta.content` to the text and passes it to `OnDelta`, and a `choices[].finish_reason` sets the response's finish reason.

At the end, `readStream` returns a `CodeNetwork` error with detail `stream ended early` only when the stream ended without `[DONE]` **and** without a finish reason. A finish reason alone is a complete end, so `[DONE]` is not required.

### Retry after output

`CodeNetwork` is marked retryable, but `Client.Chat` retries an attempt only while no text has been emitted; it stops retrying once output was streamed. To retry after output, the caller must set `RetryPrivateStream` to a function that atomically discards the private output and confirms it was never exposed. The default (nil) never retries streamed text, and `TestOpenAIStreamTruncated` sends one request and fails after a delta. In this chapter the text is already on screen, so the comparison says `not retried`. The live clean-up (`livepolish.go`) is the caller that may retry by discarding private output; that private path is outside this step.

### The numbers on the stage

| Quantity | Where it comes from | Result |
|---|---|---|
| Text | Three `delta.content` values joined in order | `Hello there.` |
| Complete end | `[DONE]` or a non-empty finish reason | complete |
| Failed end | neither, after text was sent | `CodeNetwork` · not retried |

The deltas here are constructed. The rule is that the text is the ordered join of `choices[].delta.content` before the end, and the end is `[DONE]` or a finish reason.

### Scope

This step shows the Chat Completions stream. The Responses API streams a different event shape, and the signed-in route has its own stream rules; both are outside this step. Non-streaming requests read one whole body and do not use `[DONE]`.

### Next: Chapter 6

The connection now has its destination, body, authorization, the network path, error scrubbing, a retry for rejected fields, and a way to read the reply. This chapter leaves the inside of `messages` assembled but unexplained. Chapter 6, **The text workshop**, starts with the three tasks a recognized result can enter; Step 2 then fills the `messages` list with stable instructions, this run's input and the output convention.

### Sources

Public baseline: <code>sglang-omni@<wbr>14046fc02c5268df8b7d<wbr>4a9a3094b15e1150060e</code>; paths are relative to that repository.

- Streaming entry point and request path: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:387-395</code>.
- `[DONE]` stops the read; deltas append to the text: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:395-420</code>.
- A finish reason sets the finish reason, so it also ends: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:421-423</code>.
- Early end only without `[DONE]` and without a finish reason: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai.go:437-441</code>.
- SSE framing and `data` extraction: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_http.go:307-345</code>.
- One request after streamed text, no retry: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_test.go:207-215</code>.
- Client retry stops after output unless `RetryPrivateStream` authorizes: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>client.go:105-106,<wbr>205-210</code>; the field's contract: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>llm.go:79-82</code>.
- The private-discard caller: <code>Voxt/<wbr>internal/<wbr>session/<wbr>livepolish.go:402-410</code>.
- Valid stream payloads with `choices[].delta.content`: <code>Voxt/<wbr>internal/<wbr>llm/<wbr>openai_test.go:151-155</code>.
