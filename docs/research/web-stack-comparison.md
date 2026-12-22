# Comparing stacks for the web version

Research for [#3](https://github.com/fabriciolelis/tic-tac-toe/issues/3), part of the map [#2](https://github.com/fabriciolelis/tic-tac-toe/issues/2).
All sources were read on **2026-12-22**. Free tiers change often, so check them again before deciding.
This file sets out facts only. The choice belongs to the stack ticket.

## What the web version needs, whatever the stack

- **Local match**: two players take turns in one browser. This needs no server at runtime, only static hosting for the page and the game rules running in the browser.
- **Online match**: two browsers join one room through a shareable link, with no accounts. This needs:
  1. a channel that pushes each move to the other browser (WebSocket or a hosted realtime service),
  2. a room identifier carried in the URL that routes both browsers to the same room state,
  3. a decision on authority: either a server checks each move, or the clients trust each other.

## Starting point: today's code (master)

Measured in `src/`: 530 lines of Java in 11 files, with no build tool and no tests.

- **Game rules** live in `Tabuleiro` (a 3x3 `String[][]` that uses `"-1"` for X and `"0"` for O, plus the win checks `verificaLinhas`/`verificaColuna`/`verificaDiagonal`), `Partida` (`possoJogar`, `ganhou`, `terminou`) and `JogadorHumano.jogar` (maps positions 1 to 9 onto the matrix). Together that is about 230 lines.
- **Rules and console I/O are mixed together.** `Partida.verificaPosicaoValida` and `verificaVencedor` call `System.out.println`, and `Tabuleiro.imprimeTabuleiro` prints straight to the console.
- **Draws are detected by turn counters in each mode**, not by the board: `vez < 10` in `PartidaLocal`, `vez == 5` in `PartidaServidor` and `vez > 4` in `PartidaCliente`.
- **Online mode today** is `PartidaServidor`/`PartidaCliente` over `ServerSocket` port 1234, with the client hard-coded to `127.0.0.1`. The two sides send each other the whole board as a string (`mostraTabuleiro`/`atualizarTabuleiro`). The server overwrites its own board with whatever the client sends and never checks the client's move against the rules.
- `PartidaLocal`, `PartidaServidor` and `PartidaCliente` are console loops built on `Scanner(System.in)`. None of the three fits a request/event model as written.

## Option (a): Java backend (Javalin or Spring Boot) plus a light browser front end

**What online play needs**
- A WebSocket endpoint with the room in the path. Javalin 7 declares endpoints as `config.routes.ws("/websocket/{path}", ws -> { ws.onConnect(...); ws.onMessage(...); ws.onClose(...); })` and reads the room with `ctx.pathParam()`. It has no built-in broadcast, so the app keeps each room's connections itself. Different connections are handled in parallel, so shared room state must be thread-safe. ([Javalin docs](https://javalin.io/documentation#websockets))
- Javalin 7.3.0 is current and requires **Java 17+** and Jetty 12. Static files (the front end) are served with `config.staticFiles.add(...)`, from the classpath or from disk. ([Javalin docs](https://javalin.io/documentation#websockets))
- In Spring, the equivalent is a `TextWebSocketHandler` registered with `@EnableWebSocket` and `registry.addHandler(handler, "/path")`. ([Spring Framework WebSocket reference](https://docs.spring.io/spring-framework/reference/web/websocket/server.html))
- The front end is HTML, CSS and JS that opens a `WebSocket`. Local mode needs the rules in the browser as well. With Java rules on the server only, local mode either goes through the server or the rules get a second copy in JS.
- Authority: the server can check every move with the Java rules.

**Free hosting for a long-running JVM process**
- **Render, Free web service**: 512 MB RAM ([pricing](https://render.com/pricing)). Java has no native runtime, so it deploys through Docker ([language support](https://render.com/docs/language-support)). The service spins down after **15 minutes** with no inbound traffic and takes **about one minute** to spin back up. Messages on an open WebSocket count as traffic. Each workspace gets 750 free instance hours a month, with no persistent disk and a single instance ([free docs](https://render.com/docs/free)). The Hobby workspace includes 5 GB of outbound bandwidth a month ([pricing](https://render.com/pricing)).
- **Fly.io, Free plan**: $1 of credit without a card, or $5 of usage a month once a card is added. Up to 3 Machines. The smallest Machine (shared-cpu-1x, 256 MB) costs $2.19 for 30 days of continuous running ([pricing](https://docs.fly.io/about/pricing)). 256 MB for a JVM is tight. That is an inference, not something the page states.
- **Google Cloud Run**: the free tier per billing account per month is 240,000 vCPU-seconds and 450,000 GiB-seconds (instance-based billing), plus 1 GiB of egress within North America ([pricing](https://cloud.google.com/run/pricing)). An open WebSocket keeps the instance active and billed under instance-based billing. The request timeout caps a connection at **60 minutes at most** (5 minutes by default). State has to be shared across instances through external storage such as Redis or Firestore, because affinity is best effort ([Cloud Run WebSockets](https://docs.cloud.google.com/run/docs/triggering/websockets)). A billing account is needed. I infer this from "per billing account"; I did not verify the signup flow.
- **Koyeb**: the pricing page lists no free compute instance today, only free Postgres ([pricing](https://www.koyeb.com/pricing)).

**Effort from today's code**
- Add a build tool (Maven or Gradle), a dependency on Javalin or Spring Boot, a Dockerfile, a room registry, a JSON message protocol and a JS front end.
- Rework the rules to remove the `System.out` calls and move draw detection onto the board. Replace the three console loops with event handlers.

**How much existing Java survives**
- The rule logic in `Tabuleiro`/`Partida`/`JogadorHumano.jogar` (about 230 lines) can survive in Java after refactoring. The win checks work as they are once printing is removed.
- The console loops (`PartidaLocal`/`PartidaServidor`/`PartidaCliente`) and the socket code have no place in an HTTP/WebSocket server and would be replaced.
- Of all three options, this is the only one where any Java survives.

## Option (b): TypeScript end to end (Node server, rules shared by client and server)

**What online play needs**
- A Node WebSocket server. With `ws`, that means `new WebSocketServer({ port })`, `wss.on('connection', ...)`, `ws.on('message', ...)`, and broadcasting by looping over `wss.clients` ([ws README](https://github.com/websockets/ws)). Room routing (room id in the URL to the set of connections) is code the app writes.
- One TS rules module, imported by the browser for local mode and by the server to check online moves.
- Authority: the server checks moves with the same module the client uses.

**Free hosting**
- **Render, Free web service**: Node is a native runtime, so no Docker is needed ([language support](https://render.com/docs/language-support)). The spin-down, wake-up, hours and bandwidth limits are the same as in (a) ([free docs](https://render.com/docs/free), [pricing](https://render.com/pricing)).
- **Fly.io / Cloud Run**: same terms as in (a). A Node process needs less memory than a JVM, which matters on a 256 MB Machine. That is an inference.
- **Cloudflare Workers with Durable Objects (through PartyServer)**: a TS server that runs on Cloudflare's own platform rather than a Node process. Durable Objects are on the **Workers Free plan** with the SQLite backend: 100,000 requests a day, 13,000 GB-s of duration a day and 5 GB stored, reset at 00:00 UTC. A WebSocket connect counts as one request, incoming messages are billed 20:1, outgoing messages are free, and hibernating objects accrue no duration ([DO pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)). Workers Free allows 100,000 requests a day, with 10 ms of CPU per invocation, and static assets are free and unlimited ([Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)). PartyServer routes `/parties/:server/:room` to a Durable Object named after the room ([migration guide](https://docs.partykit.io/guides/migrate-to-partyserver/)). This sits between (b) and (c): the server code is ours, but there is no process to keep running.
- Static hosting for the front end alone: GitHub Pages allows a 1 GB site and has a soft limit of 100 GB of bandwidth a month ([GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)). On Workers, static assets are also free ([Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)).

**Effort from today's code**
- Port the rules to TS (a small surface: a 9-cell board, three win checks, a draw check), set up a TS toolchain (package.json, bundler, test runner), write the WebSocket server with rooms, and build the front end.
- The port can drop the string-matrix and turn-counter quirks listed above.

**How much existing Java survives**
- None as code. The Java rules serve as a behavioural reference for the port. The pt-BR messages ("Deu velha!!!" and others) can be carried over as UI copy.

## Option (c): client only, plus a hosted realtime service

**What online play needs**
- The browser holds the rules and the state. The service relays moves or stores room state. The room id becomes a channel name or a database path.
- Authority: without a server of our own, the clients trust each other. The exceptions are rules in the service's security layer, or a server-side function.

**Services**
- **Firebase Realtime Database, Spark (no-cost)**: 100 simultaneous connections, 1 GB stored, 10 GB downloaded a month ([pricing](https://firebase.google.com/pricing)). A connection is one browser tab ([limits](https://firebase.google.com/docs/database/usage/limits)). Security Rules can check writes with `auth.uid` and `newData` in `.validate`/`.write` ([security](https://firebase.google.com/docs/database/security)). Checking that a cell is empty or that it is a player's turn would have to be written in the rules language, and I did not verify how practical that is. Anonymous sign-in (`signInAnonymously`) gives each browser a uid without an account. Firebase rate-limits anonymous sign-ups from one IP ([anonymous auth](https://firebase.google.com/docs/auth/web/anonymous-auth)). Firebase Hosting on Spark gives 10 GB of storage and 360 MB of transfer a day ([pricing](https://firebase.google.com/pricing)). Firestore on Spark allows 50K reads and 20K writes a day ([pricing](https://firebase.google.com/pricing)).
- **Supabase Realtime, Free plan**: 200 concurrent connections, 2 million messages a month, 2 active projects, 5 GB of egress, and **projects pause after 1 week of inactivity** ([pricing](https://supabase.com/pricing)). There is also a limit of 100 messages per second and a 256 KB broadcast payload ([Realtime limits](https://supabase.com/docs/guides/realtime/limits)). Browsers use `supabase.channel('room')`, `.on('broadcast', ...)` and `.send(...)`. On public channels anyone can subscribe without authentication. RLS on `realtime.messages` controls who joins or reads a private channel, not what a message contains. To check moves, the app sends from its own server (`httpSend`/REST) or from a database trigger (`realtime.send()`) ([Broadcast](https://supabase.com/docs/guides/realtime/broadcast)).
- **PartyKit (hosted)**: **the hosted platform is shutting down. Deploys stopped on 16 October 2026 and the platform shut down on 23 October 2026** ([PartyKit docs](https://docs.partykit.io/)). Cloudflare acquired PartyKit in April 2024 ([Cloudflare blog](https://blog.cloudflare.com/cloudflare-acquires-partykit)). The successor is PartyServer on your own Cloudflare account, covered under (b), since there you write the server code yourself.

**Effort from today's code**
- Port the rules to JS/TS for the browser, add the service's SDK and project setup (keys, rules or RLS), map rooms to channels or paths, and build the front end. No server is written or deployed.

**How much existing Java survives**
- None. The Java rules serve as a reference only, as in (b).

## Side by side

| | (a) Java + light front end | (b) TypeScript end to end | (c) Client + hosted realtime |
|---|---|---|---|
| Server of our own | JVM process with WebSocket | Node process, or a Worker with a Durable Object | None |
| Move checking | Server (Java rules) | Server (shared TS rules) | Clients trust each other, unless service rules or a trigger check moves |
| Rules in the browser for local mode | Need a JS copy, or go through the server | Same module as the server | Yes, the only copy |
| Free hosting example and catch | Render via Docker: 15 min spin-down, ~1 min wake-up, 512 MB | Render native Node (same spin-down), or CF Workers Free (100k req/day, no process) | Firebase Spark (100 connections) or Supabase Free (200 connections, pauses after 1 week idle) |
| New tooling | Maven/Gradle, Docker, JS front end | npm/TS toolchain | npm/JS toolchain and service console setup |
| Java that survives | Rule logic (~230 lines) after refactoring | None (reference only) | None (reference only) |

## Could not verify

- The Fly.io page does not say whether the free credit applies to every new account or only to some. I also did not check how a JVM behaves on a 256 MB Machine.
- Render's free CPU allocation is not stated on the pricing page.
- I did not check how practical it is to enforce turn order and empty cells in Firebase RTDB rules.
- Whether Cloud Run's free tier needs a payment method on file. I infer that it does, from "per billing account".
- The Supabase docs do not state clearly whether a channel created with only the publishable key is public by default.
