# TypeScript on Cloudflare Workers, one Durable Object per room

The web version is written in TypeScript end to end and runs on Cloudflare Workers, with one Durable Object per room, so that a single pure rules module serves both local and online matches and there is no server process to keep running. We rejected a Java backend (the rules would be duplicated in the browser, and free JVM hosting is thin) and a Node process on Render's free tier (it sleeps after 15 minutes idle and takes about a minute to wake, which a portfolio visitor would not wait for).

## Consequences

The server is tied to Cloudflare's platform: moving elsewhere means rewriting the room layer, though not the rules or the client.
