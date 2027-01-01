# Listening room service

GitHub Pages serves the existing static portfolio. Only visitors who create or enter a live room use the dedicated Cloudflare service. The other projects, including the forecast model and fixed review snapshots, work offline.

## Data flow

- [The client](../web/room-sync.js) generates a random 32-byte key in the browser per room. The [gateway](gateway.mjs) generates a random room ID. Only the room ID is in the shared URL fragment. The key travels in HTTPS POST bodies, and the gateway passes its SHA-256 digest into the room object. Requests omit cookies.
- Each [ScoutRoom](worker.mjs) has independent SQLite-backed storage. A record holds the fictional artist indices, week, host priorities, training settings, guest scores, role mapping by digest, revision, expiry and counters. No names, emails, profile text, or other weeks are requested. Host and guest keys stay separate from ordinary shortlist data.
- The host can read all ratings, including partial ballots, and delete the room. Guests can set individual integers from 0 through 100 for their own seat. A new guest is assigned on their first valid vote. Until their ballot is complete, a guest can see the artist IDs, week, expiry, revision and their own progress. The host scores and guest table are withheld by the service. The browser computes the forecasts after the reveal.
- Anyone holding the link can join, finish a ballot, see the scores and export a copy. The room is for informal reviews. A different browser can take another seat. Clearing storage loses the original key. There is no account recovery or public list of rooms.
- A hibernating WebSocket sends revision numbers only. The browser reads the current view after a change. With no socket, a visible tab checks every five seconds while connected. A slower periodic read covers missed events. Failed requests back off. Edits are serialized, kept in browser storage while pending, and retried. Repeating a vote with the same value leaves the revision alone.
- Each room admits up to 24 guest ballots and 64 simultaneous socket connections. A separate admission object counts create attempts across the service, capped at 30 per minute and 1,000 per day. It holds only time buckets and counts. No participant identifiers are needed for this counter.
- Seven days after creation, reads and writes stop and an alarm clears room storage. The host’s delete action also removes its alarm, closes connections and clears the record. Local entries are pruned when the room list is read. Copies that users exported remain on their devices.

## Deployment boundary

The GitHub workflow publishes only the verified HTML. The two service modules are released separately with an authorized account connection. Never put deployment credentials, account identifiers, exported room data or real invitation links in Git.

1. Publish `worker.mjs` as an ES module Worker named `fieldwork-rooms` without a public subdomain, preview URL or route. Its compatibility date is `2026-12-27`. Bind `ROOMS` to `ScoutRoom`. On first deployment use migration tag `v1` with `new_sqlite_classes` containing `ScoutRoom`. Preserve the existing class and namespace on updates. Disable application logs, invocation logs and traces.
2. Bind the same durable object namespace as `ROOMS` in the production configuration of the `fieldwork-scout-rooms` Pages gateway. Deploy only `gateway.mjs` as `_worker.js` with an empty asset manifest on the production branch. Keep its compatibility date aligned. This neutral gateway URL keeps the Worker’s account hostname out of public links.
3. The gateway accepts the portfolio origin at `/v1`. Browser origin checks supplement the role checks. Keep the exact endpoint in the page’s connection policy and transport aligned. Verify the deployed API with a disposable room before publishing dependent frontend changes. Preserve the previous contract when rolling back a module independently.

## Verification

Run `make check` for the ordinary offline regression and aggregation tests. Use Node 24 and run the following commands from the repository root. The browser checks require Chrome. The npm override keeps Miniflare on the same patched WebSocket library as the test client. The API check creates and deletes a temporary synthetic room, using the simulator unless `ROOM_API` is set to the gateway origin.

```sh
npm ci --ignore-scripts
npm audit
node tests/rooms-api.mjs
# With FIELDWORK_URL set to the published site, including the trailing slash
node tests/rooms-browser.cjs --preview
node tests/rooms-browser.cjs
```

Both browser checks use the deployed room service with isolated profiles. The preview test supplies the local HTML, while the release test requires the public HTML to match the build byte for byte. Both verify blind guest views, simultaneous updates, missing scores, edits, polling fallback, recovery, export and deletion.
