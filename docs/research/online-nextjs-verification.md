# Online migration verification

Baseline revision `4f24140c5b1ad30ee2d20221ef831aa65783ea8d` plus the existing uncommitted device and generation changes. The current release has a Python Cloud boundary, the unified Vite build and Caddy. This record tracks local evidence. Production artifact identity and host configuration are unknown.

## Route ownership before cutover

The old HTML owner in this table is Cloud WebDist serving the unified build. Private reads and writes stay on the selected runtime. Cloud guests can open several tab roots with limited actions. Local PC administration requires a capable PC distribution. A paired PC exposes only the operations allowed by its runtime. The browser device target stores its own data.

| URL or document | Current owner and entry behavior | Acceptance cases for migration |
|---|---|---|
| `/` | Home. Cloud can browse anonymously. Entry also chooses the execution target. | Recommendations, eligibility on non-Cloud targets, language, old installed start URL |
| `/discover` | Discover and Python public catalog HTML. | Guest, owner, mood/world filters, Back |
| `/characters/:characterId` | Python public head/body for eligible native cards, CharacterEntry for interactive catalog, personal library and resume. | Official SFW, restricted, absent, owner library, saved state and first message |
| `/published`, `/published/:publicationId` | Published catalog and detail. Public snapshot subject to runtime eligibility. | Direct visit, restricted viewer, withdrawal |
| `/works/:workId`, `/authors/:authorId` | Community snapshots. Server checks availability, blocks and viewer permissions. | Anonymous and signed-in views, hidden author/work, private interactions |
| `/publications` | Submission, review and publication management. | Signed-in submitter, other user and moderator |
| `/chats`, `/chats/:sessionId` | Guest tab shell, selected-runtime conversation list and private chat. | Quote, consent, SSE, generation ID recovery, branch, deletion and account changes |
| `/create`, `/create/settings` | Guest tab, authenticated creation, owner-scoped settings. | Import, edit query, save and reopen in each supported runtime |
| `/profile`, `/profile/advanced` | Guest-readable profile and execution picker. | Guest, member, pending generation and target switch |
| `/profile/:section` | settings, interests, age, edit, saved, credits, account, connection, pairing, devices. CloudRouteChoice gates private pages. | Owner, account change, region/age, credit settings, pending sync, pairing, section anchors |
| `/profile/legal/:doc` | Guest-readable legal screen. Terms, privacy and sales where enabled. | Direct visits, language, missing document |
| `/studio`, `/status` | Studio and diagnostics behind AdminPage. | Local administrator, Cloud, paired PC and browser restriction |
| `/research`, `/research/benchmarks` | Device-scoped research or PC administration. | Owner switch, stored runs, denied remote capabilities |
| `/login?returnTo=…`, `/?login_error=…` | CloudRouteChoice, sessionStorage return path and pending start. | Cancel, valid callback, expired callback, draft and Back |
| `/auth/callback` | FastAPI exchanges auth and redirects to `/#/` or error fragment. | Cookie, origin, same-tab return, duplicate entry |
| `/#/…`, `#remote=…` | main.tsx consumes pairing before analytics, then normalizes old hash locations. | Old bookmark, invalid/expired pairing, reconnect, no fragment disclosure |
| `/device`, `/device/`, `/device/index.html` | Dedicated isolated entry. Hash router owns arbitrary `#/chats/:sessionId` offline. | Cold offline startup, existing IndexedDB/OPFS, generation and reload |
| `/migration`, `/migration/`, `/migration/index.html` | Direct HTTP serves the migration document. SPA navigation to /migration can render the Migration component. | Older Mobile imports, isolation and network restrictions |
| Unknown paths, missing assets | WebDist and React NotFound. A recognized first segment can still resolve to a client-side 404 with HTTP 200. | Distinguish unknown document, invalid nested path, missing script and API |
| `/api/*`, `/source.tar.gz` | FastAPI. Browser transport selects Cloud, device, local or encrypted Relay. Source archive is a separate release artifact. | No fallback HTML for API, source download matches deployed version |
| `/assets/*`, `/runtime/*`, `/ort/*`, `/icons/*`, `/mascot/*`, `/legal/*` | Unified build, worker, model runtime and assets. Worker gets dedicated isolation policy. | Integrity, WASM variants, old chunks and private media boundaries |
| `/sw.js`, `/manifest.webmanifest`, `/index.html`, theme/init and icons | Existing PWA precaches exact build files. Query URLs and personal API data bypass the cache. | Consent-based upgrade, second open tab, worker recovery and saved data |
| `/_next/static/*` | New opt-in asset upstream. Only the official Mocha detail path is eligible for the first traffic switch. | Old and new assets available during rollback |

## Baseline and thresholds

Anonymous public HTTP GET with `Accept: text/html` returned 404 for /discover, /published and /characters/mocha_sfw, and 200 for / and /device/. Local unified Vite emits a 404.html. Starlette 1.6.0 returns this file with status 404. The original WebDist handled only a raised 404, so the direct character journey stopped before login. This reproduces the public symptom. It does not identify the production revision.

After the WebDist fix, the same Vite build serves the character name and introduction with JavaScript disabled. The legacy app replaces this public HTML during startup. Three cold Chromium 151.0.7922.34 profiles at 393 × 852 CSS pixels, DPR 2, ja-JP, 80 ms latency, 2 Mbps down and 750 kbps up, with service workers blocked, used disposable FastAPI storage and gzip on loopback. No model or auth provider was contacted. The shell SHA-256 was `c22284b2eab34c1ac50c428fd2c573dd90159cdcbd9587fcef6f9a82add9f5fe`.

| Corrected legacy direct entry | Run 1 | Run 2 | Run 3 |
|---|---:|---:|---:|
| First observed frame with the character heading (ms) | 582 | 568 | 566 |
| First usable character composer (ms) | 2019 | 1945 | 1938 |
| LCP by first interaction (ms) | 1732 | 1708 | 1696 |
| Initial script transfer (bytes) | 319958 | 319958 | 319958 |
| Completed API reads up to composer readiness | 3 | 3 | 3 |
| Submitted first draft retained in login sheet storage | yes | yes | yes |

Acceptance criteria set before measuring the new journey: keep direct HTTP 200 and a readable JS-disabled introduction. Compare like-for-like three-run medians on the same proxy and fixture. Target at least 20% less initial JavaScript, earlier usable input and no regression above 10% in heading or LCP timing. A complete journey requires three successful fixture login returns with exactly one intended send each, zero lost drafts or duplicate ledger operations, and an independent account-switch check. Consent, quote and model latency are separate measurements.

To reproduce the local legacy baseline, set `VITE_RELAY_ORIGIN=https://relay.test`, run `pnpm --filter web exec vite build --mode unified --outDir ../../.artifacts/next-migration-baseline` with the verified WASM inputs present, then run `python tests/e2e_online_character_baseline.py .artifacts/next-migration-baseline` in the project venv with its matching Playwright Chromium.

## Local same-origin pilot

`apps/online` uses the workspace pnpm version, React 19.2.8 and pinned Next.js 16.4.6. A dynamic Server Component reads one FastAPI public card through the configured HTTPS app origin with no viewer cookie. The API projects only presentation fields and checks official and SFW eligibility on every request. A client composer loads the current Cloud identity after the public page renders. Its tab-local draft is scoped by owner and character. A one-use ID hands the first line to the existing runtime UI. The character route with a start query stays on WebDist so an installed cache-first worker cannot supply a stale root shell for this handoff.

The first image experiment delivered the original 1,314,107-byte PNG as the largest element. Its median LCP was 6,388 ms. The pilot now uses responsive image sizes from the bundled official portrait. The image optimizer accepts only the matching local static media pattern. The table compares consecutive off/on cohorts in the same local HTTPS Caddy fixture, with the mobile profile above. Values are three-sample medians.

| Character entry metric | Corrected legacy | Next pilot |
|---|---:|---:|
| First observed heading frame | 850 ms | 551 ms |
| First usable composer | 2,237 ms | 1,488 ms |
| LCP at first interaction | 2,008 ms | 1,284 ms |
| Initial script transfer | 320,319 B | 143,916 B |
| Completed API reads to composer | 3 | 1 |
| Intended draft present in login sheet storage | 3/3 | 3/3 |

The HTTPS fixture exercised a page switch in both directions, refresh, Back, nominal cookie retention, enforced CSP and continued delivery of Next chunks after rollback. A Chromium persistent profile installed the unified worker before the switch. After the proxy stopped, a fresh offline browser process reopened the isolated device shell at an arbitrary local conversation ID and loaded the chat composer. This is browser emulation. Prior stored history, inference, device models, real devices and recovery from a replacement worker are separate acceptance cases.

Three fresh visitor journeys completed fixture authorization, the real FastAPI callback, draft transfer and the first conversation. Two immediate submit events per attempt produced three distinct sessions with one intended user message each, three generation records and three settled test credit operations in total. Each contained the expected reply after refresh. The browser also exercised login cancellation, session expiration during composition and switching to paired-PC mode before submission. The latter two cases prevented dispatch from the stale composer. A local Node process used 105 MiB RSS after these journeys. This single observation cannot size the production host.

The initial character pilot was archived as `.artifacts/next-pilot-source.tar.gz`, SHA-256 `1b1f57b33befdc48ea645c5657048cd286ce4e69f4c286d797630a1d04fc02e8`. Thirteen build inputs were byte-compared with that pilot. Later route groups require the updated source archive.

For a developer adding another public detail screen, the pilot puts its route, server read, metadata and initial view in a single App Router page. The old path spans App.tsx, the guest-route decision, WebDist's segment table, Python public_pages metadata and the client page. The FastAPI visibility rule and proxy ownership decision still require explicit review. A timed developer comparison and a second migrated detail route remain open.

Local rehearsal commands:

1. Install workspace dependencies with `pnpm install --frozen-lockfile`. Build with `pnpm --filter online build` and the unified Vite command above, using `.artifacts/next-migration-coexist` for the current bundle.
2. Run `python tests/e2e_online_coexistence.py --dist .artifacts/next-migration-coexist --caddy PATH_TO_CADDY --samples 3`. The fixture creates ephemeral loopback ports, a local TLS CA and disposable data. On this machine the existing Caddy binary is under `.artifacts/unified-migration-inputs-20261030/tool`.
3. For a designated staging site, point `KYALULU_PUBLIC_ORIGIN` at its exact HTTPS origin, start `pnpm --filter online start` on a private interface and set Caddy's `ONLINE_UPSTREAM` to it. Run the updated FastAPI and unified bundle on `CLOUD_UPSTREAM`. Enable `ONLINE_ASSETS=on` before `ONLINE_CHARACTER=on`. The Caddy example defaults both switches off.
4. To roll back this pilot, set `ONLINE_CHARACTER=off` and reload the validated site configuration. Leave `ONLINE_ASSETS=on` and retain the matching builds while existing tabs depend on them. Check a direct Mocha visit, the chat composer, the isolated device document and an already-open tab. Deployment, host capacity, staged cohort allocation and the operator observation window remain open.

## Cloud conversation routes and account screens

On November 24, the local release candidate added App Router pages for the chat list and session, profile and its sections, legal documents, creation and creator settings, publication review, Studio, research, benchmarks and status. These pages reuse the shared React views and the existing browser-to-FastAPI transport. Next owns document requests and navigation within each migrated group. A React Router adapter supplies location, route parameters and navigation to the shared views used by the PC distribution. Private data loads after RuntimeGate has identified the viewer. Device and paired-PC chat visits still enter their existing client shell.

The opt-in `ONLINE_CHATS` and `ONLINE_PAGES` Caddy switches control these two route groups independently. The proxy announces the current assignment on the runtime status response. The old UI pins it for the life of its document and opens the appropriate Next document on entry, before mounting the previous view. An active conversation retains its UI across a focus check. For local rehearsal, use the instructions above with `.artifacts/next-migration-pages` as the unified Vite build. The Next build uses webpack for the shared browser modules. Both builds use the same SDK hash and WASM compatibility checks. Roll back the affected group by turning off its switch, keeping assets available.

The Cloud chat fixture runs the built browser application, Caddy and FastAPI over local TLS with simulated OAuth and model providers. It checks three distinct first sends after login and a duplicate submit interaction. It interrupts a send before the POST reaches the runtime and again after the runtime commits but before the browser receives the reply. Explicit cancellation fences the missing generation ID and restores its draft. The second interruption recovers the single committed reply by generation ID after refresh. It also exercises quote-consent cancellation, regeneration, branching, deletion within the branch, list-to-chat client navigation and server-side credit reconciliation.

Two signed-in fixture accounts share one browser for the account-switch check. The second account sees its own empty draft and history for the same conversation URL. Returning to the original account restores its draft. After the Caddy group is rolled back, the old UI opens the committed conversation and its unsent draft. The browser emulator also reopens an arbitrary device chat offline after a cold restart. Physical-device inference, target-host capacity, a staged cohort and production cutover are outstanding.

## Public browsing and the app entry

Twenty App Router page definitions now cover the Cloud home, login, discovery, official and private character details, two chat routes, profile and legal subroutes, creation, publication management, the two public catalog routes, legacy community work and author links, Studio, research, benchmarks and status. Cloud-only clients see the existing PC administration restriction on Studio, research, benchmarks and status. The older community work and author API is disabled by FastAPI in unified mode. Its corresponding pages show their existing availability message.

`ONLINE_BROWSE` switches discovery, characters, published works and the community links. A signed-in character-library entry loads its private content after runtime authorization. An official card renders its public introduction immediately and can open the full interactive profile. Discovery requests the character and world catalogs; it no longer fetches the viewer's chat sessions. `ONLINE_ENTRY` switches home and login. Old hash links are interpreted within the same origin. The root's legacy service-worker precache request still receives the exact Vite document whose integrity it checks. A browser navigation to home receives Next. An updated Vite client under a cache-first worker can take a one-time network entry and restore the clean root URL.

In the local browser rehearsal a member saved a new character, reopened the editor and visited its private character URL. The server-rendered document contained no private character name. A second account received the same API response for the foreign library item as it did for an absent ID. Help-tab anchors, browser Back and a Japanese → English → Japanese settings change were exercised. The member submitted the character for review; a fixture moderator reviewed and approved it; a verified viewer saw it; the owner withdrew it and the viewer's next visit showed it was unavailable. FastAPI requires a regional eligibility receipt even for anonymous general-audience publications. Public HTML and share metadata therefore use a generic work label throughout. The browser supplies the existing viewer credentials to FastAPI before showing the work.

The local acceptance command for these groups is `python tests/e2e_online_coexistence.py --dist .artifacts/next-migration-entry --caddy PATH_TO_CADDY --samples 3`. Build the unified artifact at that path using the Vite command above, and build the Next app against the same verified SDK. Keep `ONLINE_ASSETS=on` throughout an off → on → off route rehearsal. All five page switches default off. The fixture changes them only on its temporary loopback Caddy instances.

The remaining release work includes migrating the isolated device and migration documents, pairing and remote execution on the new UI, an installed-old-build upgrade with model data, outbox and drafts, and a versioned deployment with retained assets and cohort monitoring. Unknown HTML requests outside the current route matchers still reach WebDist. Production and physical-device acceptance remain open.

The Cloud frontend source artifact is `.artifacts/next-cloud-frontend/source.tar.gz`, SHA-256 `bcee85fd2fba040f3590f12f0c7750d4a46027b2732310276cf4a57d7663c920`. Fifty-three implementation and build inputs were byte-compared with the workspace, including every App Router source and the Caddy and browser checks.

The November 24 comparison with all five switches enabled used the same Caddy, FastAPI mock provider, official Mocha card, cold 393 × 852 Chromium profiles and network settings described above. Three-run medians were 846 → 542 ms to the character heading, 2,258 → 1,583 ms to usable input, 2,016 → 1,208 ms LCP, 321,682 → 145,819 initial script bytes and 3 → 1 completed API reads before input readiness. These are character-page lab measurements.

### Developer workflow at this increment

For a public detail page such as an author profile, the legacy implementation declares its path in App.tsx, its guest access and known segment in cloudGuest.ts, and its document fallback segment in mobile.py. Its hydrated view loads the author through the browser. Adding server-rendered sharing information to that implementation also requires a Python public_pages renderer. The Next implementation declares the page and metadata entry points together in authors/[authorId]/page.tsx. It reuses the common public-read policy and the same interactive author component used by PC.

In the current build an author-style route in an existing rollout group needs its page file, its shared view binding and its entry in `onlineRouteGroups.json`. Reuse the catalog renderer when its response shape and visibility rules fit. The shared guest policy still governs public access and login returns. Regenerate Caddy's matchers with `python scripts/sync_online_route_groups.py --write`. Next's shared page middleware applies the CSP automatically. Full coexistence review builds both frontends and runs Caddy, FastAPI and the Node service. The comparison identifies reusable rendering and delivery rules. Developer hours and deployment effort remain unmeasured.

## Device and PC acceptance

The packaged device and migration documents are prerendered by Next. WebDist serves them with their distinct isolation headers. The packager externalizes their inline boot scripts, verifies the unified worker and compressed WASM, and adds the new assets to the integrity-checked service worker inventory. The installed root tries the current online frontend when connected and opens a cached Next entry when offline. The device shell can resolve a local chat ID without consulting the server.

On local HTTPS, Chromium opened the Next pairing entry, erased an invalid and a valid fragment, completed the existing Noise handshake and PC approval, sent a turn to the mock provider on the disposable PC, and recovered the saved reply and unsent draft after a host socket disconnect and page reload. The check monitors direct Cloud chat requests and counts the recovered user message. Reproduce with `python tests/e2e_next_remote.py --dist WEB --caddy CADDY` using builds compiled for `https://relay.test`. The test maps both ends of the Relay connection to loopback.

The old Mobile worker fixture and the current Mobile exporter exercised the cross-origin popup, cancelled and confirmed import, Japanese/English switching, checksummed file export, corruption rejection and repeated import into the same Next installation. Existing data, OPFS marker and cleared drafts survived, with zero API requests, external requests or page errors. Build the exporter into a fresh directory with `pnpm --filter web exec vite build --mode mobile --outDir OUTPUT`. Run `python tests/e2e_mobile_migration.py --legacy OLD_MOBILE --mobile EXPORTER --app WEB --output FRESH_RESULTS --caddy CADDY`.

## Reproducing the release and rehearsing recovery

1. Use matching prepared SDK/WASM inputs and the exact HTTPS Relay origin in both frontend builds. Set `VITE_RELAY_ORIGIN`, build unified Vite into a fresh directory, then run `pnpm --filter online build`. Run `python scripts/prepare_cloud_bundle.py --online --web-dist UNIFIED --retain-web PRIOR_WEB --output NEW_RELEASE`. Repeat `--retain-web` for each supported release. This produces a private operator bundle with a Node service, a FastAPI distribution, a public corresponding-source archive, the worker version, the Next build ID and checksums. Keep the previous complete operator bundle, its deployed configuration and its matching source archive with the release.
2. Verify the outer checksum and the extracted `SHA256SUMS` before starting either service. From the extracted `online` directory, install the locked packages with the recorded Node version and `pnpm --filter online install --frozen-lockfile`. Set `KYALULU_PUBLIC_ORIGIN` to the canonical app origin. For local preview run `pnpm --filter online start --hostname 127.0.0.1 --port 3000` with the unified FastAPI service and the Caddy example. The browser integration command accepts `--dist EXTRACTED/web --online EXTRACTED/online/apps/online`. Only `kyalulu-source.tar.gz` belongs at the public source URL.
3. For an authorized Linux staging environment, build the FastAPI image from the extracted bundle and the Node image from its `online` subdirectory with `docker build --build-arg NODE_VERSION=RECORDED_VERSION --build-arg NEXT_BUILD_ID=RECORDED_BUILD_ID -t VERSIONED_ONLINE_IMAGE online`. Apply `deploy/cloud/compose.online.yml` alongside the existing Cloud and VPS files with versioned images. Set Caddy's `ONLINE_UPSTREAM=kyalulu-online:3000`, `ONLINE_ASSETS=on` and `ONLINE_PACKAGED_ASSETS=on` so retained chunks are available from WebDist. Verify the actual Linux image, proxy headers, optimized portrait and the effective memory limits in staging.
4. Enable the intended route groups and start with `ONLINE_COHORT=pilot`. A first HTML visit receives a secure first-party bucket cookie and opens the predecessor. Subsequent visits use the bucket for 90 days. Pilot selects one hexadecimal bucket out of sixteen. Quarter selects four. All enables each configured group for everyone. Device documents and worker updates are distribution-wide, so qualify the installed-client upgrade before publishing the new bundle. Enable `ONLINE_FALLBACK=on` only when the entry, browsing, chat and remaining page groups are all on.
5. Before expanding a wave, verify anonymous character entry, login return, successful first send, quote/credit reconciliation, error and recovery rates, asset 404s, device startup and Node memory against the baseline. Use counts, timings, status classes and opaque generation IDs for reconciliation. Agree on the observation window with the operator. Stop expansion immediately on cross-account material, missing history, double sends/charges or a send to the wrong target.
6. Rehearse route rollback by disabling the affected group and keeping the matching Node service and immutable asset union available to open tabs. Verify an active conversation, a fresh visit, browser Back and a held chunk URL. For installed-worker recovery, serve the archived matching worker and its entire integrity inventory, explicitly apply the waiting update after closing other tabs, restart offline and check conversation ownership, draft, pending sync and the committed reply. Rehearse with `python tests/e2e_next_device_upgrade.py --old OLD_WEB --new WEB --channel chrome --weights VERIFIED_SHARD_DIRECTORY`. Keep both releases available through the observation and recovery windows.

The local acceptance Relay is a fixture origin. Build a distinct candidate with the designated staging or production origin and verify that candidate at its intended destination. Physical-device and production acceptance require their own evidence.

Prepare a companion recovery bundle from the same source revision with `python scripts/prepare_cloud_bundle.py --unified --web-dist UNIFIED --retain-web EXTRACTED_NEXT/web --output NEW_RECOVERY_DIRECTORY`. It restores the unified predecessor's worker, root and device documents and retains the candidate's immutable chunks for open tabs. Keep the Node service available for the image optimizer. Verify the release bundle using `python scripts/verify_online_release.py NEW_RELEASE --expected-sha256 OPERATOR_DIGEST --compare-worktree` and the recovery bundle and member checksums before use. Validate the combined Caddy configuration; follow the installed Caddy version's restart procedure in the VPS instructions.

### November 24 local release measurements

Next build `t_9-_rqUHvL2w_nHSkqC_` and service worker `9c1615025ecdf10e2360` use the fixture Relay. Chrome on Windows restored a verified five-shard `kyalulu-iq3m` model from a disposable OPFS profile, opened the installed root offline, generated one reply, restarted in a fresh offline process and recovered the same completed generation. The predecessor UI reopened the stored conversation after the explicit worker rollback. A separate earlier headless Chromium run produced tokens but exceeded its original 15-minute test deadline. No physical phone was involved. Chrome initially blocked the migration page's inherited manifest; the measured build omits that manifest and passes the effective CSP.

On the same 393 × 852 cold Chromium Mocha journey, the three-run medians were:

| Metric | Unified predecessor | Next |
|---|---:|---:|
| First frame with heading | 860 ms | 555 ms |
| Usable first-message input | 2,319 ms | 1,600 ms |
| LCP | 2,028 ms | 1,228 ms |
| Initial script transfer | 321,779 B | 149,061 B |
| Completed API reads to usable input | 3 | 1 |

All three Next sign-in returns completed the intended first send. From clicking the fixture identity provider, the median time to the chat URL was 1,286 ms and to the visible reply was 2,645 ms. The existing client instrumentation recorded medians of 42 ms for context, 66 ms for the quote and 129 ms from dispatch to the completed mock reply. These routes required no per-send training consent; the separate cancellation case kept the draft. Node RSS after the journeys was 123.2 MiB. Provider and identity-provider timings describe local fixtures.

The HTTPS exercise switched the same route off, on and back, checked the packaged asset delivery and the unknown-page 404, then exercised stable cookie assignment under both pilot and quarter settings. In the preceding packaged-service rehearsal the extracted Node application started after a frozen offline install of 31 packages. Docker Desktop's Linux engine was unavailable. The Node image and VPS memory envelope still need staging acceptance.

## Local handoff after sync conflict recovery

Working tree based on `4f24140`. The actual build ID is `pY0BrRpcs43lFTjkQpnXd`. The candidate and recovery records were generated from the same workspace. The full operator archives are local fixtures for `https://relay.test`.

| Artifact | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-online-verified-release/kyalulu-cloud.tar.gz` | `4d5041aa1910242b324a` | `b158a4cc9014bf3cf8a704961bd7fc6f6fc038b794bc802edb3b955b3b84f8ea` |
| `.artifacts/next-online-verified-recovery/kyalulu-cloud.tar.gz` | `29be60a01c99fc4778ff` | `aec18e5f27f0aec141c5868e56469ee0a04219600324f26c4a728daa36f33b88` |
| Public corresponding sources in both bundles | | `314ec6b73fa3e660353df2a98a8da251c9302211f728f75e411b4aae3feb8311` |

The verifier compared 635 candidate files and 383 recovery files to their manifests and compared 973 source files in each archive with the workspace. FastAPI served the verified corresponding-source bytes from its public source URL on loopback. The companion recovery rehearsal restored the unified worker and read a held Next chunk directly from the recovery server. The real offline inference check used desktop Chrome with a 393 × 852 viewport and five verified local GGUF shards in a disposable profile.

The installed-client test uncovered a conflict when a queued edit reached the server but the response was lost. The old client downloaded the new branch, then repeatedly failed to apply the returned acknowledgment because the branch ID was already present. The new client defers matching incoming forks while it settles the fixed request. It also recognizes a clean, previously received replica by its owner-scoped download record, revision, parent, fork revision and lineage. The local test preserved both histories, produced one server branch, and kept the message IDs allocated by the old client. An unrelated identity collision still fails closed.

Reproduce the two sync cases by running `tests/e2e_next_device_upgrade.py` with the old and new web directories and either `--sync-conflict pending` or `--sync-conflict previously-received`. For the companion rollback rehearsal add `--rollback RECOVERY_WEB --channel chrome --weights VERIFIED_SHARD_DIRECTORY`. The sync fixtures use disposable real Cloud storage and simulate loss of the committed response. The focused existing branch suite also passed collision, reload, edited-source, cached-receipt and atomic two-ack scenarios.

The Compose overlays passed `docker compose config` with fixture settings. At this checkpoint the Linux containers had yet to run. Physical-phone acceptance, staging, live cohort assignment and retirement of the deployed legacy UI require their own release gates.

The final HTTPS run started the Node service from the extracted candidate after installing its frozen dependencies offline. Three cold samples per frontend on the named Mocha journey gave the following medians. Heading visibility went from 850 to 561 ms, input readiness from 2,263 to 1,593 ms, LCP from 2,012 to 1,216 ms, initial script transfer from 322,286 to 149,060 bytes and pre-input API reads from three to one. All three fixture login returns sent the intended message exactly once. Median login-click-to-chat time was 1,287 ms and login-click-to-reply time was 2,645 ms. Median context, quote and post-to-completion times were 42, 61 and 110 ms. No per-send consent wait applied to these three quotes. Node RSS after the exercise was 148.6 MiB. The ledger, route rollback, stale-tab chunk, 404, cohort and offline checks passed.

### Local developer preview measurement

The representative edit changed the sharing-title suffix on `/characters/mocha_sfw`. A link-preview request had to return the edited `og:title` and the same character's canonical URL in the HTML head. The predecessor required one edit to `runtime/python/cloud/public_pages.py`; Next required one edit to `apps/online/app/characters/[characterId]/page.tsx`. Neither path required a route or proxy change for this task.

The experiment ran on Windows against a separate copy of the verified release source. Each version had one warm-up before five timed startups, with alternating execution order and 50 ms between HTTP probes. The predecessor served its normal FastAPI HTML renderer with prebuilt Vite assets. The Next development server used webpack and an already running local FastAPI fixture. Dependency installation, stopping the previous process, and authoring time were outside the startup measurement.

| Local review operation | Predecessor | Next |
|---|---:|---:|
| Server launch to verified HTML head, median of five | 1,589 ms | 5,780 ms |
| Save to verified HTML head on a running server | Incomplete series | 720 ms median of five |

Two Uvicorn autoreload runs detected the edits and delivered their first change, but failed to serve the second change within the observation window. The data therefore supports a warm-edit figure only for Next. The slower Next startup matters when launching preview servers repeatedly. Neither timing measures human implementation effort. This experiment exercises server-rendered metadata; it does not time browser hydration or client-side React refresh. The local measurement drivers and five individual timings are in `.artifacts/next-dx-share-title/`.

## Local character-draft acceptance

Build `nFFNLvyCJlFYYlyCcM7Yy` supersedes the earlier local candidate for the character-to-chat journey. In the earlier build, a guest could enter a draft, press Enter, dismiss sign-in with Escape and see the draft. Reloading that same full-profile URL showed an empty input even though the value remained in the tab. The profile now reads and updates the existing character-and-account-scoped draft and keeps the one-use send intent separate. Cancel, edit, clear and reload require no provider request.

Chromium 151.0.7922.34 exercised Japanese and English entry at 320 and 1280 CSS pixels. All four JavaScript-disabled cases rendered the character introduction, portrait, language-appropriate navigation, canonical URL and sharing metadata without horizontal overflow. With JavaScript enabled, all four keyboard journeys reached the input and submit button using Tab and Shift+Tab, opened sign-in with Enter and dismissed it with Escape. The edited draft survived reload, clearing it survived a second reload, and values seeded under another owner or character were excluded. No mutation or external request occurred during the cancelled journeys. The before/after observations and browser driver are in `.artifacts/next-local-keyboard/`.

| Local operator bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-character-draft-release/kyalulu-cloud.tar.gz` | `c5857f7e4df9d3230a3f` | `158bb11443261ec9022209ffc7ff2ff10049711eb48269eaec98cacd71897c2c` |
| `.artifacts/next-character-draft-recovery/kyalulu-cloud.tar.gz` | `13b48cfd3d86530c35a7` | `e670391337ae80267aaf19cace41a263072f11bf2ca55dd8e17db402501fb7ea` |

Both archives passed checksum verification against the current worktree. The verifier checked 658 release members, 406 recovery members and 973 workspace source files in each. All 1,522 uncompressed public-source members match between the two bundles. The four interactive locale/viewport cases were rerun against the extracted release using the packaged static assets and the release proxy policy.

The full local HTTPS run passed three fixture login returns with one intended first send each, account and test-ledger reconciliation, interruption recovery, publication checks, cohort switching, and route rollback. In three cold profiles per frontend, the median time to usable input was 2,269 ms on the predecessor and 1,610 ms on Next. Median LCP was 2,024 and 1,236 ms, respectively. The packaged device and recovery distributions also passed offline generation with verified GGUF shards, fresh-process history recovery and the worker rollback check. The remote-PC fixture passed pairing, one mock-provider turn, disconnection and draft recovery.

## Local Linux container acceptance

Docker Desktop Engine 29.9.2 ran build `nFFNLvyCJlFYYlyCcM7Yy` on `linux/amd64`. The input was a fresh extraction of the verified `158bb114…` release archive. The build contexts contained no host-installed Node modules or Windows native binaries. The Next image used Node 26.5.1 and the FastAPI image used the packaged Dockerfile and pinned requirements. BuildKit reported a missing default for the `NODE_VERSION` build argument; the build supplied the recorded version.

The packaged Cloud, VPS and online Compose definitions ran with an ephemeral project, synthetic Cloud data and internal application networks. Only Caddy 2.10.2 published a host port, bound to loopback. Node trusted the project-local CA and Chromium pinned the test leaf public key. The authenticated checks used a seeded session.

| Check | Observed result |
|---|---|
| Public entry | The character heading, canonical link and optimized portrait appeared. Keyboard sign-in cancellation and reload preserved the draft. |
| Authenticated Cloud | The disposable account opened the Next chat list and composer. Its unsent draft survived reload. External OAuth and model generation were outside this container run. |
| Dedicated documents and source | Device and migration headers matched their isolation policies. The public source archive matched its expected SHA-256. |
| Rollback | Recreating Caddy with the page switches off reopened the legacy chat with the same draft. The held Next chunk remained available. |
| Runtime | Both application containers ran as non-root with read-only root filesystems. Cgroup memory peaks during this single-browser run were 118.6 MiB for Next and 81.7 MiB for FastAPI. Neither was OOM-killed. |

The initial internal-only proxy network supported container health checks but refused the Windows browser connection. Giving only Caddy a separate ingress network with a loopback-bound port provided the tested topology. The fixture removed its containers, networks and volumes and verified cleanup by project label. Docker Desktop and the local images were retained.

The clean build contexts, driver and results are under `.artifacts/next-linux-acceptance/`. Build the `package/online` context with `--build-arg NODE_VERSION=26.5.1 -t kyalulu-online-local:nffnlvycjl` and the `package` context with `-t kyalulu-cloud-local:nffnlvycjl`. Run `python .artifacts/next-linux-acceptance/accept.py` with Caddy 2.10.2 and the installed Playwright Chromium. Physical devices, staging capacity, production rollout and the observation window remain open.

## Local progressive rollout rehearsal

The production procedure now uses `deploy/cloud/compose.online-proxy.yml` to pass the route switches and cohort to Caddy in the existing Relay project. The overlay resolves with both repository Relay Compose bases. It defaults to the pilot cohort with every page switch off. The operator commands and recovery procedure are in [Canonical app delivery and cutover](../UNIFIED_DEPLOYMENT.md#rolling-out-the-nextjs-frontend).

The two bundles below supersede the earlier local artifacts. The release reuses Next build `nFFNLvyCJlFYYlyCcM7Yy` from the character-draft and Linux runs. Its prior manifest differs only in the new Compose overlay, the corresponding-source archive, and removal of the generated comment in `requirements.txt` that included a local path. All dependency pins and hashes match. Both archives include the overlay and the same 1,523 corresponding-source members by content.

| Local operator bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-rollout-release-v2/kyalulu-cloud.tar.gz` | `c5857f7e4df9d3230a3f` | `a41ab153f67989e6ac90a7c027bf475e0893a1b0659a5e818e19e27b425fe302` |
| `.artifacts/next-rollout-recovery-v2/kyalulu-cloud.tar.gz` | `13b48cfd3d86530c35a7` | `d6712137b8515703452839208d03f67038be7d4edfd919fa46d5f35119a52100` |

The verifier checked 659 release members, 407 recovery members and 974 current workspace source files in each. Both are loopback candidates compiled for `https://relay.test`.

The final Docker Desktop run built both images from the verified release. An isolated Caddy 2.10.2 project applied the packaged overlay. Each wave validated the effective configuration with a one-off Caddy container and recreated only Caddy. The first wave put Mocha on Next for the pilot bucket and kept chat on the predecessor. With the page groups enabled, the pilot and quarter waves enrolled fresh visitors on the predecessor and kept their responses private. The expected buckets received Next, and API delivery flags agreed with the frontend. The all wave served the Next character route for every tested bucket and fresh visits. The worker hash matched throughout the waves.

Chromium checked public SSR, the image optimizer, keyboard draft recovery and an authenticated test composer. Turning the page switches off reopened the predecessor with the same draft and retained the held Next script. Next and FastAPI kept the same container IDs across the waves. The run used an isolated data store with a seeded session. Relay socket recovery and external OAuth during a wave still need destination testing.

The final run recorded cgroup peaks of 128.0 MiB for Next and 86.8 MiB for FastAPI. The preceding rollout rehearsal recorded 346.1 MiB and 154.5 MiB. These samples cover one local browser and repeated proxy switches. Capacity with the full staging service set and its concurrent traffic remains to be measured.

The driver and results are in `.artifacts/next-rollout-linux-v2/`. Build its verified `package/online` and `package` contexts with the tags `kyalulu-online-local:rollout-v2` and `kyalulu-cloud-local:rollout-v2` and `--build-arg NODE_VERSION=26.5.1` for Next. Then run `python .artifacts/next-rollout-linux-v2/accept.py`. The run removed its temporary Compose resources and retained the local images. The next environment-specific checks are physical-device PWA acceptance and staging capacity, real authentication and Relay recovery. Public rollout and retirement of the old UI remain pending.

## Local canonical-origin rehearsal

Built the unified Vite fallback and Next `fQMb6dMUcfCF3qYA29JmP` with `VITE_RELAY_ORIGIN=https://relay.kyalulu.com`. The unified worker records the build origin. Package creation and verification compare it with the Next build manifest and the selected destination. Both commands rejected `--expected-relay-origin https://relay.test` for this build. Five focused tests cover matching builds, mixed builds, older workers without origin metadata, and recovery origin validation. The emitted Next, Vite and recovery scripts also contain the intended Relay origin.

| Local operator bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-canonical-release-checked/kyalulu-cloud.tar.gz` | `341a20a07ee17cd9f028` | `465e7b7bf5e8cfd736ff6f085522d801d458ae88471137565a8516ec25c22dbe` |
| `.artifacts/next-canonical-recovery-checked/kyalulu-cloud.tar.gz` | `c628dae69c789ffec8e3` | `9fd0bb196bb0e432d9c473dcb74d5d5fc2b321c3f9a461ff9e6dee377a545848` |

Both archives passed exact checksum and origin verification against the current worktree. They share 1,524 corresponding-source members by content. The companion recovery bundle retains the candidate's hashed chunks. Before scheduling a destination rollout, obtain the deployed release inventory with the operator and retain the required assets from its supported predecessors. The rehearsal uses a newly built matching Vite fallback.

`tests/e2e_next_remote.py --relay-origin https://relay.kyalulu.com --dist .artifacts/next-canonical-linux/package/web --caddy CADDY` mapped the Relay hostname to loopback and blocked other browser destinations. The local Relay and disposable PC exercised the Noise handshake, host approval, one mock-provider reply, socket loss, reconnection and recovery of the reply and draft. The checked release and recovery bundles have the same Web files byte for byte as the versions exercised in the Relay and PWA runs.

The installed-PWA rehearsal started from `.artifacts/next-canonical-unified`, applied the candidate worker, reopened the same device conversation from the installed root after an offline browser restart, and applied the archived recovery worker. The conversation, draft at update, saved outbox and held chunk checks passed. This run used Chromium and fixture data. The real GGUF proof remains the earlier device rehearsal.

The first Linux build reused the preceding release's Next build ID and referenced its obsolete hydration chunks. Both archives had given the same-size build ID file a 1970 timestamp. The packager now keeps file modification times. The Next Dockerfile requires the verified build ID as `NEXT_BUILD_ID`. The corrected Docker build accepted `fQMb6dMUcfCF3qYA29JmP` and rejected the preceding ID.

The final Linux run used the canonical app and Relay names with an isolated proxy and the app hostname mapped to loopback. The in-container Next and FastAPI files matched the bundle manifest by SHA-256. Caddy served every script requested by the initial character HTML. Pilot, quarter and all delivery checks passed. The browser completed keyboard draft recovery, authenticated test conversation access and route rollback, with the draft and held chunk intact. The run removed its temporary containers, networks and volumes. The driver and JSON results are in `.artifacts/next-canonical-linux-checked/`.

This closes local verification of the selected build identity, app origin and Relay configuration. The destination's deployed predecessor inventory, full staging capacity, real OAuth and physical-device PWA acceptance remain open before a live rollout.

## Shared route declarations and candidate

`onlineRouteGroups.json` now supplies the route selection for browser navigation and the generated Caddy page matchers. To add an online page, create its Next App Router page, add its rollout path once in the shared list and run `python scripts/sync_online_route_groups.py --write`. The build check compares the list with both the source pages and the built Next manifest. It detects missing or obsolete routes, overlapping groups and stale Caddy matchers. Adding a shared screen still requires implementing the view for its intended runtimes. This change reduces hand-edited rollout declarations and adds an automated parity check.

Build `zEv5LQV31RifLBCmbdyzV` uses the canonical Relay origin. Both archives passed SHA-256 and origin verification, and their 1,527 corresponding-source members match. The release and recovery retain immutable assets from the preceding local candidate. The recovery also retains the new candidate's chunks.

| Local operator bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-route-groups-release/kyalulu-cloud.tar.gz` | `2e621c128f4dbfa5c719` | `b2bdf574d09ad15d81b151ad9090ab70847eb91d8d541753e4606eeeb9f52653` |
| `.artifacts/next-route-groups-recovery/kyalulu-cloud.tar.gz` | `2c1cf7c3420539c85846` | `e0c867cf974ddbf729670b6b5fb7915b0596193ce9de3b114ef5425602b99cf5` |

Eight focused source tests passed. On loopback Linux, each rollout group was enabled alone and all 20 route patterns were requested with concrete paths, for 80 group and route combinations. Each route received Next only under its own switch. The test also confirmed SHA-256 of the built application files, prior-JavaScript retention, dedicated document headers, authenticated test chat and rollback. The driver and results are in `.artifacts/next-route-groups-linux/`.

The browser suite verified the guest and member pages, private and withdrawn publications, fixture login, first send, cancellation, generation recovery, credit ledger and offline restart. The installed Chromium PWA also updated from the Vite fallback and recovered through the companion worker with the conversation and outbox intact. Production authorization, the deployed predecessor inventory, target staging and physical-device acceptance remain pending.

## Active Cloud generation during a route switch

`tests/e2e_online_active_rollout.py` pauses a mock model response after FastAPI admits a generation and the browser receives the SSE headers. It restarts the actual local Caddy process while that generation remains pending. The same FastAPI process and data store run through the switch. The browser observes the failed stream request without resubmitting the generation.

The first rehearsal reproduced a stale failed-send alert after the existing Next tab recovered the saved reply. The app now clears that send's error when it confirms a completed response for the same generation ID in persisted history. Failure and cancellation keep their recovery behavior.

In the passing rehearsal, the Next tab stayed open through rollback and recovered its reply without reloading. For the reverse switch, the predecessor tab reloaded into Next with its send still pending and recovered after the mock model finished. Both retained the same conversation URL and displayed one copy of each user message and reply. SQLite confirmed the exact message IDs. There were three browser POSTs, three model calls and three settled credit operations including the initial conversation start. The balances matched the ledger and both hold tables were empty. An already-referenced Next chunk remained retrievable after the switches.

Build `XvbqWfM5dAXSeagNyeRuf` uses the canonical Relay origin. The release and recovery archives passed SHA-256 and origin verification. Their 1,528 corresponding-source members match.

| Local operator bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-active-rollout-release/kyalulu-cloud.tar.gz` | `acd55469af2006efd53c` | `fc6994cc820cc3a18a63b2864e14b1a500b552789d0bedb34d21de101ada6659` |
| `.artifacts/next-active-rollout-recovery/kyalulu-cloud.tar.gz` | `0d94b2b00435628aa0de` | `7c1f7bae597d5f3ddb3ecfc84aefb129d86f6c73e93fb238fc1c98c54af14f07` |

Run `python tests/e2e_online_active_rollout.py --dist .artifacts/next-active-rollout-check/package/web --caddy CADDY` from the verified workspace with its matching Next build. The browser result is `.artifacts/next-active-rollout-check/browser-results.txt`. This evidence covers a loopback proxy switch with a disposable Cloud account and a mock provider. The destination's running predecessor, real OAuth, capacity and physical-device behavior remain to be verified.

The Web typecheck and all 19 recovery tests passed. The full loopback browser suite passed consent cancellation, generation recovery, regeneration, branch, deletion and rollback. The installed Chromium PWA passed update, offline restart and worker recovery. Docker Desktop ran both candidate images on `linux/amd64` and checked file hashes, hydration, staged delivery and rollback. Its results are in `.artifacts/next-active-rollout-check/results.json`.

## Active remote PC generation during a route switch

The remote browser fixture now routes both TLS WebSockets through the same local Caddy process. It uses the repository's Relay site configuration, the real local Relay implementation, a disposable Host and a paused mock model. Chromium and the Host resolve the fixture through loopback. The test starts the user-facing Next flow by pairing and approving the browser on the PC.

With a generation pending in the PC database, the test restarts Caddy and switches chat delivery to the predecessor. Both sockets disconnect. The existing browser tab reconnects to the same approved device and resumes the original RPC while the PC is still holding the same generation. For the reverse switch the test reloads the conversation into Next before releasing the paused model. Next retrieves the pending generation and recovers the reply. Both switches preserve the conversation URL and the unsent draft written before the final reload. The PC receives exactly two generation submissions for these two switches. Its database contains one matching user record and one matching reply for each generation, and the browser makes zero direct requests to the Cloud chat API.

The new archives include the reproducible fixture and Relay site source. Member checksums differ from the preceding pair only for `kyalulu-source.tar.gz`. Build `XvbqWfM5dAXSeagNyeRuf` and the worker files therefore match the preceding Linux and PWA rehearsal. Both archives passed SHA-256 and Relay-origin verification and share the same 1,529 corresponding-source members.

| Local operator bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-remote-rollout-release/kyalulu-cloud.tar.gz` | `acd55469af2006efd53c` | `ee88d98ee793c9ef76db298e89ac05fa2b0394a9e4e86ba8b8334ee258230884` |
| `.artifacts/next-remote-rollout-recovery/kyalulu-cloud.tar.gz` | `0d94b2b00435628aa0de` | `bb3d370dbe9fdc3daa120136aacbb909406cb7fe330da7e752d39c7ca6d06595` |

Run `python tests/e2e_next_remote.py --dist .artifacts/next-remote-rollout-check/package/web --caddy CADDY --relay-origin https://relay.kyalulu.com`. The browser result is `.artifacts/next-remote-rollout-check/browser-results.txt`. The bridge, route-group and release-portability suites also passed 65 tests. A real Relay and physical-client rehearsal requires the designated environment and devices.

## HTTPS checks for a rollout wave

The release and recovery bundles ship `scripts/probe_online_rollout.py`. Its anonymous HTTPS checks record the observed frontend on representative routes for every cohort, verify the API delivery flags and cache policy, and compare current JavaScript, held chunks and the active worker with the selected bundle manifest. The operator can also check Relay health and the corresponding-source download. Discrepancies produce a JSON failure report and a nonzero exit code. The signed-in browser and ledger rehearsals remain separate checks. The rollout procedure shows how to pass the active switches to the probe. [Rollout procedure](../UNIFIED_DEPLOYMENT.md#rolling-out-the-nextjs-frontend)

The exact bundled script ran against local Caddy, Next, FastAPI and Relay. It passed 39 HTTPS requests in the character-only pilot, 42 in the quarter wave, 42 at full delivery and 33 after restoring the recovery bundle. The negative run asked the probe to verify the quarter wave while Caddy served the full wave. It reported the mismatch and exited with code 1. The rollback used the recovery worker and checked a held chunk from Next. Thirteen focused source tests passed, including wrong-worker, stale-chunk and wrong-cohort cases. Reproduce the loopback run with `python .artifacts/next-monitor-check/rehearse.py`. The per-request reports are in `.artifacts/next-monitor-check/results.json`.

The two archives contain the same application and worker bytes as the preceding rehearsal and add the monitoring script and its corresponding source. They share the same 1,531 corresponding-source members. Both passed checksum and Relay-origin verification.

| Local operator bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-monitor-release/kyalulu-cloud.tar.gz` | `acd55469af2006efd53c` | `2d3b83eafbba4b48cfca3ee28ffac3218746154585971bac24a37de1aa3623a3` |
| `.artifacts/next-monitor-recovery/kyalulu-cloud.tar.gz` | `0d94b2b00435628aa0de` | `eb655ee97e90134a59d1383968e2d0d10467704179b6d3bf53b4e461322ffa0e` |

The destination's old asset inventory, real authentication, capacity, physical-device acceptance and the authorized rollout observation period remain open.

## Local capacity rehearsal with Relay connected

Build `XvbqWfM5dAXSeagNyeRuf` from the verified monitor bundle ran alongside FastAPI, Caddy 2.10.2 and the Relay image built from `deploy/remote/Dockerfile`. Docker Desktop 29.9.2 ran Linux cgroup v2. The four containers shared logical CPUs 0 and 1. CPU quotas summed to two CPUs. The per-service RAM ceilings were 288 MiB for Next, 288 MiB for FastAPI, 96 MiB for Caddy and 96 MiB for Relay, with container swap disabled. This selects a 768 MiB application envelope using the repository's historical 960 MiB VPS measurement as a reference. The production hosts' operating system, other services and network require their own measurements.

Both frontends used the same stack and verified bundle. The Vite cases kept Next available for the coexistence period. Each case warmed the server once, then opened fresh Chromium 151.0.7922.34 profiles at 393 × 852 CSS pixels and DPR 2, with 80 ms emulated latency, 2 Mbps down and 750 kbps up. Each profile opened Mocha, typed into the composer and opened the login sheet. This workload exercises anonymous entry through the login draft. Two authenticated fixture Host WebSockets received pings through Relay and Caddy in each batch.

| Concurrent browser profiles | Legacy median usable input | Next median usable input | Legacy median LCP | Next median LCP | Highest sampled stack memory, legacy / Next |
|---|---:|---:|---:|---:|---:|
| 1 | 5,323 ms | 2,645 ms | 5,096 ms | 952 ms | 482.38 / 483.14 MiB |
| 4 | 5,465.5 ms | 2,657 ms | 5,208 ms | 908 ms | 474.68 / 478.50 MiB |
| 8 | 5,436.5 ms | 2,640.5 ms | 5,170 ms | 934 ms | 481.57 / 491.18 MiB |

All 26 measured browser journeys passed. The Relay connections stayed up and its health check passed after each batch. Cgroup samples include file cache. OOM counters, OOM-kill counters and unexpected restarts stayed at zero. The maximum Relay ping observed in the first run was 2,116.74 ms during the eight-profile Next batch.

The follow-up ran eight profiles twice per frontend in Next, Vite, Vite, Next order. It took cgroup snapshots at batch boundaries and measured the two sockets concurrently every 500 ms while the browsers worked. All 32 journeys passed. The two Next input medians were 2,717 and 2,708.5 ms. The Vite medians were 5,485 and 5,385.5 ms. Per-batch median Relay ping ranged from 1.30 to 1.50 ms. The largest follow-up values were 337.51 ms for Next and 909.93 ms for Vite. This leaves the first run's 2,116.74 ms sample unexplained. The Relay latency distribution requires a longer destination measurement.

The driver and raw results are under `.artifacts/next-stack-capacity/`. Build the verified monitor bundle's FastAPI and Next contexts with the tags `kyalulu-cloud-local:capacity` and `kyalulu-online-local:capacity`, with `NODE_VERSION=26.5.1` and `NEXT_BUILD_ID=XvbqWfM5dAXSeagNyeRuf` for Next. Build `kyalulu-relay-local:capacity` with `deploy/remote/Dockerfile`. Run `python .artifacts/next-stack-capacity/run.py` for the six batches and add `--relay-repeat` for the four follow-up batches. Both runs removed the temporary Compose projects. Use the release and recovery hashes in “HTTPS checks for a rollout wave” for this rehearsal. Physical devices, authenticated traffic, model traffic and capacity on the authorized staging host remain to be tested there.

## Local capacity rehearsal through an authenticated Cloud reply

The follow-up uses the same build, CPU and memory limits, Relay connections, emulated mobile Chromium profiles and network shaping. Each cold browser profile receives a distinct disposable session with 500 test credits, the current provider agreement and general eligibility. At each concurrency level the browsers open Mocha together, fill the first-message field and submit after all inputs are ready. The FastAPI container uses the release code and a read-only fixture factory. Its `httpx.MockTransport` returns a deterministic OpenRouter response after 120 ms and can revalidate seeded sessions against a mock Supabase user endpoint. Cloud and Next run on internal Docker networks. Browser traffic resolves only through the loopback proxy and the fixture uses synthetic identities. This run starts with established sessions. Interactive OAuth, a live model, installed service workers and the destination host require their own measurements.

The verification requires exactly one quote, generation POST, mock model call and completed settlement for each intended first message. It checks the generation ID and saved message IDs against the owner's SQLite history, reloads the reply and reconciles the exact charge and resulting balance. The eight-profile cases also check that another account receives a `not_found` status for each generation. Credit and operator fund holds must be empty. Timings use the browser automation's time to usable input and visible reply and the app's own quote and SSE timing. The same cases check the two Relay sockets and sample all four cgroups while requests run.

With the packaged Cloud `pids_limit: 64`, one authenticated profile completed on each frontend. A focused eight-profile Next batch reproduced a `503` from `PUT /api/chat/settings` before the affected browser issued a quote or generation POST. The FastAPI cgroup registered 21 refused task creations by the diagnostic snapshot, with zero memory-limit events, OOMs or OOM kills. Increasing the task limit to 128 eliminated task-creation refusals in the observed trials with the same CPU and memory budgets.

One eight-profile trial on each frontend passed every check at `pids_limit: 128`. In total, 16 browser sends produced 16 saved replies and 16 credit settlements of one credit each, with no outstanding holds. No container went OOM or restarted, and the temporary Compose projects and volumes were removed. A separate Next run at 128 returned seven model calls for eight attempted sends. The remaining browser showed a failed-send alert after its quote and POST. The setting change addresses the observed task-limit failure. The intermittent send failure and completion latency remain relevant to cutover acceptance.

| Eight profiles, one completed batch per frontend | Vite | Next |
|---|---:|---:|
| Median time to usable input | 10,864 ms | 3,318 ms |
| Median click to visible reply | 7,375 ms | 19,341 ms |
| Median quote request duration | 781 ms | 725 ms |
| Median generation POST to full reply event | 1,333 ms | 1,475 ms |
| FastAPI peak task count | 50 | 82 |
| Highest sampled total memory | 208.81 MiB | 249.98 MiB |
| Maximum Relay ping observed | 912.52 ms | 307.17 ms |

The post-click delay in the successful Next batch exceeds the difference in quote or SSE timing. These one-batch medians describe the observed run in each mode. Repeated testing needs to account for the extra browser navigation between the public character page and the shared interactive runtime, along with possible blocking in the shared control database.

The test driver and aggregate results are under `.artifacts/next-stack-capacity/`. Use `python .artifacts/next-stack-capacity/authenticated.py --diagnose next --pids-limit 128` and the corresponding `--diagnose legacy` for the eight-profile cases. The original Next failure can be probed at `--pids-limit 64`. Use the repository virtual environment and its installed Chromium. The driver uses the four local images from the anonymous capacity rehearsal.

The candidate and recovery were rebuilt with `pids_limit: 128` in `deploy/cloud/compose.yml`. Compared with the previous monitoring bundles, the packaged Compose definition and corresponding-source archive are the two changed manifest entries in each bundle. The Next build ID and all worker and frontend asset bytes are identical to the previous candidates. Both packages passed full archive checksum, exact Relay origin and 982-file worktree verification.

| Local operator bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-capacity-release/kyalulu-cloud.tar.gz` | `acd55469af2006efd53c` | `ee24fa56be007fdd1ff17611ebc6d10f146c2c6fadf159c2fafc5571f683fcc0` |
| `.artifacts/next-capacity-recovery/kyalulu-cloud.tar.gz` | `0d94b2b00435628aa0de` | `e25d715f29c5e45c5d9b7f071f9b1385479c67651bee0fc41c992fe4d991a01b` |

## Shared SQLite contention during signed-in sends

A follow-up on the task-limit-only build reproduced a timeout in the Vite batch after the Next batch completed. Seven Vite generations were pending when diagnostics ran. Two synchronous control database transactions reported `SQLITE_BUSY` after 15,077 and 15,058 ms. The cgroup had zero task rejections and zero OOMs. This demonstrates a failure in the backend both frontends use. The separate Next timeout observed earlier did not record a durable error code.

Saving a reply and permanently deleting a conversation attach the shared control database to an account's conversation database. A synchronous control-plane request can wait on the attached write while the main event loop needs to advance its commit. The Cloud callers now finish these attached transactions on a worker event loop. They retain the account's lock until the transaction reaches a durable outcome, including repeated cancellation requests. The synchronous connection closes on all outcomes, including failure to begin its transaction.

Seven focused tests passed, including the regression that holds an attached write open while a synchronous control write waits and the original caller is cancelled twice. The 56 Cloud parity and guest tests passed. The Windows browser test rebuilt its loopback Caddy routes in both directions while generation was pending. Its setup and two switches produced three browser POSTs, three mock model calls, three settled operations and zero outstanding holds. The original conversation recovered in both directions.

The rebuilt Linux FastAPI image is `kyalulu-cloud-local:capacity-concurrency`. Both archives passed the full checksum, exact Relay origin and corresponding-source verification against 982 worktree files. The Next build ID and worker identities match the earlier rehearsals. Use these archives together for the current candidate.

| Local operator bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-concurrency-release/kyalulu-cloud.tar.gz` | `acd55469af2006efd53c` | `a57710117b1f46556eb48abe6aa63c6355cc2ed1f891d5584a8892fd83361bcb` |
| `.artifacts/next-concurrency-recovery/kyalulu-cloud.tar.gz` | `0d94b2b00435628aa0de` | `d556265a2db4c4aa84114231910f4e440a05cf0a82e44fa54957793b5f05d044` |

Using that Linux image and the packaged Compose settings, two batches per frontend ran in Next, Vite, Vite, Next order. Each batch started eight signed-in profiles. All 32 intended messages produced one quote, one browser POST, one mock model call, one reply that survived reload, and one credit settlement. Cross-account status checks returned no message IDs. There were zero outstanding holds, task-creation refusals, SQLite errors, OOMs, and unexpected container restarts. Two successful control transactions waited 331 and 430 ms. The peak FastAPI task count was 87 and the highest sampled total memory was 271.06 MiB. The two Relay sockets stayed usable in the completed run. The maximum recorded ping was 930.37 ms. A preceding attempt had one 5-second Relay probe timeout and was aborted before sending by the monitor. The driver now records ping errors independently of the browser workload.

| Median across 16 completed profiles per frontend | Vite | Next |
|---|---:|---:|
| Navigation to filled input | 8,091 ms | 3,227 ms |
| Submit to chat URL | 1,168 ms | 9,261 ms |
| Submit to quote request | 5,201 ms | 17,708 ms |
| Quote request duration | 1,024 ms | 632 ms |
| Generation POST to full reply event | 2,082 ms | 1,463 ms |
| Submit to visible reply | 8,556 ms | 19,882 ms |
| Sum of input and submit phases, excluding the synchronization pause | 16,887 ms | 23,145 ms |

The additional delay was already present when Next reached the chat URL and before the quote request. The browser trace observed the one-time character handoff navigation in a median of 160 ms after the click. This series used Playwright routing to enforce loopback. Routing disables the browser HTTP cache, including reuse across document navigations. The table describes that condition. For this packaged build, run `python .artifacts/next-stack-capacity/authenticated.py --trace-pair` using the project venv, the installed Playwright Chromium and the four local images. The aggregate data is `.artifacts/next-stack-capacity/authenticated-concurrency-pair.json`.

A separate eight-profile batch per frontend kept Chromium's normal HTTP cache and confined all connection attempts to loopback through browser proxy and resolver settings. All 16 sends passed. The medians for usable input, visible reply after submit, and the sum of the two phases were 8,014, 5,746 and 13,755 ms for Vite and 3,201, 19,494 and 22,464 ms for Next. Each profile reused one resource from the HTTP cache. This preserved the slowdown with the normal browser cache setting. The raw results are `.artifacts/next-stack-capacity/authenticated-cached-pair.json`. In the verified delivery path, FastAPI serves the packaged Next static files and applied `no-store, no-transform` to those files as well as HTML.

## Reuse of packaged Next.js assets during conversation entry

FastAPI now gives successful responses for content-hashed JavaScript and CSS under `/_next/static/chunks/` and `/_next/static/css/` a private, immutable browser cache policy. Packaging checks retained filenames and rejects conflicting bytes. HTML, mutable asset names, missing files, the service worker script and API responses retain their non-cacheable policies. Packaged Next static requests also skip the public HTML renderer. The 40 Cloud guest and rollout-probe tests passed, including conditional asset reads and no-store for missing files, HTML, the worker script and Cloud status. Windows loopback Caddy interruption and recovery passed again with three browser sends, mock model calls and settlements, and zero holds.

The packaged Linux FastAPI image is `kyalulu-cloud-local:capacity-cache`. These two archives are the current release and recovery pair. Their Next build and worker identities match the original rollout rehearsal, and both archives passed full checksum and worktree source verification. Use the compatible recovery package together with the route switches in the deployment runbook.

| Local operator bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-cache-release/kyalulu-cloud.tar.gz` | `acd55469af2006efd53c` | `a09d7234cb0be9aebb5ea7d152de089e38d492db5e02bc504f6acdc68eeb4067` |
| `.artifacts/next-cache-recovery/kyalulu-cloud.tar.gz` | `0d94b2b00435628aa0de` | `6a10ed05fa03e420eb42bd8cb446d01fb43e1660122d2f8eb06c632e8c963764` |

The latest eight-profile batch per frontend used the same normal browser cache and network conditions as the previous comparison. All 16 attempted sends passed, with 16 verified saved replies, mock generations and settlements, and zero outstanding holds. No task creation was rejected. SQLite contention errors, OOMs and unexpected container restarts stayed at zero. Both Relay sockets responded throughout the measured batches. Peak sampled total memory was 286.65 MiB and the maximum observed Relay ping was 910.77 ms. The temporary projects were removed.

| Median across eight completed profiles per frontend | Vite | Next |
|---|---:|---:|
| Navigation to filled input | 7,583 ms | 1,750 ms |
| Submit to chat URL | 1,067 ms | 4,559 ms |
| Submit to visible reply | 5,819 ms | 9,745 ms |
| Sum of input and submit phases, excluding the synchronization pause | 13,643 ms | 11,444 ms |
| Resources served from the browser HTTP cache | 1 | 30 |

The measured journey sum was 16% shorter on Next than on Vite, and Next's submit-to-reply time fell from 19,494 ms in the preceding test to 9,745 ms. The click-to-chat transition and time after submit still took longer on Next than on Vite in the latest batch. These are local cold-profile results for a fixed mock model and one official character. Reproduce with `python .artifacts/next-stack-capacity/authenticated.py --trace-pair --cached-client --cache-candidate`. The detailed phase data is `.artifacts/next-stack-capacity/authenticated-immutable-assets.json`. The next environment-specific checks need the deployed predecessor inventory, an authorized staging host, real identity and model integrations, physical PWA devices, and an approved rollout observation period.

## Signed-in character handoff within the Next.js document

The public character composer checks the signed-in owner and current browse delivery together before transferring the first message. When the full browse group is assigned to Next, the composer opens the interactive character screen through the App Router with the same one-time, owner-bound reference. The character-only switch continues to use a document navigation so the assigned legacy screen can consume that reference. Guest sign-in continues through the existing document and callback flow. The interactive character screen remains responsible for creating the conversation, then passes the queued send to chat.

The Windows Caddy and Chromium coexistence run observed a React Server Component response for the signed-in handoff and zero document requests for that step. After a reload, the completed first message still had exactly one browser POST and one stored user row. The ledger matched all six completed sends in the suite. The run also passed its three fixture login returns, chat interruption recovery, publication visibility, cross-account isolation and Vite rollback. A separate installed-PWA fixture upgraded from the earlier unified build to this candidate, reopened the device chat offline, and applied the companion recovery with the same outbox and a retained Next chunk.

The current bundle pair uses Next build `k2uvbNTCjyTJBiFY1wkvC`. Both archives passed checksum, exact Relay origin and worktree source verification against 982 files. The release retained the preceding worker fixture `acd55469af2006efd53c` and two earlier worker fixtures. The recovery also retains the new worker's immutable files for already-open tabs.

| Local operator bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-handoff-current/kyalulu-cloud.tar.gz` | `8c6158518e9dee9fb327` | `05d879c797a647da15e1e464fe525a73475955f4d6b669d9caac4255590957ea` |
| `.artifacts/next-handoff-current-recovery/kyalulu-cloud.tar.gz` | `0d94b2b00435628aa0de` | `5d3897d79ffade4fd8f47918264da3ba66566f0bb3ae2c3225b612d4a190f4aa` |

The initial Linux test passed 17 sends with exact persisted history and settlement. All eight full Next profiles used a component request for the handoff. The character-only case entered on Next, made one document handoff, and completed on Vite. The Next and Vite medians for submit to visible reply were 13.71 and 7.71 s, respectively. The sum of the input and submit phases was 15.51 and 15.53 s. Two Relay probes timed out during the Next batch, and the earlier immutable-cache candidate's measurements came from a different run. These comparisons did not establish a speed improvement for the new transition. The recorded phases, request types and service measurements are in `.artifacts/next-stack-capacity/authenticated-handoff.json`.

The controlled comparison held the build, Caddy routes, browser cache and resource limits constant. The fixture changed the browse-delivery header only to select the document branch or the App Router branch in the composer. Each eight-profile batch used a fresh set of test accounts. The order was document, App Router, App Router, document. The trace verified the requested transition type for every profile and confirmed that every chat finished on Next.

| Median across 16 completed profiles per transition | Document reload | App Router |
|---|---:|---:|
| Submit to chat URL | 5.52 s | 4.62 s |
| Submit to quote request | 8.33 s | 7.63 s |
| Submit to visible first reply | 10.12 s | 10.15 s |
| Sum of input and submit phases, excluding the synchronization pause | 11.91 s | 11.88 s |

The candidate retains the App Router handoff for the removal of one document load and earlier arrival at the chat URL. This comparison does not establish a first-reply speed gain. All 32 sends had exactly one generation, persisted reply and settlement. There were zero outstanding holds, SQLite contention errors, task-creation refusals, OOMs and unexpected restarts. The controlled run had zero Relay probe timeouts. Its maximum observed Relay ping was 4.53 s. Peak sampled total memory reached 322.06 MiB, and cleanup removed the disposable Compose project. Run `python .artifacts/next-stack-capacity/authenticated.py --trace-pair --cached-client --handoff-candidate --compare-handoffs` to reproduce. The data is `.artifacts/next-stack-capacity/authenticated-handoff-ab.json`.

## Reuse of initialized Cloud conversation databases

The chat document's eight-profile trace showed the final chat-specific JS chunk completing about 0.85 s from navigation, while the quote request started about 3.47 s from navigation. The remaining application requests included status, history, settings and stored context. The hosted request boundary already initialized the owner's database, and the individual storage helpers called the schema initializer again. Each call executed the table declarations and checked every column migration.

The hosted boundary now records the SQLite file's device and inode after successful initialization and interrupted-job recovery under the owner's lock. It passes that identity in the existing request storage context. A storage helper can reuse the successful initialization while the identity matches. Backup restore discards the record, migrates the restored file under the owner's lock and records the new identity after success. Missing or replaced files still run migrations, and an unavailable inode leaves helper-level migrations enabled. Local storage callers have no hosted initialization identity. The generation request, quote inputs and billing rules use the same existing paths.

The 58 Cloud parity and guest tests and seven focused accounting and cancellation checks passed. The Cloud parity suite verifies warm reuse, file replacement, migration of restored older backups and recovery after a failed restore migration. The Windows active-rollout regression switched both ways while generation was pending. Setup and recovery reconciled three POSTs, three provider calls, three settled operations and no holds. The production frontend build and worker IDs match the preceding milestone.

| Local operator bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-schema-release/kyalulu-cloud.tar.gz` | `8c6158518e9dee9fb327` | `39d7f9cbccc6eaf2a040e9426ab4475c4fa361e00fb76d775025a7317a5f2a65` |
| `.artifacts/next-schema-recovery/kyalulu-cloud.tar.gz` | `0d94b2b00435628aa0de` | `5d235effaf716b268130654a0f192d24528eec40074de45aaea2d8c8bfaee5e6` |

Docker rehearsed the previous Cloud image and the new one in old–new and new–old order. Each batch used eight fresh signed-in Chromium profiles, the same Next.js build, the normal browser HTTP cache, identical network limits and the deterministic model fixture. The matching release manifests differ in three hosted Python files and their corresponding source archive. For each completed batch, the fixture counted calls to the actual SQLite schema script before the browser-reload verification. The count fell from 336 and 338 in the two old-image runs to eight in each new-image run.

| Median across 16 complete profiles per Cloud image | Previous image | Schema reuse |
|---|---:|---:|
| Chat URL to quote request | 3.10 s | 2.08 s |
| Submit to visible first reply | 9.52 s | 7.87 s |
| Sum of input and submit phases, excluding the synchronization pause | 11.29 s | 9.77 s |

Submit-to-reply medians were 9.56 and 9.49 s on the previous image and 7.62 and 8.14 s on the new image. All 32 sends produced one persisted reply, one mock model call and one settlement each. The four completed batches had zero lost credits, outstanding holds, SQLite contention errors, task-limit refusals, OOMs, restarts or Relay timeouts. A preceding reverse-order attempt stopped because the resource monitor could not read one Docker cgroup. The fixture now records failed intermediate resource reads and requires a final cgroup read. The completed repeat recorded zero sampling faults.

Reproduce with `python .artifacts/next-stack-capacity/authenticated.py --trace-pair --cached-client --handoff-candidate --profile-chat`. Add `--schema-candidate` to select the new image, and `--profile-repeat` to record the reverse order separately. The sanitized timing and reconciliation data is in `authenticated-chat-bootstrap-{baseline,schema}[-repeat].json` under `.artifacts/next-stack-capacity/`. Resource traces include only static asset paths and fixed API endpoint labels. The current bundles passed checksum, exact Relay origin and 982-file worktree source verification. Staging with real integrations, physical-device PWA acceptance, staged rollout and retirement of the legacy online UI remain outstanding.

## Chat startup request reduction

In the working tree based on `4f24140`, the shared chat page starts loading history and settings before the catalog, removes the duplicate preset and catalog effect, and uses the loaded runtime capabilities in the session policy. The mobile character and preset sheet mounts its controls on first opening. The 393 × 852 browser check confirms the controls are absent on entry, the library request starts on opening, and Escape closes the sheet.

Docker Desktop ran build `k2uvbNTCjyTJBiFY1wkvC` followed by `NLk5JdM5dHRxRmvXJMer4`, then repeated the comparison in reverse order. Each batch used eight fresh signed-in Chromium 151.0.7922.34 profiles, normal HTTP caching within each profile, the same mobile network shaping and container limits, two active fixture Relay Host sockets, and the same deterministic model. The packaged FastAPI and proxy files match the predecessor byte for byte. The browser resource snapshot captures completed requests and counts the listed endpoints whose start precedes the first quote request in the chat document.

| Requests per profile before the quote | Previous Next build | Current Next build |
|---|---:|---:|
| `/api/capabilities` | 3 | 1 |
| `/api/models` | 2 | 1 |
| `/api/library` | 1 | 0 |
| Presets, characters, personas, worlds | 2 each | 1 each |
| All captured API requests | 19 | 11 |

| Median across 16 completed profiles per build | Previous Next build | Current Next build |
|---|---:|---:|
| Character navigation to filled input | 1.83 s | 1.94 s |
| Submit to chat URL | 4.30 s | 4.38 s |
| Chat document navigation to quote request | 2.09 s | 1.68 s |
| Submit to visible first reply | 7.81 s | 7.53 s |
| Sum of input and submit phases, excluding the synchronization pause | 9.67 s | 9.54 s |

The request counts matched in all 32 profiles. The batch medians for chat-to-quote were 1.81 and 2.26 s before the change and 1.74 and 1.68 s after it. Submit-to-reply improved by 0.43 s in the first comparison and 0.12 s in the reverse comparison. The size of a first-reply improvement remains uncertain at this sample size. Sampled peak memory also varied across runs, from 257 to 602 MiB for the stack, including a larger file-cache charge in the first predecessor run. Use the staging workload to establish the latency and resource budgets.

Each of the 32 journeys issued one quote and one generation POST, reloaded the same saved history, and reconciled one mock generation and one settlement in the test ledger. The runs recorded zero outstanding holds, logged database waits, task-limit refusals, OOMs, unexpected restarts, Relay timeouts and sampling faults. All four disposable Compose projects were removed. From the project venv with the installed Playwright Chromium, run `python .artifacts/next-stack-capacity/authenticated.py --trace-pair --cached-client --handoff-candidate --profile-chat --schema-candidate --chat-load before` and repeat with `--chat-load after`. Add `--profile-repeat` when running after then before. The JSON reports are `authenticated-chat-load-{before,after}[-repeat].json` in `.artifacts/next-stack-capacity/`.

The Next production and unified Vite builds and all 21 focused frontend tests passed. Windows HTTPS browser checks covered the mobile preset sheet, Cloud chat recovery, consent cancellation, regeneration, branching, ledger reconciliation, and route rollback. The loopback Relay run switched proxy delivery in both directions with a generation pending on the PC, and recorded two PC generation submissions and zero direct Cloud generation requests. The installed Chromium PWA upgraded from the preceding Next build, reopened its device chat offline with the draft and outbox intact, and applied the companion recovery worker with browser fixture data.

The same candidate also passed both installed-client sync conflict cases in Chromium. Start from `.artifacts/next-migration-pages`, whose worker is `dff2d5e2ea987975b004`. Run `python tests/e2e_next_device_upgrade.py --old .artifacts/next-migration-pages --new .artifacts/next-chat-load-release/package/web --channel chromium --sync-conflict pending` and repeat with `--sync-conflict previously-received`. Each run simulates a lost acknowledgment from disposable Cloud storage, retains both histories and produces one server branch. The previously received case also preserves the predecessor's message IDs. An initial run with worker `b57d10d2901e5c69c76a` stopped at the predecessor's preexisting-branch assertion before exercising the new code. Use the named older worker to reproduce that starting state.

| Current local bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-chat-load-release/kyalulu-cloud.tar.gz` | `6a8a2c54f0516b83e8b9` | `9765a219d8cebd55bf4c5e3bf1fa4648da649b78daa75664f68b50773ffe20d8` |
| `.artifacts/next-chat-load-recovery/kyalulu-cloud.tar.gz` | `3c5461f8522e0bd45f1b` | `c92ec1eefcc769189f2887c0aaa3019d439333fcd48031ecbdb0565e3c6ef26d` |

Both archives passed SHA-256, canonical Relay origin and 982-file worktree verification. The release keeps five earlier worker inventories, including the immediate Next predecessor and the earlier unified Vite root. Adopt this pair for local handoff. Verify the destination's deployed predecessor assets, staging capacity with real OAuth, model and Relay integrations, and installed PWA behavior on physical devices before authorizing a production wave. Production cohort observation and legacy online UI retirement remain pending.

### Real offline model and Mobile import on the selected candidate

Windows Chrome 157.0.8103.79 used a fresh persistent browser profile at 393 × 852 CSS pixels. The fixture checked all five local `kyalulu-iq3m` shard hashes against the pinned model catalog and seeded their installed representation into the disposable profile. It upgraded from the Vite baseline to build `NLk5JdM5dHRxRmvXJMer4`, opened the existing device chat from the offline root, and ran the actual GGUF worker. The completed receipt and assistant message survived closing and reopening Chrome offline. Applying recovery worker `3c5461f8522e0bd45f1b` retained the same conversation owner and generation receipt, preserved the outbox, and served the held Next chunk. The fixture made zero API writes. The scope is desktop Chrome with an emulated phone viewport and preverified model files.

Run `python tests/e2e_next_device_upgrade.py --old .artifacts/next-migration-baseline --new .artifacts/next-chat-load-release/package/web --rollback .artifacts/next-chat-load-recovery/package/web --channel chrome --weights VERIFIED_SHARD_DIRECTORY`. The terminal transcript is `.artifacts/next-chat-load-release/offline-gguf-chrome.log`.

The Mobile migration browser run used the same extracted release, a captured older Mobile distribution and the built exporter. The two origins resolved to loopback through Caddy. The run passed consent cancellation, cross-origin copy, checksummed backup export, corruption rejection, import replay and opening the migrated chat after a reload. The original IndexedDB and OPFS, the cleared draft and the pending draft marker survived the tested transitions. The result recorded zero API requests, external requests and page errors. Reproduce with `python tests/e2e_mobile_migration.py --legacy .artifacts/unified-migration-inputs-20261030/legacy --mobile .artifacts/next-stage5-mobile-export-v1 --app .artifacts/next-chat-load-release/package/web --output FRESH_RESULTS --caddy .artifacts/unified-migration-inputs-20261030/tool/caddy.exe`. The result is `.artifacts/next-chat-load-mobile-import/results.json`.

### Linux rollout and recovery on the selected candidate

The release and companion recovery images ran in an isolated Linux/amd64 Compose project. Caddy served the app and the local Relay under their canonical HTTPS hostnames mapped to a loopback address. The rehearsal verified the running Node and FastAPI files against the release SHA-256 manifest. It exercised each of the four page switches in isolation against 20 declared route patterns, for 80 combinations. Chromium also verified the optimized character portrait, CSP, keyboard draft recovery and authenticated chat access.

| Wave | Bundled HTTPS probe observations |
|---|---:|
| Character-only pilot | 40 |
| All page groups at pilot, quarter and all | 43 each |
| Proxy rollback with the candidate worker still delivered | 33 |
| Companion image recovery with its own worker | 33 |

All 235 expected observations passed, including Relay health and the hashes of the source offer, worker and retained chunks. A deliberate quarter-versus-all mismatch exited with code 1 and reported 21 discrepancies. During proxy-only rollback, the authenticated browser recovered both saved fixture messages and its unsent draft. For companion recovery, the rehearsal stopped the Cloud writer, started the matching recovery image on the same disposable volume, checked its files against its own SHA-256 manifest, and repeated the browser verification. The two history rows, including IDs and timestamps, and the draft matched. Caddy delivered the recovery worker and a held Next chunk at its original URL. Node and Relay kept their original container IDs. The rehearsal removed the disposable containers, networks and volumes.

Next peaked at 341.4 MiB of cgroup usage in this rehearsal. Its final anonymous memory was 84.8 MiB and its final file memory was 219.3 MiB. The packaged Next overlay in this run had no per-container memory cap. Use the separate capped load runs for the local concurrency comparison and measure the authorized staging host's capacity before expanding traffic.

Use the project venv with Playwright Chromium and run `python .artifacts/next-chat-load-linux-rollout/rehearse.py`. The driver uses the two release images tagged `:capacity-chat-load`, `kyalulu-cloud-local:chat-load-recovery` built from the extracted recovery bundle, `kyalulu-relay-local:capacity`, and `caddy:2.10.2`. It reads the immediate predecessor from `.artifacts/next-schema-release/package` to verify a retained asset. The per-request report is `.artifacts/next-chat-load-linux-rollout/results.json`.

### Next and Vite on the same release

The latest release's Caddy, FastAPI, Vite files and running Next build `NLk5JdM5dHRxRmvXJMer4` stayed fixed while Caddy assigned the Mocha journey to either frontend. Both comparisons ran in Vite, Next, Next, Vite order on Linux/amd64. Fresh Chromium 151.0.7922.34 profiles used the Japanese locale, 393 × 852 CSS pixels, DPR 2, and 80 ms latency with 2 Mbps down and 750 kbps up. Service workers were blocked. The route comparison includes the packaged asset and caching policies of each frontend.

The anonymous entry comparison ran two batches of three sequential cold profiles per frontend. Both delivered HTTP 200 and the character introduction with JavaScript disabled. All twelve interactive entries retained the intended draft when opening sign-in. The established entry thresholds were met in both pairs.

| Median of six anonymous entries per frontend | Vite | Next |
|---|---:|---:|
| First visible heading | 1.96 s | 0.24 s |
| Usable first-message input | 5.40 s | 1.31 s |
| LCP by interaction | 5.12 s | 0.90 s |
| Script transfer up to input readiness | 1,031,331 B | 153,690 B |
| Completed API reads up to input readiness | 3 | 1 |

The transfer difference includes delivery configuration. A separate cold-profile diagnostic captured identity encoding with `no-store, no-transform` on the three initial Vite scripts and Zstandard with `private, max-age=31536000, immutable` on eight Next scripts. Their decoded totals were 1,030,431 and 483,816 bytes, respectively. Transfer and timing figures describe the tested proxy configuration. The diagnostic measured decoded size and response headers under that configuration.

The signed-in comparison used two batches of eight concurrent profiles per frontend, the normal browser HTTP cache within each fresh profile, two fixture Relay host connections, matching container limits and the same deterministic model. The accounts began with valid synthetic sessions, 500 test credits and the provider agreement. The test separates submit latency, quote latency and provider-response timing. All 32 journeys made one quote and one generation POST, recovered one saved reply after reload, and reconciled one provider call and one settlement. Cross-account reads returned no generation data. All four batches finished with zero outstanding holds, logged database waits, task refusals, OOMs and Relay timeouts. The fixtures and their volumes were removed.

| Median of 16 signed-in journeys per frontend | Vite | Next |
|---|---:|---:|
| Character navigation to filled input | 7.51 s | 1.69 s |
| Submit to chat URL | 0.78 s | 4.74 s |
| Submit to quote request | 1.98 s | 6.42 s |
| Quote request duration | 0.34 s | 0.24 s |
| Generation POST to full reply event | 1.19 s | 0.78 s |
| Submit to visible first reply | 3.74 s | 7.80 s |
| Sum of input and submit phases, excluding the synchronization pause | 11.27 s | 9.43 s |

The combined phases were 16.4% shorter on Next. The post-submit wait was 4.06 s longer and was longer in both batches. The difference accumulated before the quote request, with most of the gap already present at the chat URL. The current signed-in handoff opens the shared character profile through the App Router, and that view waits for its catalog before creating the session. Keep the post-submit regression open in the UX criteria while tracing that transition. The test has established sessions, so real OAuth time remains outside these figures.

Run `python .artifacts/next-chat-load-frontend-comparison/compare.py guest` and then the same command with `signed-in` and `delivery`. The three JSON reports are in that directory. The diagnostic records encoded and decoded script bytes with their effective response headers.

### Direct Cloud chat start experiment

Build `Rut_YrkeVp6BdwYj0xCvZ` let a signed-in visitor start an official character's session from the public composer when both the browse and chat groups were assigned to Next. The prototype used the existing FastAPI settings and greeting APIs with an explicit owner header, then entered the chat document with the shared owner-scoped first-message state. The Windows Caddy and Chromium suite forwarded a settings write and dropped its response. The browser retained the draft, retried the same session ID, and generated once after navigation. It settled one operation for that send and recovered the saved reply after reload. The fixture also passed its login, consent, interruption, account and target-switch checks.

| Median across two eight-profile batches per Next build | Current profile handoff | Direct start experiment |
|---|---:|---:|
| Character navigation to filled input | 1.81 s | 1.89 s |
| Submit to chat URL | 5.19 s | 5.01 s |
| Submit to quote request | 6.87 s | 8.02 s |
| Submit to visible first reply | 8.26 s | 10.30 s |
| Resource requests served by the browser HTTP cache | 20 | 11 |

The completed Linux batches used the same mobile shaping, resource limits, mock model and two fixture Relay connections, in current, direct, direct, current order. All 32 completed journeys had one quote, one generation, one saved reply and one settlement. The initial final current-build batch stalled after entering the character handoff URL and hit the navigation deadline. Its diagnostic read also failed. A fresh run of the same batch completed all eight journeys. The table uses the four complete batches.

A separate one-profile trace placed the chat document request at 1.97 s on the current build and 1.66 s with direct start. Its quote requests began at 3.29 and 3.95 s, respectively. The direct-start import referenced five JavaScript chunks totaling about 139 kB before compression, and the chat document still loaded the runtime after navigation. Treat the lower browser-cache reuse and the document-to-quote delay as leads for the next transition change.

The worktree was restored to the 982 source files verified against `NLk5JdM5dHRxRmvXJMer4`. That build and its companion recovery bundle were kept for handoff at that point. The experiment's release archive, build, worker and browser log are retained in `.artifacts/next-direct-start-release/` for reproduction. To reproduce the measured sequences with the recorded images, run `python .artifacts/next-direct-start-comparison/compare.py` with `before 1`, `after 1`, `after 2` and `before 2`, then with `before 1 --trace` and `after 1 --trace` for the diagnostic pair. The JSON files are in the same directory as the driver.

### Same-document Cloud chat handoff

Build `AF2Z9Z_woYKPcdPMYAW_n` keeps the existing shared character profile and session setup. When the authenticated Cloud profile is delivered by Next and its route assignment also enables Next chats, it saves the first line in the existing conversation draft and enters the chat through App Router. The automatic-send marker lives in the current document, matches the account, destination and exact draft, and can be consumed once. An interrupted navigation that opens a new document preserves the message as an editable draft. The direct document handoff remains available for other route assignments and failed draft staging.

The production Next and Vite builds passed, with 54 focused frontend tests. Windows Caddy and Chromium observed React Server Component responses for both the character and chat transitions, with zero document requests between them. The fixture saw one first message after automatic send and after reload. Login, account and destination checks, generation interruption and recovery, ledger, route rollback and offline restart also passed.

The controlled Linux test kept the images, route matchers, browser cache policy, mock provider and workload fixed. Only the fixture's chat-delivery header changed between the two modes. It ran two eight-profile batches per mode in document, App Router, App Router, document order. The trace classified the chat request in every profile. All 32 sends generated, persisted and settled once. The test confirmed owner isolation and no outstanding holds, database waits, task-limit refusals, OOMs, unexpected restarts or Relay timeouts in the completed run.

| Median across 16 completed profiles per transition | Document navigation | App Router |
|---|---:|---:|
| Submit to quote request | 6.19 s | 6.04 s |
| Submit to visible first reply | 7.65 s | 7.40 s |
| JavaScript requests after submit, including cache hits | 28 | 13 |

The first comparison's reply medians were 7.77 and 7.21 s. The reverse comparison's medians were 7.46 and 7.81 s. The direction of the reply-time difference varied. App Router consistently avoided a document reload and the pooled request count fell by 15. Keep the end-to-end reply latency open in the UX comparison with Vite.

An earlier fixture run at a 96 MiB Caddy limit stopped with `OOMKilled=true` and exit 137. The completed control used the same 192 MiB Caddy limit in every batch, observed a maximum Caddy cgroup peak of 137.42 MiB, and retained the other CPU, memory and task limits. This limit describes the test fixture. The mixed-build attempt at 96 MiB completed one predecessor batch after a retry and both new-build batches. Its final predecessor batch timed out twice, so the control provides the paired measurements above. The failed control and successful retry are in `control.log` and `control-192.log` under `.artifacts/next-same-document-comparison/`.

Run `python .artifacts/next-same-document-comparison/control.py --proxy-mib 192` using the installed Playwright Chromium and the `:capacity-same-document` images. The per-profile report is `same-build-control-192.json`. Use the verified release and recovery archives below for this candidate.

| Local bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-same-document-release/kyalulu-cloud.tar.gz` | `c40dec2ad10cd38f4cdf` | `310b267b1d380b1e7a799c013a18629bf3723149d10d491c3830fd81937c359e` |
| `.artifacts/next-same-document-recovery/kyalulu-cloud.tar.gz` | `4a1c2261e932662dac37` | `03c38d35e59f31cdbaabee44a02e8662716a6ca30bb59775d580aef9c18c2e5d` |

Both archives passed SHA-256, canonical Relay origin and 984-file worktree verification. The release retains six prior worker inventories including the immediate predecessor. The companion also retains the new worker's immutable files. The packaged FastAPI and proxy files match the preceding release byte for byte.

The exact Linux image pair passed 80 route-switch combinations and 235 HTTPS probe observations. The probe rejected a deliberate wrong-wave check. Proxy rollback and replacement with the companion Cloud image kept the same authenticated history and draft. The probe also checked the held chunk, source offer and recovery worker. The fixture removed its containers, networks and volumes. Reproduce with `python .artifacts/next-same-document-linux-rollout/rehearse.py` and the recorded release images, Relay `:capacity` image, Caddy 2.10.2 and `kyalulu-cloud-local:same-document-recovery` built from the extracted recovery archive. The results are in that driver's directory.

Windows desktop Chrome also upgraded the installed worker from `6a8a2c54f0516b83e8b9` to `c40dec2ad10cd38f4cdf`, ran a real offline WebGPU GGUF turn from five preverified shards, and recovered the same saved reply and generation ID after a fresh offline process. It applied the companion worker and checked the held chunk and outbox. The first attempt under concurrent local test activity stopped before a receipt was available. The standalone repeat with identical artifacts completed, with one worker generation and zero worker errors. The initial failure's cause remains unverified. The two transcripts are `offline-gguf-chrome.log` and `offline-gguf-retry.log` in `.artifacts/next-same-document-release/`. Use this archive pair for local handoff. Staging, the physical-device upgrade and the authorized production wave remain outstanding.

### Cloud quote with a captured history revision

Build `nikGQ17a4kd-d5k3kDhmt` was built from the working tree based on `4f24140`. It uses `quote_resolves_history` to opt into `POST /api/cloud/quotes?resolve_history=true`. FastAPI resolves the conversation and computes its revision from the same SQLite snapshot. The quote binds that revision to its request fingerprint. The client sends the quoted revision with the generation request. A stale or missing revision is rejected before provider dispatch and settlement. The split lookup stays available for older clients and servers. The send still saves conversation settings before requesting the quote.

The production Next and unified Vite builds passed, along with 96 focused Python tests and 48 focused frontend tests. Windows Caddy and Chromium confirmed that the follow-up send used the quoted revision and skipped the context GET. The coexistence suite passed the consent, interruption, regeneration, branch, deletion, ledger, rollback and offline restart checks. The first consent test failed because its route glob skipped the query string. The passing rerun matches the request path and checks the same consent UI. Its transcript is `.artifacts/next-quote-history-release/coexistence-rerun.log`.

The Linux comparison held the Next and FastAPI code, App Router navigation, cache policy and mock provider constant. It changed only the capability advertised to the client. Four batches ran eight signed-in Chromium profiles each in split, combined, combined, split order, with two fixture Relay Host sockets active. Caddy had a 192 MiB limit in both arms. The trace labels the split arm `next-document` as an inherited fixture name. All chat transitions used App Router.

| Median across 16 profiles per arm | Split lookup | Combined quote |
|---|---:|---:|
| History context GETs per send | 1 | 0 |
| Submit to quote request | 6.31 s | 6.33 s |
| Quote fetch | 320 ms | 314 ms |
| Submit to visible first reply | 7.96 s | 7.75 s |

The first pair's reply medians were 7.96 and 7.99 s. The reverse pair's were 8.04 and 7.75 s when expressed in split and combined order. Every combined send avoided one GET. The end-to-end latency difference varied across the two pairs and leaves the matched Next-versus-Vite reply criterion open. All 32 journeys produced one browser generation POST, one provider call, one persisted reply and one settlement each. There were zero outstanding holds, measured database contention waits, Relay errors, OOM kills or unexpected restarts. The disposable stack was removed.

Reproduce the comparison with `python .artifacts/next-quote-history-comparison/control.py --proxy-mib 192`, installed Playwright Chromium and the `:capacity-quote-history` images. The results are in `same-build-control-192.json`. The comparison used the earlier packaging of the same runtime and web files. The verified archives below differ from that packaging in the corresponding-source archive, which now includes the corrected browser test.

| Local bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-quote-history-release-verified/kyalulu-cloud.tar.gz` | `c346544239e00a6dc7fb` | `f63f205ae21d1cddb7f4cb26eaaa40303756fc8a665746b89289386af7eae3fe` |
| `.artifacts/next-quote-history-recovery-verified/kyalulu-cloud.tar.gz` | `570e7a38ac3a5da2541f` | `a9ca1f436d44d08d4a60f186391436c31b5a2f8a43bccf8464564a121c82e9b5` |

Both archives passed verification of their full manifests, exact hashes, `https://relay.kyalulu.com` and 984 worktree files. The release retains seven prior worker inventories, including `c40dec2ad10cd38f4cdf` from build `AF2Z9Z_woYKPcdPMYAW_n`. The companion also keeps the new worker's immutable assets.

The verified archives passed the loopback Linux rollout rehearsal with 80 route-switch combinations and 235 successful HTTPS probe observations. The deliberately wrong wave failed its probe. Both the proxy rollback and the companion image swap preserved the same authenticated history and draft. The rehearsal also verified the running bundle files, corresponding source, a held predecessor chunk and the companion worker. Next and Cloud ran as non-root with read-only roots. The stack removed its disposable containers, networks and volumes. The record is `.artifacts/next-quote-history-linux-rollout/results.json`.

Reproduce with `python .artifacts/next-quote-history-linux-rollout/rehearse.py` using the installed Playwright Chromium. Build `kyalulu-online-local:capacity-quote-history-final` from the extracted release's `online` directory with the recorded `NODE_VERSION` and `NEXT_BUILD_ID` arguments. Build `kyalulu-cloud-local:capacity-quote-history-final` and `kyalulu-cloud-local:quote-history-recovery-final` from the roots of the respective extracted bundles. The fixture also uses `kyalulu-relay-local:capacity` and Caddy 2.10.2.

Desktop Chrome upgraded the installed worker from `c40dec2ad10cd38f4cdf` to `c346544239e00a6dc7fb` and retained the same offline conversation, draft and pending outbox. The fixture verified five catalog GGUF shards by SHA-256 before importing them into a disposable browser profile. A real offline turn committed an assistant message and generation ID, and a fresh offline browser process recovered both. The companion worker `570e7a38ac3a5da2541f` preserved the committed result and outbox, and the held Next chunk remained addressable. The migration document kept its separate isolation policy. The transcript is `.artifacts/next-quote-history-release-verified/offline-gguf-chrome.log`.

Run `python tests/e2e_next_device_upgrade.py --old .artifacts/next-same-document-release/package/web --new .artifacts/next-quote-history-release-verified/package/web --rollback .artifacts/next-quote-history-recovery-verified/package/web --channel chrome --weights VERIFIED_SHARD_DIRECTORY`. Use the verified archive pair above for local handoff. Keep the legacy Mobile import and sync-conflict evidence attached to their earlier tested builds. Staging, physical-device acceptance and a production observation window remain pending.

#### Signed-in Next and Vite comparison on this candidate

The exact Linux release images ran four batches of eight signed-in sessions in Vite, Next, Next, Vite order. Both frontends used the same source bundle, combined quote, deterministic provider and target character. Each profile was fresh, with Chromium set to 393 × 852 CSS pixels, DPR 2, 80 ms network latency, 2 Mbps down and 750 kbps up. Service workers were blocked and browser HTTP caching was available during the journey. Both arms used the same container limits and two fixture Relay Host sockets per batch.

| Median across 16 profiles per frontend | Vite | Next.js |
|---|---:|---:|
| Open character page to usable first-message input | 9.07 s | 1.79 s |
| Submit to chat URL | 0.86 s | 4.73 s |
| Submit to quote request | 2.04 s | 6.27 s |
| Submit to visible first reply | 3.82 s | 7.96 s |
| Per-profile sum of input and submit phases | 13.08 s | 9.72 s |

In the paired runs, Vite reply medians were 3.91 and 3.80 s, and Next medians were 7.91 and 8.04 s. The Next profile handoff request began 145 ms after submit at the median, and most of the reply delay was already present when the chat URL appeared. Quote fetch medians were 439 and 229 ms in Vite and Next. The total measured phases favor Next, while the post-submit regression remains open for cutover. Every journey produced one browser generation POST, one provider call, one persisted reply and one settlement. All four batches ended with zero holds, and the test removed the disposable stack.

Run `python .artifacts/next-quote-history-frontend-comparison/compare.py signed-in` with `tests` on `PYTHONPATH`, the installed Playwright Chromium and the exact Linux release images named above. Review `signed-in.json` in the same directory. Use the separate input, submit and quote timings to localize future changes to the conversation entry flow.

### Official character setup from the public card

Build `OeDXcPpSxN-a8y7wkDwhC` carries the official general-audience character's opening fields in the existing App Router response for a conversation handoff. The public API exposes the greeting choices and recommended temperature for that character when requested. The default card fields stay the same. FastAPI still checks access and saves the conversation through the existing settings and greeting APIs. The browser checks the one-time transfer against the current account and character before using these fields. The full profile loads when the transfer or opening fields are unavailable, including with the previous API version.

Both production builds, Web type checking, 59 Python tests and 16 frontend tests passed. Windows Caddy and Chromium confirmed that the first settings write preceded any full catalog reads. The browser also verified both App Router transitions, one initial generation, one saved first message after reload, account and execution target isolation, and the existing Cloud consent, interruption and rollback checks. See `.artifacts/next-character-opening-release/coexistence.log`.

The Linux comparison held both application images, route ownership, mock provider, browser cache policy, profile settings and container limits constant. The fixture removed the opening flag from the private loopback request in the control arm. Four eight-account batches ran in full catalog, opening fields, opening fields, full catalog order. Both arms used App Router. The trace labels the control `next-document` because of the inherited fixture convention.

| Median across 16 profiles per arm | Full catalog | Opening fields |
|---|---:|---:|
| Catalog and session-list reads before setup | 3 | 0 |
| Submit to first chat settings request | 3.77 s | 2.14 s |
| Submit to chat URL | 4.69 s | 4.48 s |
| Submit to visible first reply | 7.53 s | 7.18 s |

The two reply comparisons ran in opposite directions. The first pair recorded 8.03 and 7.18 s and the reversed pair recorded 6.92 and 7.19 s when expressed in full-catalog then opening-fields order. In the full-catalog batches, medians between the settings request and the subsequent greeting request were 474 and 389 ms. In the opening-fields batches they were 2.15 and 2.06 s. The new order reliably starts setup earlier. Separate the cold account database initialization, settings validation and backup work in a server trace before choosing the next optimization. The existing matched Next-versus-Vite first-reply criterion remains open.

All 32 sends produced one generation, one persisted reply and one settlement each, with zero outstanding holds. No measured database contention waits, Relay errors, OOM kills or extra restarts were observed. The fixture cleaned up its temporary stack. Reproduce with `python .artifacts/next-character-opening-comparison/compare.py`, the installed Playwright Chromium and the `:capacity-character-opening` Linux images. The per-profile data are in `same-build-control.json`.

| Local bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-character-opening-release/kyalulu-cloud.tar.gz` | `e6c0b264912ba09873f4` | `2b1222bdaa2f27778f42e0d3fe042daefb317cdaf1ffcc91a25563b4c7b52a1d` |
| `.artifacts/next-character-opening-recovery/kyalulu-cloud.tar.gz` | `5867936eb8f5922e1421` | `0cdd0bef1c5f282dc69defe70f7a8921b0ae73d90819be3659dd5598a80117d4` |

Both archives passed checks of their full manifests, exact hashes, `https://relay.kyalulu.com` and 984 worktree files. The release retains eight previous worker inventories. The companion retains the release worker's immutable assets as well.

The paired Linux images passed 80 route-switch combinations and 235 successful HTTPS observations. The deliberately mismatched wave returned the expected failure. Proxy rollback and the companion image preserved the authenticated history, draft and held chunk, and the fallback served the companion's exact worker and corresponding source. The temporary stack was removed. Run `python .artifacts/next-character-opening-linux-rollout/rehearse.py` with the `:capacity-character-opening` Next and Cloud images and `kyalulu-cloud-local:character-opening-recovery` built from the extracted recovery root. The fixture uses the existing `kyalulu-relay-local:capacity` and Caddy 2.10.2 images. The report is `.artifacts/next-character-opening-linux-rollout/results.json`.

Desktop Chrome upgraded the installed worker from `c346544239e00a6dc7fb` to `e6c0b264912ba09873f4`. The browser preserved the conversation, draft and pending outbox, ran an offline turn with five verified GGUF shards, and recovered the committed reply by generation ID in a fresh offline process. Applying the companion worker `5867936eb8f5922e1421` preserved the saved reply, the pending outbox and the held chunk. The separate migration document kept its isolation policy. Use this archive pair for local handoff. The transcript is `.artifacts/next-character-opening-release/offline-gguf-chrome.log`.

Reproduce with `python tests/e2e_next_device_upgrade.py --old .artifacts/next-quote-history-release-verified/package/web --new .artifacts/next-character-opening-release/package/web --rollback .artifacts/next-character-opening-recovery/package/web --channel chrome --weights VERIFIED_SHARD_DIRECTORY`. Keep the prior bundles' Mobile import and sync-conflict evidence attached to those builds. The remaining release gates include the first-reply UX criterion, designated staging, physical-device acceptance and the authorized production observation window.

### Atomic Cloud database initialization

The loopback diagnostic on build `OeDXcPpSxN-a8y7wkDwhC` timed 16 signed-in journeys, eight per handoff mode. The account profile request started the first initialization in every account. Schema initialization took medians of 2.63 s with the full catalog and 2.25 s with the earlier settings dispatch. In the latter group the median settings-to-greeting interval was 2.03 s. Separate spans recorded authentication, eligibility, prompt validation, storage usage, backup and settings persistence. The in-process measurements excluded browser and proxy scheduling time. Reproduce on the previous Cloud image with `python .artifacts/next-character-opening-comparison/compare.py --profile-settings`. The trace is `settings-phases.json` in that directory.

The new Cloud image runs the existing tenant schema and column migrations in one SQLite transaction. The DDL, columns and defaults are the same. Initialization in the shared local runtime continues to use its previous DDL path. The commit happens after the last migration. The rollback test injected an error after the schema and one column had been applied, then verified the empty database and a successful retry. The 62 Python checks also exercised reuse, replacement, legacy backup migration and recovery after a failed migration.

The same-build Docker comparison used the new Cloud image in both arms. A fixture-only header selected schema autocommit or an explicit transaction. The Next application, account setup, opening-fields handoff, Caddy limits, provider and browser conditions were fixed. Four eight-profile batches ran in autocommit, transaction, transaction, autocommit order. Cold schema timings were selected from the requests that also ran interrupted-generation recovery, yielding 16 per arm.

| Median across 16 profiles per arm | Autocommit | One transaction |
|---|---:|---:|
| Cold tenant schema initialization | 2.38 s | 146 ms |
| First settings request inside FastAPI | 2.25 s | 399 ms |
| Browser settings request to greeting request | 2.26 s | 426 ms |
| Submit to chat URL | 4.74 s | 2.57 s |
| Submit to visible first reply | 7.46 s | 5.90 s |

The paired reply medians were 7.86 and 5.90 s in the first pair and 7.16 and 5.90 s in the reversed pair, expressed in autocommit then transaction order. Each batch initialized eight schemas and settled eight generations. All 32 journeys persisted one reply each and left zero outstanding holds. The fixture removed its containers, volumes and networks. Reproduce with `python .artifacts/next-character-opening-comparison/compare.py --schema-transaction` and review `schema-transaction-control.json`. Use `kyalulu-online-local:capacity-character-opening`, the installed Chromium and `kyalulu-cloud-local:capacity-schema-transaction` built from the extracted current release root.

| Local bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-cloud-schema-transaction-release/kyalulu-cloud.tar.gz` | `e6c0b264912ba09873f4` | `e95e4427357aa6b290f9c1c8229f602c878edc6c16a04e91566e1444a62f75b6` |
| `.artifacts/next-character-opening-recovery/kyalulu-cloud.tar.gz` | `5867936eb8f5922e1421` | `0cdd0bef1c5f282dc69defe70f7a8921b0ae73d90819be3659dd5598a80117d4` |

The release verifier checked 818 archive members, 984 corresponding-source files and the exact Relay origin. The recovery archive was rechecked against its original hash and manifest. It contains the previous FastAPI version. The two release manifests differ in `runtime/python/storage/db.py`, the source archive and the retention metadata. The 672 `web/` and `online/` files, including the build ID and service worker, match the previous release byte for byte. That is the frontend and worker pair exercised by the desktop Chrome offline generation and rollback above.

#### Signed-in Next and Vite on the atomic initialization release

The same production Cloud image with atomic initialization served both frontends. Next.js and Vite used the same fixture accounts, mock provider, hash-verified release and 192 MiB Caddy cap. Four batches of eight fresh Chromium profiles ran in Vite, Next, Next, Vite order using the same phone viewport, network shaping and cache policy as the earlier signed-in comparison.

| Median across 16 profiles per frontend | Vite | Next.js |
|---|---:|---:|
| Open character page to usable first-message input | 5.98 s | 1.74 s |
| Submit to chat URL | 0.82 s | 2.74 s |
| Submit to quote request | 1.85 s | 4.11 s |
| Submit to visible first reply | 4.07 s | 5.88 s |
| Per-profile sum of input and submit phases | 10.08 s | 7.59 s |

Vite's reply medians were 4.85 and 3.23 s. Next's were 5.89 and 5.66 s. The submission gap remains in both batch pairs. Most of the pooled difference was already present when Next reached the chat URL. The median from generation dispatch to the first reply body was 1.66 s on Vite and 1.02 s on Next in this run. Investigate the browser handoff to chat before changing the provider path. All 32 journeys produced one persisted reply and settled once, with zero outstanding holds. Reproduce with `python .artifacts/next-cloud-schema-transaction-frontend-comparison/compare.py`. Its report is `signed-in.json`.

The exact backend image and previous recovery image passed the Linux loopback rollout: 80 route-switch combinations and 235 successful HTTPS observations, plus the expected failure for a deliberately mismatched wave. The old FastAPI image opened the same authenticated conversation after the new writer stopped, preserving its history and draft. The operator probe checked the exact source and worker from each selected archive and the held Next asset. The fixture removed its disposable stack. Run `python .artifacts/next-cloud-schema-transaction-linux-rollout/rehearse.py` with the images above, `kyalulu-cloud-local:character-opening-recovery`, `kyalulu-relay-local:capacity` and Caddy 2.10.2. The report is `.artifacts/next-cloud-schema-transaction-linux-rollout/results.json`. Use this archive pair for the local handoff. The remaining gates are the first-reply criterion, designated staging, physical-device acceptance and the authorized production rollout and retirement.

### Direct App Router start from the character composer

The transaction-enabled baseline placed the first settings request at 1.62 s after submit. Its trace showed the profile RSC request, eight shared client chunk requests, the runtime status check and the character view's chunks before that write. The direct start experiment uses the existing public character opening fields and shares the session settings, optional persona resolution and greeting path with the existing runtime. The public composer rechecks the Cloud account and both route switches, then attaches the verified owner scope to each request. The FastAPI boundary still owns authorization and all writes. The owner-scoped draft and one-time first-send marker carry the message into the same App Router document. Guest, empty-draft and mixed-route starts use the shared profile handoff.

The first variant (`yZafxlbeVTNEdIqrEjSVI`) loaded chat JavaScript while the session writes were in flight. The same-build loopback control used four eight-profile batches in profile, direct, direct, profile order. A browser fixture withheld the chat delivery flag only from status reads on the initial public page in the control arm. Both chat transitions stayed in App Router and HTTP caching remained active. Median submit-to-first-settings went from 1.61 s to 144 ms. The reply median was 5.58 s through the profile and 5.56 s directly. The paired reply medians were 5.90 and 5.14 s in the first pair and 5.27 and 6.49 s in the reversed pair, expressed in profile then direct order. The two direct batches waited a median of 1.22 and 1.91 s between the settings and greeting requests, compared with 324 and 383 ms in the profile batches. The first variant remains an experiment. See `.artifacts/next-direct-app-router-comparison/same-build-control.json`.

Build `K-uQN_p5NFFDJzZMymmPh` completes the settings and greeting writes before starting chat module loads alongside the route transition. Web type checking, 40 focused frontend tests and both frontend production builds passed. The Windows browser fixture committed the initial settings write and dropped its response. The composer retained the text and retry used the same session ID. The completed send used one quote and one generation. The saved reply appeared once after reload. Account and execution-target switching, consent, interruption recovery and route rollback passed. See `.artifacts/next-direct-app-router-write-first-release/coexistence.log`.

| Same build, medians across 16 profiles per arm | Profile handoff | Direct start after writes |
|---|---:|---:|
| Submit to first settings request | 1.89 s | 139 ms |
| Settings request to greeting request | 303 ms | 717 ms |
| Submit to chat URL | 2.66 s | 1.89 s |
| Submit to quote request | 4.03 s | 3.65 s |
| Submit to visible first reply | 5.51 s | 5.59 s |

Chat URL arrival was earlier with direct start in both pairs. Reply medians were 5.49 and 5.20 s in the first pair and 5.54 and 6.81 s in the reverse pair, expressed in profile then direct order. The direct route removes the intermediate navigation and starts the settings request earlier. The overall first-reply effect remains inconclusive. Both arms used the same mock provider and browser network profile. Every one of the 32 journeys produced one stored reply and one settlement, with zero outstanding holds. The fixture removed the temporary stack. Run `python .artifacts/next-direct-app-router-comparison/compare.py --write-first` with the `:capacity-direct-app-router-write-first` images and Playwright Chromium. The report is `write-first-control.json`.

#### Signed-in Next and Vite before deferring chat rendering dependencies

The Vite and Next comparison used the same candidate archive, configured Caddy, fresh shaped mobile profiles and deterministic provider. It ran in Vite, Next, Next, Vite order, with eight profiles per batch. The added observer waited for the chat textarea to become visible and recorded its elapsed time from the submit interaction. The prior comparison tracked arrival at the URL.

| Median across 16 profiles per frontend | Vite | Next.js |
|---|---:|---:|
| Open character page to usable first-message input | 5.95 s | 1.77 s |
| Submit to chat URL | 0.75 s | 2.14 s |
| Submit to visible chat textarea | 0.91 s | 3.35 s |
| Submit to visible first reply | 3.27 s | 5.57 s |
| Per-profile sum of input and submit phases | 9.23 s | 7.42 s |

Vite's reply medians were 3.29 and 3.24 s. Next's were 6.50 and 5.36 s. The 2.44 s pooled gap before the textarea was visible identifies a user-visible delay during the chat transition. Keep the textarea and reply as separate acceptance measurements. The temporary stack also ran one signed-in visit with only the official character pilot enabled. The public page came from Next, one document handoff reached Vite chat, and the correct reply persisted and settled once. Across all 33 journeys there were zero outstanding holds. Reproduce with `python .artifacts/next-direct-app-router-frontend-comparison/compare.py`. The report is `signed-in.json` in that directory.

| Local bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-direct-app-router-write-first-release/kyalulu-cloud.tar.gz` | `d5ab1889a7a0a24ee62a` | `cf7c422b1bca3ac0f28e8946fb956b29deab76e0cd3b1ff02d5ce5af6b232026` |
| `.artifacts/next-direct-app-router-recovery/kyalulu-cloud.tar.gz` | `47d592414ddc09e01c5c` | `f4f9a7c366fa022adeb5b3356ed5227f99e035665e60db1e141fe9c795acfd01` |

The verifier checked the exact archive hashes, `https://relay.kyalulu.com`, 921 release members, 663 recovery members and 986 corresponding-source files in each archive. The release retains nine prior worker inventories. The recovery archive also contains the new worker's held immutable assets.

All 111 FastAPI runtime files matched the preceding release byte for byte. The exact Linux release and recovery images passed 80 route-switch combinations and 235 successful HTTPS observations. The intentionally wrong wave failed as expected. Proxy rollback and the recovery image preserved the same authenticated history and draft, and the probes checked the worker, corresponding source and held assets. The fixture removed its temporary stack. Run `python .artifacts/next-direct-app-router-linux-rollout/rehearse.py` with the exact `:capacity-direct-app-router-write-first` images, `kyalulu-cloud-local:direct-app-router-recovery`, `kyalulu-relay-local:capacity` and Caddy 2.10.2. See the driver's `results.json`.

Desktop Chrome applied worker `d5ab1889a7a0a24ee62a` over `e6c0b264912ba09873f4` and retained the existing offline conversation, draft and outbox. It ran a true offline GGUF turn from five verified shards and recovered the saved reply by generation ID in a fresh offline browser. Recovery worker `47d592414ddc09e01c5c` retained the same result, pending outbox and held Next asset. The migration document kept its separate isolation policy. Run `python tests/e2e_next_device_upgrade.py --old .artifacts/next-cloud-schema-transaction-release/package/web --new .artifacts/next-direct-app-router-write-first-release/package/web --rollback .artifacts/next-direct-app-router-recovery/package/web --channel chrome --weights VERIFIED_SHARD_DIRECTORY`. The transcript is `.artifacts/next-direct-app-router-write-first-release/offline-gguf-chrome.log`.

This pair verifies direct navigation and same-tab retry and serves as the predecessor in the following comparison.

### Keep the chat composer usable while Markdown loads

Build `4MsRtcZ_x4bZO0Hin-9Kb` loads the Markdown renderer when a message needs it. The conversation shows literal text within the existing speaker and narration layout while the script loads. Visual-novel mode and portable presets load on use. An official character chat can open without loading the portable library client. Both production builds, Web type checking and 53 focused frontend tests passed. Vite reported a bundling warning because other screens still import the Markdown renderer directly.

Windows Chromium behind Caddy opened the signed-in journey in a fresh profile with service workers blocked. The test held the 144,625-byte Markdown parser response. The composer became editable and the existing message showed as literal text while the response was held. Releasing the response restored formatted markup. The same run covered a dropped settings response followed by a same-session retry, one quote, one generation and one stored copy of the first message. The mobile-sized preset sheet loaded its library when opened and closed with Escape. The persistent-profile checks covered account changes, interruption, regeneration, ledger settlement, route rollback and a separate offline restart. See `.artifacts/next-chat-lazy-release/coexistence-cold.log`.

The signed-in Linux comparison used disposable accounts, the same deterministic provider, Chromium 151.0.7922.34 at 393 × 852 CSS pixels and the shaped network at 80 ms latency, 2 Mbps down and 750 kbps up. Each measured batch had eight concurrent browser profiles and two active fixture Relay host sockets. Profiles started fresh and used normal HTTP caching during the journey. Caddy was capped at 192 MiB. Next builds ran in before, after, after, before order. The two after runs also exercised Vite in opposite order relative to Next. A separate character-only visit verified the single document handoff to Vite chat.

| Median across 16 profiles per column | Next before | Next after | Vite after |
|---|---:|---:|---:|
| Character page open to usable input | 1.81 s | 1.81 s | 6.07 s |
| Submit to chat URL | 2.11 s | 1.88 s | 0.48 s |
| Submit to visible chat textarea | 3.36 s | 2.85 s | 0.82 s |
| Submit to visible first reply | 4.92 s | 5.07 s | 2.93 s |
| Submit to formatted first reply | 5.08 s | 5.18 s | 3.11 s |
| Per-profile sum of input wait and visible-reply wait | 6.64 s | 6.85 s | 8.97 s |

The paired textarea medians changed from 3.40 to 2.42 s and from 2.90 to 3.10 s. The visible-reply medians increased in both pairs, from 5.09 to 5.36 s and from 4.65 to 4.92 s. The browser proof establishes that the composer can open independently of Markdown delivery. The load comparison shows a pooled textarea gain with mixed batch results and no first-reply gain. Against Vite in the same release, the Next textarea still appeared 2.03 s later after submit and the visible reply appeared 2.14 s later. The initial input appeared 4.26 s earlier in Next. The median measured start of generation was 3.94 s in Next and 1.78 s in Vite. From the start of that request to visible reply, the per-profile medians were 1.22 and 1.13 s. The longer wait accumulates primarily before the generation request.

In the old Next traces, the Markdown parser request began at least 1.67 s before the composer was observed. In the new traces its start was within 204 ms of that observation. Decoded file sizes for distinct Next scripts requested from submit through the composer observation had batch medians of 705,138 bytes in both old batches and 547,580 and 694,720 bytes in the new batches. These are sizes on disk for requests that had started by the observer's cutoff. Transfer sizes and download completion times are separate measurements.

All 49 journeys reconciled one persisted reply and one test settlement per visit, with zero outstanding holds and no journey errors. Reproduce with `python .artifacts/next-chat-lazy-comparison/compare.py before 1`, followed by `after 1`, `after 2` and `before 2`. Use the `:capacity-direct-app-router-write-first` and `:capacity-chat-lazy` image pairs and the same installed Playwright Chromium. The four JSON reports retain the sanitized phase timing and ledger evidence. The fixture removed all four test projects.

| Local bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-chat-lazy-release-verified/kyalulu-cloud.tar.gz` | `147a2f4810da97dedaab` | `34d4040c34ff63f2a25bad78c78b991d18ec6c08c948cf3de9e9ca5045c9d18f` |
| `.artifacts/next-chat-lazy-recovery/kyalulu-cloud.tar.gz` | `abaf6e02f40324431a85` | `3d8609e77ef374fd9fe37095a42ed37210dd4f56b9420c1303d9c3f6c52d3e05` |

The verifier matched the archive hashes, pinned `https://relay.kyalulu.com`, checked 977 release members and 712 recovery members, and compared 987 corresponding-source files per archive. All 832 online and Web members compared with the measured bundle matched. Each bundle's 111 FastAPI runtime members matched the predecessor. The release retains ten prior worker inventories and the recovery bundle retains those ten plus the new worker's hashed assets.

The Linux Docker Desktop rehearsal ran the final artifacts behind Caddy 2.10.2 on loopback. It passed 80 switch combinations across 20 online routes and 235 HTTPS observations across the character pilot, phased cohorts, proxy rollback and companion recovery. A deliberate wrong-wave expectation failed as designed. The authenticated conversation and its draft survived both recovery paths. The fixture verified the worker, corresponding source and held immutable chunks, then removed the temporary project. Run `python .artifacts/next-chat-lazy-linux-rollout/rehearse.py` with `kyalulu-online-local:capacity-chat-lazy`, `kyalulu-cloud-local:capacity-chat-lazy-final`, `kyalulu-cloud-local:chat-lazy-recovery`, `kyalulu-relay-local:capacity` and the named Caddy version. The full probe report is `.artifacts/next-chat-lazy-linux-rollout/results.json`.

On Windows desktop Chrome, worker `147a2f4810da97dedaab` upgraded `d5ab1889a7a0a24ee62a`. The test rehydrated an existing offline conversation and ran a real GGUF turn from verified local shards. A fresh offline browser process found the committed reply and generation receipt under the original owner. Recovery worker `abaf6e02f40324431a85` retained that result, the pending outbox and a held Next asset. The migration document remained accessible with its separate isolation policy. Run `python tests/e2e_next_device_upgrade.py --old .artifacts/next-direct-app-router-write-first-release/package/web --new .artifacts/next-chat-lazy-release-verified/package/web --rollback .artifacts/next-chat-lazy-recovery/package/web --channel chrome --weights VERIFIED_SHARD_DIRECTORY`. The transcript is `.artifacts/next-chat-lazy-release-verified/offline-gguf-chrome.log`.

This build also passed pairing, PC approval and both active proxy switch directions through the loopback TLS Relay. The same conversation and draft recovered after reconnect. The two turns reached the PC exactly once each and issued zero direct Cloud requests. Run `python tests/e2e_next_remote.py --dist .artifacts/next-chat-lazy-release-verified/package/web --caddy CADDY --relay-origin https://relay.kyalulu.com`. The transcript is `.artifacts/next-chat-lazy-release-verified/remote-pc.log`.

The separate Cloud rollout test switched Caddy in both directions during an admitted generation with SSE interrupted. One arm reloaded while the turn was pending. The browser recovered the same conversations and the test reconciled three browser POSTs, three fixture model calls, three settlements and zero holds. Run `python tests/e2e_online_active_rollout.py --dist .artifacts/next-chat-lazy-release-verified/package/web --caddy CADDY`. The transcript is `.artifacts/next-chat-lazy-release-verified/active-cloud-rollout.log`.

The 393 px Chromium Mobile migration run used the prior fixture exporter and the new release. Consent cancellation, cross-origin copy, export and replay, corruption rejection and opening the migrated conversation after reload passed. The original IndexedDB and OPFS contents survived. The run recorded zero API requests, external requests and page errors. Use the earlier `tests/e2e_mobile_migration.py` command with this release's `package/web` as `--app` and a fresh output directory. The report is `.artifacts/next-chat-lazy-mobile-import/results.json`.

The Chromium sync-conflict runs passed from `.artifacts/next-migration-pages` with both `--sync-conflict pending` and `--sync-conflict previously-received`. The lost acknowledgment resulted in one branch and both histories survived. The test preserved the earlier branch's message IDs. An initial run using the companion recovery worker stopped at the starting-state assertion for a previously received branch. The documented older worker reproduced that state before exercising the new release. See `sync-legacy-pending.log` and `sync-legacy-previously-received.log` in the verified release directory.

This archive pair is the measured predecessor for the optional shell changes below.

### Load optional shell features when needed

Build `aHylT3KTo5z5G7kC3DETZ` loads search when opened, connection settings when authentication requires that screen, the paired-PC setup when that execution target is selected, and conversation save status when the information panel is visible. The background sync trigger loads its implementation after rendering can yield, with a one-second deadline for scheduling the initial attempt in browsers that support idle callbacks. The 15-second interval and reconnect triggers remain in place. Account changes and pending turns are still checked by the sync implementation. The FastAPI runtime matched all 111 files in the preceding candidate.

The two Next.js dynamic imports initiated after the official chat's session writes requested 532,670 distinct JavaScript bytes in the previous build and 415,371 in this build, as listed in each production loadable manifest. These are decoded file sizes before any browser caching or compression. The sync module can still download in the background when an eligible owner is present.

The Next and Vite production builds, Web type checking and 87 focused tests passed. Vite's bundler reported that other statically loaded routes also import connection settings and sync, limiting the split in that build. The local Windows Chromium check verified that Ctrl+K opens search, Escape returns focus to the chat composer, and the save destination and preset library are available when requested. The existing held-Markdown response, settings retry, account switch, publication visibility and offline restart checks also passed. The transcript is `.artifacts/next-shell-release/coexistence-shortcut.log`.

The loopback Linux comparison kept the same browser profile, traffic shaping, deterministic provider, accounts and resource limits as the previous signed-in measurement. Next builds ran in before, after, after, before order, with eight concurrent profiles per batch. Vite ran once before and once after the new Next build in the two after rounds. The character-only route again crossed one document boundary to Vite chat.

| Median across 16 profiles per column | Next before | Next after | Vite after |
|---|---:|---:|---:|
| Open character to usable input | 1.84 s | 1.84 s | 5.88 s |
| Submit to chat URL | 2.11 s | 1.75 s | 0.48 s |
| Submit to visible chat textarea | 3.14 s | 2.89 s | 0.83 s |
| Submit to generation request | 3.88 s | 3.88 s | 1.83 s |
| Submit to visible first reply | 5.47 s | 4.89 s | 2.91 s |
| Per-profile sum of input and visible-reply waits | 7.39 s | 6.66 s | 8.78 s |

The paired textarea medians changed from 3.87 to 2.86 s and from 2.87 to 2.90 s. The paired visible-reply medians changed from 6.11 to 4.71 s and from 4.94 to 5.07 s. The median span from completed greeting insertion to the first history request remained 1.82 s. The pooled reply median improved while the paired runs differed in direction and the generation request started at the same pooled median. The dependency reduction gives a smaller startup payload. A repeatable latency gain remains unconfirmed. In the same after release, Next still lagged Vite by 2.06 s to the textarea and 1.98 s to visible reply after submit.

All 49 journeys persisted one reply and settled once with zero outstanding holds and no journey errors. Run `python .artifacts/next-shell-comparison/compare.py before 1`, then `after 1`, `after 2` and `before 2` with the named images in the driver. The four JSON reports contain the sanitized timings, fixture accounting, browser version and limits. All four temporary projects were removed.

| Local bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-shell-release-verified/kyalulu-cloud.tar.gz` | `911f8e64d12ebdc77c5d` | `f2e0381392e7f029ce85088a91c4825b56b5981a00d3ecf323a58a79507a210b` |
| `.artifacts/next-shell-recovery/kyalulu-cloud.tar.gz` | `7238c4fb17f63c1808ea` | `3bf0f3ae02df041166e1da768656ab4cbb2ac9547e4010da2dced9e69b31512b` |

The verifier matched both archive hashes, pinned `https://relay.kyalulu.com`, checked 1,086 release members and 804 recovery members, and compared 988 corresponding-source files per archive. All 941 compared application members matched the measured bundle byte for byte. The release retains eleven older worker inventories, with the candidate's hashed assets also in the recovery bundle.

Linux Caddy 2.10.2 behind Docker Desktop passed 80 switch combinations across 20 routes and 235 successful HTTPS probe observations. The deliberate wrong-wave check failed as designed. Both the proxy rollback and the recovery image retained the authenticated history, draft and held asset. Run `python .artifacts/next-shell-linux-rollout/rehearse.py` with `kyalulu-online-local:capacity-shell`, `kyalulu-cloud-local:capacity-shell-final`, `kyalulu-cloud-local:shell-recovery` and `kyalulu-relay-local:capacity`. See `.artifacts/next-shell-linux-rollout/results.json`.

Windows Chromium passed the separate active Cloud and loopback paired-PC rollout suites for this build. The Cloud suite reconciled three browser POSTs, three fixture model calls, three settlements and zero holds. The PC suite recovered both pending turns after the two switches, with two PC submissions and zero direct Cloud requests. Both documented Chromium sync-conflict cases passed from `.artifacts/next-migration-pages`, including preserving the previously received branch's message IDs. The 393 px legacy Mobile import preserved the original IndexedDB and OPFS and reopened the migrated chat, with zero API requests, external requests and page errors. The logs are in `.artifacts/next-shell-release-verified/`. Reuse the prior section's commands with this candidate's `package/web` and the Mobile report at `.artifacts/next-shell-mobile-import/results.json`.

Desktop Chrome upgraded worker `147a2f4810da97dedaab` to `911f8e64d12ebdc77c5d`, ran a real offline turn from verified GGUF shards, and recovered the committed reply by generation ID in a fresh offline browser. Recovery worker `7238c4fb17f63c1808ea` booted the Vite device shell with the same result and outbox and kept the held Next asset available. The migration document kept its separate isolation policy. Use `python tests/e2e_next_device_upgrade.py --old .artifacts/next-chat-lazy-release-verified/package/web --new .artifacts/next-shell-release-verified/package/web --rollback .artifacts/next-shell-recovery/package/web --channel chrome --weights VERIFIED_SHARD_DIRECTORY`. The transcript is `.artifacts/next-shell-release-verified/offline-gguf-chrome.log`.

This archive pair is the predecessor for the installed-worker upgrade below.

### Persist the official chat opening in one request

Build `b-pzzIs0TLDn7jO2UEaEL` uses one owner-scoped request to save the session settings and greeting for the direct signed-in official character journey when Cloud advertises support. FastAPI applies the existing origin, account, eligibility and settings checks. The settings, memory scope and assistant greeting commit in one tenant database transaction. An exact retry returns success for the same session ID and greeting. A request that would replace different settings or an existing conversation returns a conflict. The browser retains the draft and the exact settings for the attempt if it loses the response. Older responses can still use the existing settings and greeting sequence. The schema and saved history format are compatible with the previous runtime.

The backend test forced the greeting insert to fail after settings and memory scope had been written. All three rolled back. Concurrent requests created one greeting and returned one creation and one replay. The checks also covered account and origin rejection, a replay after settings changed, and the legacy greeting endpoint reading the same row. The Cloud wrapper retains its existing workspace revision update on successful requests, including retries, so a retry can publish a tenant commit that happened just before a process stopped.

Both frontend production builds, Web type checking, 70 focused frontend tests and 208 Python tests passed. The Windows browser fixture committed the opening and dropped the response. The retry used the same session ID and received replay success, then issued one quote and one generation. There was no split greeting request and the first reply remained present after refresh. The held Markdown, keyboard search, account switch, route rollback and offline boot checks also passed. See `.artifacts/next-opening-release/coexistence.log`.

The comparison requires one setup request and one settled generation in the new path, and a working split path with the feature flag absent. Assess setup, composer, generation request and reply timing individually. Treat a timing gain as repeatable only when the paired batch results agree in direction.

The two Docker runs used the same production Next and Cloud images, Caddy at 192 MiB, eight fresh mobile-sized Chromium profiles per batch, two fixture Relay Host sockets and the same shaped connection and mock generation provider. The browser fixture omitted the feature flag on the public character page for the control and let both paths navigate by App Router. The orders were split, atomic, atomic, split and atomic, split, split, atomic. The first run also exercised eight Vite journeys and one Next-character-to-Vite-chat pilot. All 73 visits produced one stored reply and one test settlement each, with zero outstanding holds or journey errors.

| Median across 32 Next profiles per path | Split writes | Atomic opening |
|---|---:|---:|
| Preparation requests before navigation | 2 | 1 |
| First preparation request to App Router request | 941 ms | 751 ms |
| Character page open to usable input | 1.74 s | 1.78 s |
| Submit to visible chat textarea | 2.86 s | 2.87 s |
| Submit to generation request | 3.81 s | 4.12 s |
| Submit to visible first reply | 5.15 s | 5.26 s |

The four paired preparation medians were 2,025 to 751 ms, 677 to 833 ms, 939 to 792 ms and 959 to 480 ms. Excluding the first batch of each Docker run as a sensitivity check gave preparation medians of 880 and 736 ms. The pooled composer time was nearly unchanged. The pooled generation request and reply times were later with atomic opening. Use the guaranteed request reduction and transaction behavior as the measured result. A repeatable end-to-end speed gain remains unconfirmed. In the eight matched-configuration Vite visits, the input and visible reply medians were 6.15 s from page open and 3.85 s from submit. The mixed-route pilot crossed one document boundary and settled once.

Run `python .artifacts/next-opening-comparison/compare.py` and then `python .artifacts/next-opening-comparison/compare.py --reverse`. The two JSON reports record all sanitized timing and ledger data, the browser version and resource limits. Both temporary projects were removed.

| Local bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-opening-release/kyalulu-cloud.tar.gz` | `1226956705c34b707565` | `1f28eddef715e3cc885ca7523842883ef0d67e09ce6c018ed205ffe1bc500f84` |
| `.artifacts/next-opening-recovery/kyalulu-cloud.tar.gz` | `c3ce6055827fb89e83f3` | `e36acea9836d016a79c24f1863d919d6aeca988a6f7d243b27b9e8bef44b3eb5` |

The verifier checked 1,117 release members and 835 recovery members, compared 989 corresponding-source files in each bundle and pinned `https://relay.kyalulu.com`. The candidate and recovery use identical backend files. Only the chat handler and Cloud app changed among the 111 FastAPI files relative to the predecessor. The recovery restores the Vite distribution and keeps the candidate's immutable assets.

The local Linux rehearsal passed 80 switch combinations across 20 routes and 235 HTTPS observations. It checked the exact candidate and recovery images and verified history, draft and asset availability through both rollback paths. The deliberate wrong-wave check failed as designed. Run `python .artifacts/next-opening-linux-rollout/rehearse.py` with `kyalulu-online-local:capacity-opening`, `kyalulu-cloud-local:capacity-opening`, `kyalulu-cloud-local:opening-recovery`, `kyalulu-relay-local:capacity` and Caddy 2.10.2. The report is `.artifacts/next-opening-linux-rollout/results.json`.

The Windows active Cloud test reconciled three browser POSTs, three mock provider calls, three settlements and zero holds while switching in both directions during a generation. Both paired-PC switches recovered their pending turns without any direct Cloud generation request. The legacy Mobile browser import preserved IndexedDB and OPFS and opened the recovered chat with zero API or external requests. Both old-client sync conflict cases passed, including the case with an already downloaded branch. Reuse the preceding release's browser commands with this candidate's `package/web`. The logs are in `.artifacts/next-opening-release/` and the import report is `.artifacts/next-opening-mobile-import/results.json`.

Desktop Chrome upgraded worker `911f8e64d12ebdc77c5d` to `1226956705c34b707565`. A real GGUF turn committed while offline, and a fresh offline browser found the same generation receipt and reply. Recovery worker `c3ce6055827fb89e83f3` booted the Vite device shell with the reply and pending outbox intact and the held Next asset available. Run `python tests/e2e_next_device_upgrade.py --old .artifacts/next-shell-release-verified/package/web --new .artifacts/next-opening-release/package/web --rollback .artifacts/next-opening-recovery/package/web --channel chrome --weights VERIFIED_SHARD_DIRECTORY`. See `.artifacts/next-opening-release/offline-gguf-chrome.log`.

This pair is the predecessor for the opening-revision upgrade below.

### Reuse the saved opening revision for the first send

The opening endpoint returns the existing stored-context revision in a response header from the same SQLite transaction that created or verified the opening. The unchanged tab-local draft carries this revision into the signed-in first send. If the loaded settings still match the current local settings, the chat skips the repeated settings PUT and sends the exact revision to both Cloud quote and generation. Opening responses without a valid revision use the previous path.

The backend regression confirmed that the returned revision matches the stored conversation and that a concurrent settings change causes rejection at quote and generation with zero ledger operations. A confirmed opening conflict keeps the draft, disables sending and offers to reload the conversation. The reload uses the existing draft recovery path and requires a fresh send action.

Compare the paths on the same production images by withholding the revision header only in the control browser. Require exactly one fewer settings PUT and one stored reply and settlement per completed visit. Compare timing across counterbalanced batches before treating it as a reproducible speed gain. Both arms compute the opening revision on the server, so this control isolates using the revision in the browser.

The Next and Vite production builds, Web type checking, 149 focused frontend tests and 208 Python tests passed.

Windows Chromium passed the dropped opening response case. The replay's revision reached the quote and generation unchanged, with one quote, one generation and no repeated settings PUT or context GET. A simulated quote conflict left the text in the disabled composer. The reload action restored the same editable draft without dispatching another generation. The run also passed the existing held Markdown, account switch, route rollback and offline boot checks. See `.artifacts/next-opening-revision-release/coexistence.log`.

Both Docker runs used the same Next and FastAPI images, Caddy at 192 MiB, eight fresh 393 × 852 Chromium profiles per batch, two fixture Relay Host sockets and a deterministic provider. The shaped network used 80 ms latency, 2 Mbps down and 750 kbps up. The batch orders were save, reuse, reuse, save and reuse, save, save, reuse. A separate character-only case crossed a single document boundary to Vite chat.

| Median across 32 Next profiles per path | Save settings again | Reuse opening revision |
|---|---:|---:|
| Settings PUTs before quote, including opening | 2 | 1 |
| Open character to usable input | 1.74 s | 1.74 s |
| Submit to visible chat textarea | 2.38 s | 2.41 s |
| First history request to quote request | 799 ms | 381 ms |
| Submit to quote request | 3.26 s | 2.78 s |
| Submit to generation request | 3.61 s | 3.39 s |
| Submit to visible first reply | 4.66 s | 4.52 s |

The four paired medians from the first history request to quote were 825 to 422 ms, 799 to 508 ms, 964 to 300 ms and 623 to 373 ms. Submit-to-quote also improved in all four pairs. Generation-request timing improved in three pairs. Reply timing changed direction across the two stack orders. Excluding the first batch of each stack gave pooled reply medians of 4.43 and 4.44 s. The measured gain is the earlier quote. A repeatable first-reply improvement remains unconfirmed.

All 65 visits produced one stored reply and one test settlement, with no outstanding holds or journey errors. Run `python .artifacts/next-opening-revision-comparison/compare.py` and then repeat with `--reverse`. The JSON reports retain the sanitized timings, ledger reconciliation and container limits. Both temporary projects were removed.

| Local bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-opening-revision-release/kyalulu-cloud.tar.gz` | `499bb25f457d25859913` | `b47626754b2e3b3c435ffd17928ec53f18b4c8839d4a0ba57a3982b74ce12b18` |
| `.artifacts/next-opening-revision-recovery/kyalulu-cloud.tar.gz` | `5e35fd5ba74444eaab87` | `c38f4e987f0c25e34cc5b8f49f2eeada649a4968f82316a1519fc0117695c291` |

Build `6vaJtdSH-ftxNC5wYQ5nJ` retains thirteen prior worker inventories. The verifier checked 1,151 release members and 869 recovery members, compared 989 corresponding-source files per bundle and verified the exact Relay origin. The two bundles use the same FastAPI files. Relative to the previous candidate, only `runtime/python/api/chat.py` changed among the 111 runtime members.

The Linux Docker rehearsal passed 80 switch combinations on 20 routes and 235 successful HTTPS observations. It rejected the deliberate wrong-cohort check and verified the worker, source and held assets against both named archives. The signed-in browser retained the conversation and draft across proxy rollback and the recovery image. Run `python .artifacts/next-opening-revision-linux-rollout/rehearse.py` with `kyalulu-online-local:capacity-opening-revision`, `kyalulu-cloud-local:capacity-opening-revision`, `kyalulu-cloud-local:opening-revision-recovery`, `kyalulu-relay-local:capacity` and Caddy 2.10.2. See `.artifacts/next-opening-revision-linux-rollout/results.json`.

Windows Chromium passed both active Cloud and paired-PC switch directions, both documented legacy sync conflict cases and the legacy Mobile import. The Cloud suite reconciled three model calls and settlements with three browser POSTs. The PC suite recovered two turns with two PC submissions and zero direct Cloud requests. The migrated chat reopened after reload and the source stores survived, with zero API requests, external requests and page errors in the import fixture. Reuse the prior commands with this candidate's `package/web`. Logs are in `.artifacts/next-opening-revision-release/` and the import report is `.artifacts/next-opening-revision-mobile-import/results.json`.

Desktop Chrome upgraded worker `1226956705c34b707565` to `499bb25f457d25859913`, ran a real GGUF turn offline and found the committed reply by generation ID in a fresh offline browser. Recovery worker `5e35fd5ba74444eaab87` booted the Vite device shell with the same reply and pending outbox. The held Next asset remained available, and the migration document kept its isolation policy. Run `python tests/e2e_next_device_upgrade.py --old .artifacts/next-opening-release/package/web --new .artifacts/next-opening-revision-release/package/web --rollback .artifacts/next-opening-revision-recovery/package/web --channel chrome --weights VERIFIED_SHARD_DIRECTORY`. See `.artifacts/next-opening-revision-release/offline-gguf-chrome.log`.

This archive pair is the installed-worker predecessor for the shared-loader candidate below. The first-reply latency gap, staging verification, physical-device acceptance and production rollout remain open.

### Share route modules between preloading and rendering

In the preceding revision-reuse experiment, the median span from the App Router request to first history read was 1.60 s. This included 1.06 s to start the destination's status request and a median 433 ms from its completion to the first history request. The production manifest contained separate entries for the imperative and rendered imports of the same runtime and chat code.

The new build shares one import of each module between the official character handoff and the destination. If the component has finished loading by the time it is needed, the destination can render it immediately. A cold destination still uses the deferred component. Each mounted view keeps its initial component type. The loader holds only JS modules. It leaves the account check and all history reads at the destination and starts the preload after the session writes, alongside navigation.

The production manifest went from four Runtime and ActiveChat dynamic entries to two. The Next build, eight route and package checks and 48 focused frontend tests passed. The recovery distribution uses the same verified Vite build as the predecessor. Accept functional parity and count a reproducible startup timing gain only if the route-to-history measurements improve across both paired Docker orders.

The changed entries reference 11 distinct JavaScript files totaling 423,628 decoded bytes, compared with 13 files and 427,613 bytes before the change. Their CSS totals are both 91,528 decoded bytes. Windows Chromium passed cold entry, held Markdown, lost opening response, stale revision and draft reload, account switch, route rollback and offline startup. See `.artifacts/next-shared-loader-release/coexistence.log`.

The Docker comparison ran original, shared, shared, original with eight fresh Chromium profiles per batch. The 393 × 852 profile used 80 ms latency, 2 Mbps down and 750 kbps up. The FastAPI members, mock provider, Caddy resource cap and two fixture Relay Host sockets matched. All 33 visits, including the additional Next character to Vite chat case, persisted one reply and settled once. The ledgers had zero outstanding holds. The Next visits kept the same document, checked status before reading history and made one opening PUT before the quote. The mixed route made one document navigation. The four disposable projects were removed.

| Median across 16 Next profiles per build | Original loader | Shared loader |
|---|---:|---:|
| Character entry to usable input | 1,829 ms | 1,832 ms |
| Submit to chat URL | 1,535 ms | 1,638 ms |
| Route request to destination status request | 1,168 ms | 1,306 ms |
| Destination status completion to history request | 435 ms | 134 ms |
| Route request to history request | 1,704 ms | 1,592 ms |
| Submit to visible chat textarea | 2,418 ms | 2,347 ms |
| Submit to quote request | 2,840 ms | 2,720 ms |
| Submit to generation request | 3,329 ms | 3,228 ms |
| Submit to visible first reply | 4,407 ms | 4,029 ms |

Route request to history improved in both paired orders, from 1,858 to 1,638 ms and from 1,596 to 1,537 ms. The chat URL appeared later in both pairs. Textarea timing improved in one pair. Reply medians improved from 4,710 to 4,151 ms and from 4,277 to 3,938 ms. These are loopback fixture timings. Run `python .artifacts/next-shared-loader-comparison/compare.py` in the order `original 1`, `shared 1`, `shared 2`, `original 2` with the corresponding `capacity-opening-revision` and `capacity-shared-loader` images. The JSON files retain the request spans and ledger checks.

| Local bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-shared-loader-release/kyalulu-cloud.tar.gz` | `077e1281f7b1f5461931` | `dc2fae113860713577d9a33386dee841c65aad8dea2acb1b3ffae58dc151efd6` |
| `.artifacts/next-shared-loader-recovery/kyalulu-cloud.tar.gz` | `5e35fd5ba74444eaab87` | `85e0683450d3b420c51ff4e545eb78ce38775e34abb8e621ff17004e576961a5` |

Next build `b8_TG8cfsHL3jIMKW90Ov` retains fourteen predecessor worker inventories. The verifier checked 1,192 release members, 910 recovery members and 990 workspace source files per archive, with Relay pinned to `https://relay.kyalulu.com`. All 111 FastAPI members match the previous candidate in both archives. The recovery keeps the old Vite output and serves the shared-loader candidate's retained assets.

The loopback Linux rehearsal passed 80 switch combinations across 20 routes and 235 successful HTTPS observations. It rejected the deliberate wrong-wave probe. The exact in-container files matched the extracted bundles. The signed-in browser kept its history and draft through both proxy rollback and the companion image, and a held Next chunk remained retrievable. The disposable Compose project was removed. Run `python .artifacts/next-shared-loader-linux-rollout/rehearse.py` with `kyalulu-online-local:capacity-shared-loader`, `kyalulu-cloud-local:capacity-shared-loader`, `kyalulu-cloud-local:shared-loader-recovery`, `kyalulu-relay-local:capacity` and Caddy 2.10.2. See `.artifacts/next-shared-loader-linux-rollout/results.json`.

Windows Chromium passed both active Cloud and paired-PC switch directions against the candidate. The Cloud test recorded three browser POSTs, three mock provider calls, three settlements and zero outstanding holds. The paired-PC test committed both interrupted generations, with two PC submissions and zero direct Cloud requests. Both legacy sync-conflict cases passed, including lost acknowledgment after a conflict branch had already been downloaded. The Mobile import fixture kept IndexedDB and OPFS, restored the migrated chat after reload and recorded zero API requests, external requests and page errors. Logs are under `.artifacts/next-shared-loader-release/`, and the import report is `.artifacts/next-shared-loader-mobile-import/results.json`.

Desktop Chrome upgraded installed worker `499bb25f457d25859913` to `077e1281f7b1f5461931` and completed a real GGUF turn with the browser offline. A fresh offline process retrieved the same owner-scoped generation receipt and saved reply. Companion worker `5e35fd5ba74444eaab87` opened the recovery device shell with the receipt, outbox and held Next asset intact. The migration document kept its separate isolation policy. Run `python tests/e2e_next_device_upgrade.py --old .artifacts/next-opening-revision-release/package/web --new .artifacts/next-shared-loader-release/package/web --rollback .artifacts/next-shared-loader-recovery/package/web --channel chrome --weights VERIFIED_SHARD_DIRECTORY`. See `.artifacts/next-shared-loader-release/offline-gguf-chrome.log`.

This archive pair supplies the installed-worker predecessor for the runtime-priority candidate. The post-submit regression compared with Vite, designated staging, physical-device acceptance and the authorized production rollout remain open.

### Vite and Next on the shared-loader candidate

The two frontends ran against the same packaged FastAPI image, mock provider and Caddy setup under the same shaped mobile Chromium profile. One disposable stack ran Vite, Next, Next, Vite with eight fresh profiles per batch. All 32 visits persisted their first reply and settled once, with no outstanding holds or journey errors. The disposable project was removed.

| Median across 16 signed-in profiles per frontend | Vite | Next |
|---|---:|---:|
| Character entry to usable input | 5.89 s | 1.81 s |
| Submit to visible chat textarea | 0.84 s | 2.35 s |
| Submit to quote request | 1.56 s | 2.60 s |
| Submit to generation request | 1.86 s | 3.13 s |
| Submit to visible first reply | 2.95 s | 4.10 s |
| Sum of entry-to-input and submit-to-reply per profile | 8.84 s | 5.83 s |

Both pairs showed earlier input and longer post-submit waits on Next. The paired Vite and Next reply medians were 2.95 and 4.02 s, then 2.74 and 4.24 s. The median per-profile interval from generation request to visible reply was 1.12 s on Vite and 1.04 s on Next. Profile the session setup and chat initialization before quote and generation when addressing the post-submit gap. Keep both phases as cutover criteria. The combined wait improved by 34% on the fixture. Reproduce with `python .artifacts/next-shared-loader-comparison/compare_frontends.py`. The report is `frontend-parity.json` beside the script.

### Development workflow for public detail pages

The migrated work and author details are concrete examples. On the Vite path, `apps/web/src/App.tsx` registers the route and view, `cloudGuest.ts` classifies guest paths and known segments, and `runtime/python/api/mobile.py` admits the direct request to the shell. The shared React view reads the domain API. Matching the new initial HTML and share metadata would also require a server renderer entry in `runtime/python/cloud/public_pages.py`, whose legacy `_page` handles discovery and character detail.

On the Next path, `app/works/[workId]/page.tsx` and `app/authors/[authorId]/page.tsx` each consist of a route file with two delegating exports. The exports share request-scoped data in `app/_public/catalog.tsx`, which owns the initial content, canonical metadata and anonymous read. The existing interactive work and author views are registered in `app/_runtime/views.tsx` and reused during coexistence. A rollout path is written once in `apps/web/src/lib/onlineRouteGroups.json`, and `python scripts/sync_online_route_groups.py --write` generates the proxy matchers. FastAPI still owns visibility and access rules. Preview online changes with `pnpm --filter online dev` and the configured local backend, then verify public HTML and route switching with the built package and the Caddy fixture. This compares code and review steps for the existing examples. Authoring time has yet to be measured.

### Runtime code loading during the opening write

The selected build `b8_TG8cfsHL3jIMKW90Ov` starts loading runtime code after the opening response. In the matched frontend comparison, that code loaded before the destination could check status. The overlap experiment started just the Runtime import immediately after dispatching the atomic opening PUT. ActiveChat loaded after the write as before. The destination performed its own status check, and navigation and history waited for the successful write.

The production build, 36 focused Web tests, 13 Python tests and Windows coexistence test passed. The browser could retry a dropped opening response with the same session ID, then recovered one persisted reply. The experimental archive has Next build `9mfDTLd9-7tHvC4GBU7kQ`, worker `81f3a5d38364036e32c6` and SHA-256 `1bba27f412ddbf83e174b26b4b76fbceafbfc53e6e9a3ef1acb8d735ebdf1424`. The verifier checked 1,219 packaged members and 990 corresponding source files before the experimental source was reverted. All 111 FastAPI files and active Vite assets match the prior release.

The Linux fixture ran original, overlap, overlap, original. Each batch used eight fresh 393 × 852 Chromium profiles, 80 ms latency, 2 Mbps download, 750 kbps upload, a deterministic provider, a 192 MiB Caddy cap and two fixture Relay Host sockets. All 32 visits used a same-document transition, one opening PUT before quote and status before history. Each persisted one reply and settled once with zero outstanding holds. The four disposable projects were removed.

| Median across 16 profiles per arm | Original | Overlap |
|---|---:|---:|
| Opening PUT to response | 472 ms | 965 ms |
| Submit to destination status request | 1,924 ms | 1,671 ms |
| Submit to visible chat textarea | 2,357 ms | 2,351 ms |
| Submit to quote request | 2,516 ms | 2,515 ms |
| Submit to generation request | 3,134 ms | 3,141 ms |
| Submit to visible first reply | 3,939 ms | 4,196 ms |

The first code request started before the opening response in all 16 overlap profiles and none of the original profiles. Opening-response medians increased from 596 to 921 ms and from 438 to 1,000 ms in the two matched pairs. Visible-reply medians increased from 3,978 to 4,191 ms and from 3,920 to 4,317 ms. The source of the added wait during the write remains unresolved.

The experiment's source changes were reverted after measurement. To reproduce, run `python .artifacts/next-runtime-overlap-comparison/compare.py` with `original 1`, `overlap 1`, `overlap 2` and `original 2`, using the `capacity-shared-loader` and `capacity-runtime-overlap` image pairs. The reports retain timings and ledger counts from disposable accounts. The Windows coexistence log and the experimental bundle verification are in `.artifacts/next-runtime-overlap-release`.

### Prioritize runtime scripts after the opening response

The dedicated runtime import carries a Webpack fetch-priority hint. The first send still waits for the opening response, then loads the runtime and chat modules alongside App Router navigation. The runtime continues to check status before opening the chat. The build emits the hint on the runtime script tags. Chromium recorded high initial and final priority for all 128 runtime and shared script requests in the changed arm. The 48 chat-only requests in that arm retained low priority. All 176 matching script requests in the original arm had low priority.

The four eight-profile batches ran original, priority, priority, original, with the same shaped mobile Chromium settings and Docker caps as the overlap experiment. The 111 FastAPI files and active Vite assets match the baseline. All 32 visits completed one same-document handoff, one opening PUT, one stored reply and one settlement, with no outstanding holds. The destination status request preceded history in every case. The fixture removed all four projects. Production build and Windows coexistence passed, including dropped opening response, stale revision, draft recovery, account changes and rollback.

| Median across 16 signed-in Next profiles per arm | Original | Priority hint |
|---|---:|---:|
| Character entry to usable input | 1,810 ms | 1,909 ms |
| Opening PUT to response | 575 ms | 651 ms |
| Submit to destination status request | 2,008 ms | 1,848 ms |
| Submit to visible chat textarea | 2,397 ms | 2,364 ms |
| Submit to quote request | 2,640 ms | 2,480 ms |
| Submit to generation request | 3,319 ms | 3,061 ms |
| Submit to visible first reply | 4,664 ms | 3,917 ms |

Destination status began 158 ms and 166 ms earlier in the paired batches. The paired reply medians moved from 4.08 to 3.92 s and from 5.10 to 3.92 s. In the second pair the original also had a longer quote-to-generation interval. The paired status measurements are the repeatable timing result and the reply medians include variance after status. Run `python .artifacts/next-runtime-priority-comparison/compare.py` with `original 1`, `priority 1`, `priority 2` and `original 2`, using the `capacity-shared-loader` and `capacity-runtime-priority` image pairs. The JSON reports include the browser's script priorities, timings and ledger results.

#### Vite and Next on the runtime-priority build

The same release ran Vite, Next, Next, Vite with eight fresh profiles per batch. The additional character-only visit transitioned from the Next character page to Vite chat with one document request. All 33 visits persisted one reply and settled once, with zero outstanding holds. The fixture removed the project. Run `python .artifacts/next-runtime-priority-comparison/compare.py priority frontend` to reproduce `priority-frontend.json`.

| Median across 16 signed-in profiles per frontend | Vite | Next |
|---|---:|---:|
| Character entry to usable input | 5.93 s | 1.84 s |
| Submit to visible chat textarea | 0.83 s | 2.37 s |
| Submit to quote request | 1.49 s | 2.71 s |
| Submit to generation request | 1.86 s | 3.32 s |
| Submit to visible first reply | 2.95 s | 4.40 s |
| Sum of entry-to-input and submit-to-reply per profile | 8.84 s | 6.15 s |

Both pairs favored Next on entry to input and Vite on the post-submit wait. The median per-profile generation-request-to-reply interval was 1.07 s on Vite and 1.05 s on Next. The post-submit regression remains a cutover criterion. The combined wait fell by 30% in the fixture.

#### Public works and author visibility on the Community backend

The unified fixture intentionally disables the older Community APIs and checks the unavailable states. A separate loopback TLS fixture configured Cloud with Community enabled and seeded a public work and an author through the existing Python service. Chromium with JavaScript disabled displayed both initial pages. HTTP confirmed canonical links, Open Graph titles, `no-store`, and omission of a private input field. A signed-in viewer who blocked the author received neither public preview in the initial HTML and saw a denied state in the hydrated views. The same pages stayed available to an anonymous reader. Author withdrawal returned a 404 without the work title or summary, and the author's list showed no remaining works. The fixture used mock authentication state and rejected external provider calls. Run `python .artifacts/next-community-visibility/run.py --dist .artifacts/next-runtime-priority-release/package/web --caddy PATH_TO_CADDY` with build `go3yKhgbSdGQJrZ7N1U6k`. See `.artifacts/next-community-visibility/run.log`.

#### Runtime-priority archive pair

| Local bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-runtime-priority-release/kyalulu-cloud.tar.gz` | `2d5d83ee59d5faa60bae` | `c7a46846ab91755315e23aed04905421d62b6f4b500fb48f3f947ea3b97cc790` |
| `.artifacts/next-runtime-priority-recovery/kyalulu-cloud.tar.gz` | `5e35fd5ba74444eaab87` | `c9b91e787fc0bef24d6cd3cf36fabc25753973ac175a022cfb4277e6f4a1fba7` |

Next build `go3yKhgbSdGQJrZ7N1U6k` retains fifteen preceding worker inventories. The archives passed hash and Relay-origin verification, with 1,219 release members, 937 recovery members and 990 corresponding worktree files checked per archive. `apps/online/app/_runtime/chatRouteModules.ts` is the only corresponding-source file that changed relative to the shared-loader release. Recovery restores the verified Vite worker and retains the runtime-priority release's immutable assets.

The exact release and recovery passed the Linux rollout rehearsal with 80 switch combinations across 20 routes and 235 successful HTTPS observations. The probe rejected the deliberately mismatched cohort. History, draft and a held Next chunk survived both recovery procedures. The disposable project was removed. Run `python .artifacts/next-runtime-priority-linux-rollout/rehearse.py` with `kyalulu-online-local:capacity-runtime-priority`, `kyalulu-cloud-local:capacity-runtime-priority`, `kyalulu-cloud-local:runtime-priority-recovery`, `kyalulu-relay-local:capacity` and Caddy 2.10.2. See `.artifacts/next-runtime-priority-linux-rollout/results.json`.

Windows Chromium preserved active Cloud and paired-PC generations through route switches in both directions. Cloud reconciled three browser POSTs with three mock model calls and three settlements. The paired-PC fixture committed both generations with two PC submissions and zero direct Cloud requests. The Mobile import retained IndexedDB and OPFS and reopened the migrated chat without API or external requests. Both legacy sync-conflict fixtures retained their histories after a lost acknowledgment. Logs are in `.artifacts/next-runtime-priority-release/`. The import report is `.artifacts/next-runtime-priority-mobile-import/results.json`.

Desktop Chrome upgraded installed worker `077e1281f7b1f5461931` to `2d5d83ee59d5faa60bae` and ran a real GGUF turn offline. It recovered the saved reply and generation receipt in a fresh offline browser process. Applying companion worker `5e35fd5ba74444eaab87` retained the receipt, outbox and held Next asset. The migration document kept its separate isolation policy. Run `python tests/e2e_next_device_upgrade.py --old .artifacts/next-shared-loader-release/package/web --new .artifacts/next-runtime-priority-release/package/web --rollback .artifacts/next-runtime-priority-recovery/package/web --channel chrome --weights VERIFIED_SHARD_DIRECTORY`. See `.artifacts/next-runtime-priority-release/offline-gguf-chrome.log`.

The runtime-priority archive pair supplies the installed-worker predecessor for the character-progress build below. The post-submit regression compared with Vite, designated staging, physical-device acceptance and production rollout remain open.

### Test separate loading of the navigation layout

In the runtime-priority build's matched frontend run, the first history request began 635 ms after submit on Vite and 2,322 ms on Next. The median interval from the later of history and settings completion to the quote request was 433 ms on Vite and 23 ms on Next. In Next the median from App Router request start to destination status start was 1,258 ms. The status request itself took 106 ms. This comparison points to the startup before the history request. Vite enters chat with a mounted application shell and the status request observed there is independent of the first history request.

The layout experiment moved the AppShell import behind the existing runtime gate and started downloading it in parallel with the Runtime and ActiveChat imports after the successful opening response. Runtime's manifest referenced 247,615 decoded JavaScript bytes instead of 259,352. The union for the full destination grew from 423,628 to 427,894 bytes and from 11 to 12 JavaScript files. The Windows browser held the layout-only script and verified that destination status completed while history, quotes and sends stayed pending. It released the script and completed the first send and the rest of the coexistence regression.

The Docker batches ran original, split, split, original with eight fresh profiles each. All 32 visits persisted one reply and settled once with zero outstanding holds. The four disposable projects were removed. Median opening-response-to-status increased from 1.09 to 1.51 s and median submit-to-visible-reply increased from 4.10 to 4.53 s. Reply medians increased from 3.87 to 4.28 s and from 4.46 to 4.88 s in the two paired orders. The source reverted to the combined runtime and navigation layout. The experimental build was `l7B1AnpOXzgUSWa3oalPl` with worker `bfee415742b8df5c3559`. Run `python .artifacts/next-app-shell-split-comparison/compare.py` with `original 1`, `split 1`, `split 2` and `original 2` using the `capacity-runtime-priority` and `capacity-app-shell-split` images. The held-script fixture is `coexistence_shell_order.py` beside the timing driver.

### Show progress from character submission to chat navigation

The official character composer exposes two phases in a persistent live region. It reports preparing while it checks the account and saves the opening, then reports opening while the browser requests the chat page. The same form remains busy through both phases. The error path clears progress and keeps the draft for retry. The browser uses the same account, session ID and opening revision checks for the first send.

The Windows coexistence regression held the response after the server committed the opening. It observed the preparing status and the disabled input, then dropped the response. Progress cleared, the draft survived and no generation was sent. On retry, the test held the App Router request and observed the opening status with no quote or generation. The successful retry reused the session ID, quoted and generated once, then displayed one saved reply. The loading message cleared when the chat opened. The production build and the rest of the Windows regression passed. See `.artifacts/next-character-start-status-release/coexistence.log`.

| Local bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-character-start-status-release/kyalulu-cloud.tar.gz` | `253b1729c90e75ec7384` | `8933786b4c1b2bbbdc803fe0791456e162061b541615993566a0687d67899037` |
| `.artifacts/next-character-start-status-recovery/kyalulu-cloud.tar.gz` | `5e35fd5ba74444eaab87` | `f7ff309cfa5bfb0051693eb1287a436fb2c81a51b241766a6b40d8a67d4d8076` |

Next build `KQ3y36hqdh-gop0BBDsAF` retains sixteen predecessor worker inventories. The verifier checked 1,225 release members, 943 recovery members and 990 worktree source files per archive. The two differing corresponding-source files against the runtime-priority build are `CharacterComposer.tsx` and its Windows browser regression in `tests/e2e_online_coexistence.py`.

#### Vite and Next on the character-progress build

The exact release ran Vite, Next, Next, Vite with eight fresh signed-in profiles per batch and the same mobile network shaping. The extra character-only visit completed one document handoff from Next to Vite chat. All 33 visits persisted one reply and settled once with no outstanding holds. The fixture removed the disposable project. Run `python .artifacts/next-character-start-status-comparison/compare.py priority frontend` to reproduce `priority-frontend.json`.

| Median across 16 profiles per frontend | Vite | Next |
|---|---:|---:|
| Character entry to usable input | 5.88 s | 1.75 s |
| Submit to visible chat textarea | 0.95 s | 2.94 s |
| Submit to quote request | 1.84 s | 3.06 s |
| Submit to generation request | 2.16 s | 3.80 s |
| Submit to visible first reply | 3.66 s | 5.08 s |
| Sum of entry-to-input and submit-to-reply per profile | 9.53 s | 6.88 s |

The two reply pairs were 3.66 and 4.59 s, then 3.50 and 5.71 s, in Vite and Next order. The measurements reproduce the post-submit regression and a 28% lower combined wait. The progress display improves feedback. Its effect on latency relative to the preceding release remains unmeasured.

The Linux rehearsal passed 80 route switch combinations and 235 successful HTTPS observations. It preserved history, draft and held chunks through both recovery procedures, and removed the disposable project. The first attempt stopped because the fixture expected a different shared root script. The shared root scripts are byte-identical for this page-only change. The repaired fixture selects a changed predecessor script and checks the exact retained bytes. Run `python .artifacts/next-character-start-status-linux-rollout/rehearse.py` with `kyalulu-online-local:capacity-character-start-status`, `kyalulu-cloud-local:capacity-character-start-status`, `kyalulu-cloud-local:character-start-status-recovery`, `kyalulu-relay-local:capacity` and Caddy 2.10.2. See `results.json`, `rehearsal.log` and `rehearsal-retry.log` in the fixture directory.

Windows Chromium passed the active Cloud and paired-PC recoveries in both switch directions. Cloud reconciled three browser sends, model calls and settlements. The paired-PC fixture issued two PC submissions and zero direct Cloud requests. Legacy Mobile import kept IndexedDB and OPFS and reopened the migrated chat. Both sync-conflict fixtures passed after a lost acknowledgment. The Community-enabled fixture also passed anonymous HTML without JavaScript, blocked-viewer checks and work withdrawal on this build. See `.artifacts/next-character-start-status-release/`, `.artifacts/next-character-start-status-mobile-import/results.json` and `.artifacts/next-community-visibility/character-progress.log`.

Desktop Chrome upgraded installed worker `2d5d83ee59d5faa60bae` to `253b1729c90e75ec7384`, completed a real GGUF turn offline and recovered the saved reply and generation receipt in a fresh offline process. Companion worker `5e35fd5ba74444eaab87` preserved the receipt, outbox and held Next asset. The migration document retained its isolation policy. Run `python tests/e2e_next_device_upgrade.py --old .artifacts/next-runtime-priority-release/package/web --new .artifacts/next-character-start-status-release/package/web --rollback .artifacts/next-character-start-status-recovery/package/web --channel chrome --weights VERIFIED_SHARD_DIRECTORY`. See `.artifacts/next-character-start-status-release/offline-gguf-chrome.log`.

The character-progress archive pair supplies the installed-worker predecessor for the draft-prefetch build below. The post-submit regression, designated staging, physical-device acceptance and the authorized production rollout remain open.

### Test low-priority script fetching while drafting

The experiment takes the Runtime's hashed JavaScript paths from the packaged Next build manifest. After a signed-in visitor edits a nonempty draft, it waits 400 ms before making low-priority same-origin fetches for those immutable paths. The page requires the two Next route switches, a visible document, the Cloud target and an inactive data saver. Submit aborts pending fetches synchronously. The normal Runtime and ActiveChat imports still execute after the opening response. The destination performs the existing account check before opening history.

A direct background Runtime import also brings in global CSS and executes modules. The cache-only variant keeps stylesheet loading and module evaluation in the navigation path. The browser fixture observes the input position, computed styles and focus before and after the drafting pause. It records runtime-script HTTP-cache hits and cancellation, the first attributed API request, quote, generation, reply and ledger. The data saver control replaces only the value read by the app, so the route pipeline and network shaping match on the exact same build.

| Median across 16 signed-in profiles per arm after a 2.5 s drafting interval | Vite | Next control | Next cache warming |
|---|---:|---:|---:|
| Character entry to visible input | 5.87 s | 1.75 s | 1.74 s |
| Submit to visible chat textarea | 0.95 s | 2.94 s | 1.89 s |
| Submit to quote request | 1.83 s | 3.10 s | 2.15 s |
| Submit to visible first reply | 3.39 s | 4.93 s | 4.15 s |
| Sum of entry-to-input and submit-to-reply per profile | 9.26 s | 6.66 s | 5.91 s |

The two Next reply pairs were 5.22 and 3.97 s, then 4.67 and 4.40 s, in control and warming order. Each warmed profile fetched eight runtime scripts at low priority before submit and reused all eight from its HTTP cache when opening chat. Geometry, computed colors and input focus stayed stable. No chat API, quote or write ran during that pause. The listed waits exclude the matched drafting interval. The remaining post-submit difference compared with Vite in this workload was approximately 0.75 s.

The eight immediate-submit profiles did not start a background fetch before submit. In the separate 550 ms experiment, each of the eight warmed profiles started eight fetches and cancelled seven as it entered submit. Each reused one cached script. The partial-control and partial-warm reply medians were 4.43 and 4.34 s. These single pairs show the mechanisms and report observed timings. Replicated latency effects for quick and partial starts remain unmeasured. The mixed character-only route made one document navigation to Vite, with zero runtime prefetch requests.

All 81 visits completed with one provider call, persisted reply and settlement each, and zero outstanding holds. Every Next route waited for its opening write and destination account status before reading history. The disposable stack was removed. To reproduce, run `python .artifacts/next-draft-script-prefetch-comparison/compare.py` using `:capacity-draft-script-prefetch` images. `draft-script-prefetch.json` contains the final report, and `completed-batches.json` checkpoints each reconciled batch. The earlier attempt completed 64 visits before the fixture's hard-coded registration limit prevented the mixed-route account from being created. The new driver gives its disposable fixture 100 account slots. The packaged release and FastAPI settings are held constant across comparison arms.

| Local bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-draft-script-prefetch-release/kyalulu-cloud.tar.gz` | `99b72b10c197404c0d34` | `d315202bcdcddf71905eb13b3f88df017de2058a43bda47978b13de26ada099d` |
| `.artifacts/next-draft-script-prefetch-recovery/kyalulu-cloud.tar.gz` | `5e35fd5ba74444eaab87` | `211f850e6a317d1b32e77c4e462d1a0c56b91bd418edf2049a9b08d2520f9a14` |

Next build `JxjEvnbg9dxesjjdaW54N` retains seventeen preceding worker inventories. The verifier checked 1,231 release members, 949 recovery members and 991 corresponding worktree files per archive. The corresponding-source diff from the character-progress build consists of the private manifest reader, the character page and its composer. Windows Chromium passed the held opening response and navigation, stale revision, account switch, draft, chat and rollback checks on the exact build. See `.artifacts/next-draft-script-prefetch-release/coexistence.log`.

The Linux rehearsal passed 80 route switch combinations and 235 successful HTTPS observations. History, draft and held assets survived proxy and companion-image recovery. The deliberate wave mismatch was rejected and the temporary project was removed. Run `python .artifacts/next-draft-script-prefetch-linux-rollout/rehearse.py` with `kyalulu-online-local:capacity-draft-script-prefetch`, `kyalulu-cloud-local:capacity-draft-script-prefetch`, `kyalulu-cloud-local:draft-script-prefetch-recovery`, `kyalulu-relay-local:capacity` and Caddy 2.10.2. See the fixture's `results.json`.

Windows Chromium passed active Cloud generation and paired-PC switches in both directions. Cloud recorded three browser POSTs, three model calls and three settlements. The paired-PC fixture recorded two PC submissions and zero direct Cloud requests. The older Mobile import retained IndexedDB and OPFS with zero API requests, external requests or page errors. Both lost-acknowledgment sync-conflict cases passed. See `.artifacts/next-draft-script-prefetch-release/` and `.artifacts/next-draft-script-prefetch-mobile-import/results.json`.

Desktop Chrome upgraded installed worker `253b1729c90e75ec7384` to `99b72b10c197404c0d34`, completed a real GGUF turn offline and retrieved the saved reply and generation receipt in a fresh offline browser process. Companion worker `5e35fd5ba74444eaab87` retained the receipt, outbox and held Next asset. The migration document kept its separate isolation policy. Run `python tests/e2e_next_device_upgrade.py --old .artifacts/next-character-start-status-release/package/web --new .artifacts/next-draft-script-prefetch-release/package/web --rollback .artifacts/next-draft-script-prefetch-recovery/package/web --channel chrome --weights VERIFIED_SHARD_DIRECTORY`. See `.artifacts/next-draft-script-prefetch-release/offline-gguf-chrome.log`.

The draft-prefetch archive pair supplies the installed-worker predecessor for the chat route recovery candidate below.

### Recover a chat when its JavaScript fails to load

The chat list and conversation share App Router loading and error boundaries. Both reuse the same localized loading message while their runtime or view loads. The chat error screen focuses its heading, offers a full reload of the current URL and links to the chat list. Next owns the error boundary for its interactive routes, with a page reload available on the general fallback. The legacy app retains its existing boundary.

The Windows coexistence fixture interrupted a required ActiveChat script after opening a signed-in conversation. It saw the English loading message in the authenticated shell, then keyboard focus on the error heading. Reload restored the same conversation URL and editable draft, with zero automatic quotes or generation requests. An explicit click submitted the draft once and retrieved one saved reply. A second refresh left a single reply. SQLite confirmed one settlement and one user message for this fixture account. The remaining Japanese journeys, account switching, cancellation, branching, publication visibility and rollback suite passed alongside it. The first combined test shared the account with six existing turns and could hit the production limiter of six generations per minute. The recovery case has its own fixture account. See `.artifacts/next-chat-route-boundary-release/coexistence.log`.

| Local bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-chat-route-boundary-release/kyalulu-cloud.tar.gz` | `81604fac7cda7b3ae300` | `5f6bb437dd594b8ea22e4954f12d527fa2b9403ed11c6a3c33a278de24ce8ba3` |
| `.artifacts/next-chat-route-boundary-recovery/kyalulu-cloud.tar.gz` | `5e35fd5ba74444eaab87` | `b9706a33a7677454bd9a0eb7a010d9f43e41de09781ce2478c4b7448b24ec458` |

Next build `xLA8kbpV_XfXmnT_Tst8q` retains eighteen preceding worker inventories. The verifier checked 1,275 release members, 990 recovery members and 994 corresponding worktree files in each archive. FastAPI and active Vite assets match the preceding build.

The same-release timing run used loopback Linux Docker, disposable signed-in profiles, a deterministic provider and two active fixture Relay Host sockets. Fresh Chromium 151.0.7922.34 profiles used a 393 × 852 CSS pixel viewport, DPR 2, 80 ms network latency, 2 Mbps down and 750 kbps up. The HTTP cache was available and service workers were blocked. The run used four eight-profile batches in Vite, warmed Next, warmed Next and Vite order. Each profile drafted for approximately 2.5 s before submit. The times below exclude that interval. The highest sampled aggregate service memory was 536.36 MiB on Vite and 623.48 MiB on Next under these local limits.

| Pooled median across 16 profiles per frontend | Vite | Next |
|---|---:|---:|
| Character entry to visible input | 5.90 s | 1.74 s |
| Submit to visible chat textarea | 0.94 s | 1.82 s |
| Submit to quote request | 1.87 s | 2.04 s |
| Submit to generation request | 2.39 s | 2.61 s |
| Submit to visible first reply | 3.72 s | 3.63 s |
| Sum of entry-to-input and submit-to-reply per profile | 9.59 s | 5.48 s |

The first pair's reply medians were 4.26 s on Vite and 3.62 s on Next. The reverse pair gave 3.68 s on Next and 3.21 s on Vite. The character entry improvement held in both pairs. Chat textarea appearance took longer on Next in both pairs. First-reply latency varied with the pair, so the pooled difference leaves a release decision open. Each Next profile reused all eight prefetched runtime scripts from its HTTP cache. The mixed character-only case made one document navigation to Vite and skipped prefetch. All 33 visits had one quote POST, one generation POST, one model call, one saved reply and one settlement each, with zero outstanding holds. The disposable Compose project was removed. Run `python .artifacts/next-chat-route-boundary-comparison/compare.py` with the `:capacity-chat-route-boundary` images. See `same-release.json` for the exact timings and resource limits.

The Linux Docker rehearsal passed 80 switch combinations across 20 declared routes and 238 HTTPS checks across the configured waves and recovery phases, including 24 expected 404 responses. The probe rejected the deliberate wave mismatch. The Next and FastAPI files inside the running containers matched the extracted bundles by SHA-256. The authenticated browser kept its history and draft through both Caddy rollback and the companion image, and the held Next chunk remained accessible. The disposable project was removed. Run `python .artifacts/next-chat-route-boundary-linux-rollout/rehearse.py` with `kyalulu-online-local:capacity-chat-route-boundary`, `kyalulu-cloud-local:capacity-chat-route-boundary`, `kyalulu-cloud-local:chat-route-boundary-recovery`, `kyalulu-relay-local:capacity` and Caddy 2.10.2. See the rehearsal's `results.json`.

Windows Chromium passed the active Cloud and loopback paired-PC generation switches. Cloud reconciled three browser POSTs, model calls and settlements, with zero outstanding holds. The Relay fixture recorded two PC submissions across its two switches and zero direct Cloud requests. Both older installed-client sync-conflict cases preserved history. The legacy Mobile import retained IndexedDB and OPFS with zero API requests, external requests and page errors. See the logs under `.artifacts/next-chat-route-boundary-release/` and the report under `.artifacts/next-chat-route-boundary-mobile-import/`.

Desktop Chrome upgraded installed worker `99b72b10c197404c0d34` to `81604fac7cda7b3ae300` with verified model files seeded into a disposable browser profile. Chrome completed a real GGUF turn offline, then recovered the saved reply and receipt by generation ID in a fresh offline process. Companion worker `5e35fd5ba74444eaab87` kept the receipt, pending outbox and held Next chunk. The migration document retained its separate isolation policy. Run `python tests/e2e_next_device_upgrade.py --old .artifacts/next-draft-script-prefetch-release/package/web --new .artifacts/next-chat-route-boundary-release/package/web --rollback .artifacts/next-chat-route-boundary-recovery/package/web --channel chrome --weights VERIFIED_SHARD_DIRECTORY`. See `.artifacts/next-chat-route-boundary-release/offline-gguf-chrome.log`.

### Compare prefetching the chat view during drafting

The selected release warms eight Runtime scripts. Experimental build `7DVLDkOAsIVjGUEUa-NDE` also warmed the three remaining immutable ActiveChat scripts when an eligible signed-in visitor drafted on the official character page. It used the same low-priority, cancellable fetches. Script execution and styles were still deferred until navigation. The experimental bundle used the same 111 FastAPI files and 259 Vite assets as the selected release.

The same-build comparison used the preceding Docker and Chromium network profile. Four eight-profile batches alternated Runtime only, Runtime and ActiveChat, Runtime and ActiveChat, and Runtime only. Each profile drafted for approximately 2.5 s before submit. The control intercepted only the three extra low-priority cache-fill fetches before they reached the network. Both arms used the normal HTTP cache and identical submit code. A browser observer recorded when the visible chat textarea became enabled, separately from its first appearance.

| Pooled median across 16 profiles per arm | Runtime only | Runtime and ActiveChat |
|---|---:|---:|
| Draft-time transferred script bytes, including response overhead | 88,893 | 147,055 |
| Submit to visible textarea | 1.89 s | 2.15 s |
| Submit to editable textarea | 2.08 s | 2.15 s |
| Opening response to editable textarea, estimated per profile | 1.25 s | 1.01 s |
| Submit to visible first reply | 3.95 s | 4.22 s |

The editable-textarea median after the opening response moved from 1.25 to 0.80 s in the first pair and from 1.26 to 1.06 s in the reverse pair. The submit-to-editable result changed direction across those pairs. First-reply medians were 4.11 to 4.42 s and 3.69 to 3.91 s in Runtime-only and expanded-prefetch order. All prefetched scripts were reused, and focus, input geometry and computed styling stayed stable while drafting. Every visit made one quote and generation, retained one reply and settled once. The mixed-route case skipped prefetch and crossed one document boundary. All 33 visits completed with zero outstanding holds, and the fixture removed its Compose project.

The first pair's pre-write `/api/mobile/status` response arrived at median 131 and 964 ms after submit. In the reverse pair it arrived at 126 and 143 ms in Runtime-only and expanded-prefetch order. The measured time from the opening write to its response was similar across the pooled arms. The cause of the first pair's status delay remains unknown. Look at this status round trip independently of the opening write when analyzing the next timing run.

The source returned to Runtime-only prefetch after the extra draft-time transfer produced inconsistent submit-to-editable results and slower first replies in both pairs. At that point the selected release `xLA8kbpV_XfXmnT_Tst8q` matched all 994 corresponding worktree files. To reproduce, copy `.artifacts/next-chat-view-prefetch-comparison/compare.py` into a fresh directory directly under `.artifacts/` and run it with the experimental bundle and `:capacity-chat-view-prefetch` images. See the original `same-release.json` for the full timings, cache counts and ledgers.

### Read authentication status without reserving SQLite's writer lock

The prior Cloud runtime used `BEGIN IMMEDIATE` to read the current session and account. The Windows regression test starts a separate SQLite transaction and leaves an account suspension uncommitted. Before the change, `GET /api/mobile/status` exhausted the SQLite lock wait and raised `database is locked`. With read-only connections the same endpoint returns the last committed state while the transaction is open. After commit it reports the session unauthenticated and revokes the session row.

`SupabaseAuth._owner` and account lookup without consent now use SQLite read-only connections. The refresh and revalidation path, per-token lock, revocation, consent enrollment and all account writes retain their existing transactions. The read path opens the current database and observes committed data on each request. This removes one source of writer-lock contention. The fixture has no evidence that this caused the earlier single-batch delay. The 51 focused tests passed, covering Cloud authentication and routes.

| Local bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-auth-read-release/kyalulu-cloud.tar.gz` | `81604fac7cda7b3ae300` | `58e89edf3607e05470ff946e9c93780423d313e543d45065366be8029c8eabb5` |
| `.artifacts/next-auth-read-recovery/kyalulu-cloud.tar.gz` | `5e35fd5ba74444eaab87` | `92c9115a733ff0d8ab3c0a99900fe21e3f0f33d2182e5bf6df4b09eb9cc69ee1` |

Both archives passed integrity, Relay origin and corresponding-source checks against 994 worktree files. Comparing each with its chat-route-boundary predecessor by member hash shows two changed runtime files, `cloud/auth.py` and `cloud/store.py`, and the corresponding-source archive, which also includes the regression test. The frontend assets, Next build, service workers and release manifests are byte-identical. Run `package_release.py` in `.artifacts/next-auth-read-comparison/` to reproduce the artifact assembly. It uses the existing verified Next build and retained worker inventories.

The loopback Docker workload used the same Next build, Chromium network profile, Runtime script prefetch, 2.5 s drafting interval and deterministic provider. It ran eight signed-in profiles per batch in baseline, reader, reader, baseline order. The FastAPI fixture added a numeric header for elapsed time from ASGI entry through response headers on status, opening and quote requests. Chromium CDP independently measured from the request event through response headers. The header is confined to the fixture. The browser interval also includes scheduling and transport outside the measured application interval.

| Pooled median across 16 profiles per arm | Baseline | Read-only lookups |
|---|---:|---:|
| First status, measured FastAPI handling | 1.38 ms | 1.69 ms |
| First status, browser request to response headers | 217 ms | 520 ms |
| Opening write to response | 1.04 s | 0.82 s |
| Submit to visible chat textarea | 2.39 s | 2.41 s |
| Submit to first visible reply | 4.64 s | 5.10 s |

The first status browser medians, in run order, were 111, 933, 100 and 327 ms. The corresponding FastAPI medians were 1.41, 1.50, 2.12 and 1.24 ms. In the slowest batch the median DevTools interval from send start to the first response headers was 924 ms. This places most of that delay outside the measured FastAPI interval. The fixture did not isolate Docker forwarding, Caddy, server ingress and Chromium's shaped transport. Visible reply medians were 5.02 to 5.00 s and 4.05 to 5.19 s in baseline and reader order. Use the deterministic lock test as evidence for the reliability fix. The timing workload gives no repeatable improvement in the browser's first reply.

All 32 journeys completed one same-document handoff, one quote, one generation and one persisted reply. The model calls and ledger settled once per profile with zero outstanding holds. All four projects were removed. Run `measure.py` with arguments `baseline 1`, `reader 1`, `reader 2` and `baseline 2` in order, from a fresh copy of the driver one directory below `.artifacts/`. Use the `:capacity-chat-route-boundary` Node image and the two Cloud images selected by the driver. See the four JSON files in the original fixture directory. A preliminary run completed generation but failed the fixture timing parser. The recorded comparison used the corrected numeric match for all four batches.

Linux Docker passed all 80 switch combinations across 20 routes and 238 HTTPS checks, including 24 expected 404 responses. The deliberate wrong-wave probe failed as designed. Both proxy and companion-image recovery preserved the authenticated conversation, draft and held chunk. The temporary project was removed. Run `rehearse.py` in the fixture directory with `kyalulu-online-local:capacity-chat-route-boundary`, `kyalulu-cloud-local:capacity-auth-read`, `kyalulu-cloud-local:auth-read-recovery` and `kyalulu-relay-local:capacity`. See `results.json`.

Windows Chromium ran the active Cloud generation regression against the packaged Next build and the updated FastAPI source. Three model requests and three settlements matched the browser submissions, with no outstanding holds. Pending generations remained recoverable after both directions of proxy switching. See `active-cloud.log`. The prior worker upgrade and offline inference results cover the identical frontend assets and worker bytes. The new run verifies Cloud authentication and runtime recovery on the updated backend.

### Measure Caddy and browser time separately

The selected release ran behind Caddy 2.10.2 on loopback Linux Docker. Four eight-profile batches used 0.25, 1, 1 and 0.25 CPU for Caddy. Its 192 MiB cap, the other service limits, the 80 ms shaped Chromium profile, the 2.5 s drafting interval and the exact application images stayed fixed. Only the fixture Caddyfile adds timing headers. It records entry to the Cloud reverse-proxy branch and upstream response headers. The browser independently records request and response events. Each profile sent once, persisted one reply and settled once. The 32 journeys left zero outstanding holds, and all four temporary projects were removed.

| Pooled median across 16 profiles per arm | 0.25 CPU | 1 CPU |
|---|---:|---:|
| First status inside FastAPI | 1.38 ms | 1.03 ms |
| First status from Caddy proxy entry to upstream headers | 13 ms | 9 ms |
| First status from browser request to response headers | 111 ms | 323 ms |
| Submit to visible chat textarea | 2.16 s | 2.01 s |
| Submit to first visible reply | 4.69 s | 4.26 s |

Caddy recorded 18 and 15 throttled periods in the two 0.25 CPU batches and zero in both 1 CPU batches. The two paired reply comparisons moved from 4.73 to 3.99 s and from 4.09 to 4.52 s in 0.25 to 1 CPU order. The 1 CPU batches still spent roughly 315 ms outside the measured Caddy-to-upstream segment for the first status. Eliminating observed Caddy throttling leaves the status delay and a repeatable reply improvement unresolved.

Reproduce the quota comparison by copying `measure.py` and `summarize.py` from `.artifacts/next-proxy-capacity-comparison/` to a fresh child of `.artifacts/`. Run `measure.py` with `quarter 1`, `whole 1`, `whole 2` and `quarter 2` in order using the named local images. Run `summarize.py` to reconcile the 32 results and build the timing summary.

Two additional eight-profile batches at 1 CPU added local TLS clock probes before and after the workload. These probes bound the host-to-container clock offset to a range about 45 ms wide. Median first-status browser times in these batches were 101 and 105 ms. The estimated median lower bounds from Caddy receiving the upstream headers to Chromium seeing the response were 89 and 87 ms, respectively. These estimates locate much of the time in the normal-latency runs after the measured Caddy stage. The 323 ms batch medians from the quota comparison and the earlier 933 ms batch median did not recur with the additional probes. Their location within the unmeasured stages remains unresolved. All 16 extra journeys settled once and the disposable projects were removed. Use `locate.py` with `whole 1` and `whole 2` to reproduce these clock measurements. Repeat the stage timings on the designated network before setting proxy CPU limits.

### Recover shared online screens when their JavaScript fails to load

The App Router screen wrapper supplies a Japanese or English live status. Runtime startup, the initial account check, remote shell startup and lazy view loading can display the same status. A public preview continues to render before the shell starts. Chat routes supply their existing conversation-specific copy. Both error boundaries use the same focus and reload behavior. The generic recovery screen enables a return home, and the chat recovery screen links to the chat list.

The production Windows Chromium fixture held the first account-status response on the creation route, then held the built Create chunk. It observed the localized loading status in both phases in both languages. After the script was aborted, the focused heading announced the failure. Reload in the English case preserved the query and fragment and opened the guest Create screen. Keyboard navigation in the Japanese case activated Home. The full coexistence suite also passed the chat-specific failed-script case, draft and account isolation, public visibility, member and moderator flows, rollback and offline restart. See `.artifacts/next-page-recovery-release/coexistence.log`. The Next and Vite builds, Web type check and 11 focused routing and package tests passed.

| Local bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-page-recovery-release/kyalulu-cloud.tar.gz` | `fe2e60537bd0735f3da1` | `f123bdc1f5304b0c1fa9b43cf47d4fb287bdaad2c63e262f9e61a4b39e41eb89` |
| `.artifacts/next-page-recovery-fallback/kyalulu-cloud.tar.gz` | `b430468eda289c69d340` | `09c78fb55c3b8c428b356951aca42af4e524de6b7a420ec796b22223edc44d56` |

The verified Next build is `xcJgumLDEGjA_lspqNI92`. Both archives match 996 corresponding worktree source files. The package contains the preceding immutable assets required by nineteen installed worker inventories. The 111 FastAPI files match the previous release byte for byte. Compared with the prior build, the eight runtime-import scripts went from 258,492 to 258,502 decoded bytes and the four Create-import scripts remained at 272,015 decoded bytes. The root error chunk gained 988 decoded bytes. The signed-in browser timing comparison for this build follows below.

Linux Docker passed the 80 switch combinations for 20 routes and 238 HTTPS probe checks, including 24 expected 404 responses. The deliberate wrong-wave probe failed as designed. A signed-in Chromium session retained its history and draft through both the proxy switch and the companion-image switch. The held Next chunk stayed retrievable and the disposable project was removed. Run `python .artifacts/next-page-recovery-linux/rehearse.py` with `kyalulu-online-local:page-recovery`, `kyalulu-cloud-local:page-recovery`, `kyalulu-cloud-local:page-recovery-fallback` and `kyalulu-relay-local:capacity`. See `results.json`.

Windows Chromium passed active Cloud and paired-PC generation switching in both directions. The Cloud fixture reconciled three browser POSTs, model calls and settlements with zero outstanding holds. The Relay fixture recorded two PC submissions and zero direct Cloud requests. The 393 px legacy Mobile import preserved IndexedDB and OPFS without API calls or external requests. Both installed-client sync-conflict cases kept one conflict branch with both histories. See the exact build logs in `.artifacts/next-page-recovery-release/` and the import report in `.artifacts/next-page-recovery-mobile-import/`.

Desktop Chrome upgraded worker `81604fac7cda7b3ae300` to `fe2e60537bd0735f3da1` using verified GGUF model files imported into disposable OPFS. It generated a reply offline and found the saved reply and generation receipt in a fresh offline process. Companion worker `b430468eda289c69d340` preserved the receipt, pending outbox and held Next chunk. The migration document kept its separate isolation policy. Run `python tests/e2e_next_device_upgrade.py --old .artifacts/next-auth-read-release/package/web --new .artifacts/next-page-recovery-release/package/web --rollback .artifacts/next-page-recovery-fallback/package/web --channel chrome --weights VERIFIED_SHARD_DIRECTORY`. See `.artifacts/next-page-recovery-release/offline-gguf-chrome.log`.

### Compare the latest build across three drafting intervals

The session-start comparison uses Next build `xcJgumLDEGjA_lspqNI92` and its Vite fallback under the same Caddy and FastAPI stack. Measure entry to the character input, submit to visible chat textarea, submit to editable chat textarea and submit to first visible reply independently. In each of the three drafting conditions, the matched local acceptance bounds are the two paired Vite medians. A stage meets the local bound when both Next batch medians are at or below their respective Vite baselines.

The fixture uses the same 393 × 852 Chromium viewport, 80 ms emulated latency, 2 Mbps down, 750 kbps up and deterministic provider. Each measured batch uses eight fresh signed-in profiles and two active fixture Relay Host sockets. Browser HTTP cache is available and service workers are blocked. The two frontend orders are balanced within each of three requested drafting intervals, immediate, 550 ms and 2.5 s. The editable-field observer records the actual input-to-click and click-to-enabled intervals in the browser, including same-origin document navigation.

| Pooled median in seconds, Vite → Next, 16 profiles per frontend | Immediate | Short draft | Full draft |
|---|---:|---:|---:|
| Character entry to visible input | 5.90 → 1.71 | 6.09 → 1.76 | 6.02 → 1.65 |
| Submit to visible chat textarea | 0.88 → 2.35 | 0.84 → 2.36 | 1.34 → 1.85 |
| Submit to editable chat textarea | 1.24 → 2.72 | 1.22 → 2.67 | 1.99 → 2.18 |
| Submit to first visible reply | 3.45 → 4.84 | 3.42 → 4.52 | 4.62 → 4.05 |
| Entry-to-input plus submit-to-reply per profile | 9.39 → 6.68 | 9.40 → 6.23 | 10.67 → 5.64 |

Actual input-to-click times ranged from 35 to 45 ms, 586 to 625 ms and 2,548 to 2,589 ms across the respective groups. The table excludes these drafting intervals. Entry to visible input and the two waits combined met the paired Vite bounds in all three conditions. Visible chat textarea arrival missed the bound in both pairs in each condition. The editable textarea and visible reply missed both paired bounds for immediate and short drafts. Their full-draft pairs changed direction. Next reply waits were 1.49 and 1.21 s longer on immediate sends, 1.42 and 0.94 s longer on short drafts, and 0.11 s longer and 1.14 s shorter on full drafts. The first quote began 0.43–1.14 s later on immediate sends and 0.78–1.03 s later on short drafts. These stage timings identify a reproducible wait before the quote in the two quick-submit conditions. They leave the underlying cause open.

The immediate arm initiated zero prefetches. Across the 16 short-draft Next profiles, 128 Runtime fetches started, 13 finished, 115 were cancelled and 17 script requests hit the browser cache. All 128 Runtime fetches completed and were reused by the 16 full-draft Next profiles. The separate character-only case made one document navigation to Vite with zero prefetches. All 97 journeys reconciled one quote, generation, stored reply and settlement apiece, with zero outstanding holds. The disposable Compose project was removed.

For reproduction use `compare.py` and `summarize.py` in `.artifacts/next-page-recovery-performance/` with both `:page-recovery` images. Copy the scripts to a fresh child of `.artifacts/` to retain the original reports. See `same-release.json`, `completed-batches.json` and `summary.json`. A preliminary run completed eight legacy generations before the timing observer failed to recognize the icon-only submit button. Counting the accessible label as well as visible text repaired the measurement before the 97-journey run.

### Confirm delivery on the atomic conversation opening response

The signed-in official-character flow previously performed a fresh mobile status GET before its atomic opening PUT. The PUT already checks the request origin, the current session owner's identity, the expected owner header and eligibility. The packaged Caddy site now marks status and opening responses with `X-Kyalulu-Next-Opening` when both source and destination route groups deliver Next for that cohort. With that initial capability and atomic opening support, the browser can start the owner-guarded write directly. The destination still checks status before history.

The old status-first path remains available for existing proxy configurations, guest visits, mixed route ownership and split opening settings. If a successful write lacks the delivery signal, the browser opens the exact saved conversation by document navigation and retains the draft for explicit review. The same session ID is still used after a lost response. Sign-out and owner mismatch close the stale composer. The owner draft remains scoped in storage.

The Windows browser test removed the delivery signal from a real successful opening response and verified a document navigation to that session, the original editable draft and zero quote or generation requests. The full coexistence suite also passed lost-response retry, stale revision, sign-out and execution target changes, localized page and chat recovery, normal App Router first send and rollback. See `.artifacts/next-opening-delivery-release/coexistence.log`. The first regression run stopped because Playwright could not wrap a built-in list method as an event listener. The corrected test runs with the same packaged application bytes. The correction is included in the corresponding-source archive in the table.

| Local bundle | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-opening-delivery-release-verified/kyalulu-cloud.tar.gz` | `e5e292f29da6a318f464` | `d851677baccf12300ceffb98f5cd4aded4a59fd7e5a88227c2bcd756708830b7` |
| `.artifacts/next-opening-delivery-recovery-verified/kyalulu-cloud.tar.gz` | `b430468eda289c69d340` | `817b275bff7612552b4e1ae68683444e792d6c95e0f16f008af77f406f02a0bf` |

Next build `0-IOFsF8GbV3PmxZBvOOQ` passed its production build and eleven routing and packaging tests. Both archives matched 996 corresponding worktree files. The release uses the preceding Vite build and retains twenty earlier worker inventories. The fallback retains the new Next assets for clients already using the candidate.

The loopback Linux comparison used the same build, FastAPI, Vite assets, Caddy limits, shaped Chromium profile and deterministic provider in all arms. The control set the new delivery signal to zero in the fixture. There were two eight-profile batches per path and drafting interval, with opposite orders within each interval. The controlled browser recorded when the textarea became editable instead of stopping at its first visible render.

| Pooled median, 16 profiles per path | Immediate, status first | Immediate, direct | Short, status first | Short, direct |
|---|---:|---:|---:|---:|
| Submit to start of opening PUT | 155 ms | 40 ms | 183 ms | 40 ms |
| Submit to editable chat textarea | 2.94 s | 2.46 s | 2.62 s | 2.54 s |
| Submit to quote request | 3.01 s | 2.51 s | 2.65 s | 2.59 s |
| Submit to first visible reply | 4.80 s | 4.41 s | 4.42 s | 4.64 s |

The immediate PUT started 103 and 118 ms sooner in the two paired orders. Input became editable 748 and 277 ms sooner, and first replies appeared 515 and 218 ms sooner. With a short draft, the PUT started 78 and 196 ms sooner. The two reply pairs moved 93 ms earlier and 351 ms later. The following section compares this build directly with Vite.

Every direct arm removed one pre-write status GET. The destination status request preceded history in all Next visits. The extra character-only visit made one document transition to Vite. All 65 journeys completed one quote, one model call, one stored reply and one settlement apiece, with no outstanding holds. The disposable stack was removed. To repeat the comparison, run `compare.py` in `.artifacts/next-opening-delivery-performance/` with the two `:opening-delivery` images. Copy it to a fresh child of `.artifacts/` to preserve the original files. See `summary.json`, `same-release.json` and `completed-batches.json`.

The Linux rehearsal passed 80 switch combinations across 20 routes and 238 HTTPS checks, including 24 expected 404 responses. It rejected the intentional wrong-wave probe. The signed-in browser kept its history and draft through both proxy rollback and the companion image, and the retained Next chunk stayed available. The temporary project was removed. Run `python .artifacts/next-opening-delivery-linux/rehearse.py` with `kyalulu-online-local:opening-delivery`, `kyalulu-cloud-local:opening-delivery`, `kyalulu-cloud-local:opening-delivery-recovery` and `kyalulu-relay-local:capacity`. See the rehearsal's `results.json`.

The 111 FastAPI files match the preceding build. The atomic opening boundary test passed and rejected wrong-owner and wrong-origin requests before creating history. Windows Chromium also passed active Cloud and paired-PC switching in both directions. Cloud matched three model requests and three settlements with zero outstanding holds. The Relay fixture recorded two PC submissions and zero direct Cloud requests. Legacy Mobile import and both installed-client sync cases passed. See the logs under `.artifacts/next-opening-delivery-release-verified/` and the import report under `.artifacts/next-opening-delivery-mobile-import/`.

Desktop Chrome upgraded worker `fe2e60537bd0735f3da1` to `e5e292f29da6a318f464` and ran a real GGUF turn offline. A fresh offline process found the saved reply and receipt by generation ID. Companion worker `b430468eda289c69d340` kept that result, the pending outbox and the held Next chunk. The migration document retained its separate isolation policy. Run `python tests/e2e_next_device_upgrade.py --old .artifacts/next-page-recovery-release/package/web --new .artifacts/next-opening-delivery-release-verified/package/web --rollback .artifacts/next-opening-delivery-recovery-verified/package/web --channel chrome --weights VERIFIED_SHARD_DIRECTORY`. See `.artifacts/next-opening-delivery-release-verified/offline-gguf-chrome.log`.

### Compare the opening-delivery candidate directly with Vite

The verified `0-IOFsF8GbV3PmxZBvOOQ` bundle supplies both the Next and Vite paths behind the same Linux proxy. Use the same 393 × 852, DPR 2 Chromium profile, 80 ms emulated network latency, 2 Mbps down, 750 kbps up and mock provider. Each batch uses eight fresh signed-in profiles, ordinary browser HTTP caching, blocked service workers and two local Relay Host sockets. The timing fixture repeats the immediate, 550 ms and 2.5 s requested drafting intervals in opposite frontend orders. As in the previous run, a local bound is met when the Next median is at or below its matched Vite median in both orders.

The Next trace checks that the owner-guarded opening PUT starts before any new status GET, the destination subsequently checks status before reading history, and the handoff stays in the same document. It separately timestamps the opening response, the route request, completed Runtime imports and the destination status request. Resource timestamps locate phases in the browser. They give no direct attribution to script evaluation, browser scheduling or network throughput.

The first run completed 48 visits before Relay rejected a reconnect with close code 1013. The reused fixture identity could still have its preceding connection registered. A bounded reconnect before measurement now waits for both Host sockets to report readiness. The final comparison uses a fresh disposable stack and the complete counterbalanced order from that run.

| Pooled median in seconds, Vite → Next, 16 profiles per frontend | Immediate | Short draft | Full draft |
|---|---:|---:|---:|
| Character entry to visible input | 5.99 → 1.74 | 6.40 → 1.77 | 5.87 → 1.79 |
| Submit to visible chat textarea | 1.34 → 2.17 | 1.13 → 2.32 | 0.94 → 1.84 |
| Submit to editable chat textarea | 1.50 → 2.41 | 1.40 → 2.38 | 1.31 → 2.09 |
| Submit to first visible reply | 3.64 → 4.28 | 3.34 → 4.27 | 3.26 → 4.08 |
| Entry-to-input plus submit-to-reply per profile | 9.56 → 6.10 | 9.77 → 6.08 | 9.14 → 5.89 |

The observed input-to-click intervals ranged from 35–94 ms, 585–648 ms and 2,553–2,581 ms. The waits above exclude drafting. In all six pairs Next met the paired bounds for the first input and the two waits combined. It missed the paired bounds for visible and editable chat input, quote start and first reply. Next replies came 0.73 and 0.60 s later in the immediate pairs, 0.66 and 1.04 s later in the short pairs, and 0.98 and 0.80 s later in the full pairs. Quote requests began 0.20–0.67 s later across the six pairs. The latest local comparison therefore leaves a consistent post-submit gap across the three conditions.

Within Next, median route request to destination status start was 1,085, 1,022 and 522 ms. In profiles with both RSC and Runtime completion timestamps, the median route request to the last observed Runtime completion was 939 ms across ten immediate profiles, 851 ms across eight short profiles and 7 ms across eleven full profiles. In that full-draft subset, 119 ms elapsed from the last observed route dependency completion to destination status start. These timings overlap and their medians should be read independently. The immediate and short results point to reducing the Runtime code on the critical path. Pooled quote-fetch medians across the three drafting conditions were approximately 578–669 ms on Next and 291–325 ms on Vite under this fixture.

The immediate sends made zero prefetch requests. Short-draft Next profiles started 128 prefetches, cancelled 112 and observed 20 script cache hits. The full-draft profiles reused all 128 prefetched scripts. The mixed-route visit navigated once by document to Vite chat with zero prefetches. All 97 visits made one quote, sent and saved one turn, and settled once with zero outstanding holds. The temporary Compose project was removed. See `.artifacts/next-opening-delivery-frontend/summary.json` and `same-release.json`. Use `compare.py` and `summarize.py` from the same directory with the named `:opening-delivery` images. Copy the scripts to a fresh child of `.artifacts/` before repeating.

### Compare loading sign-in and execution controls on demand

Build `_EXpKxCE1Cz-tPVzy743J` moved the registration picker, remote entry and route-gated sign-in UI out of the signed-in chat imports. The production manifest's combined Runtime and ActiveChat imports went from 11 scripts and 422,778 decoded bytes to 10 scripts and 396,898 bytes, counting a shared file once. The candidate's sign-in and picker scripts were absent from the signed-in opening requests recorded from drafting through first reply in all 16 candidate profiles. The Web type check, 63 focused tests, Windows Chromium coexistence suite and paired-PC tests passed. The coexistence suite exercised fixture login, Escape dismissal, route-gated guest pages, switching to Device or PC, and same-URL recovery.

The Linux comparison used the immediate drafting condition, the same emulated network and Chromium profile, two fixture Relay Host sockets and the same mock model. It alternated the build order across two pairs of eight fresh signed-in profiles per build. Timings are medians in seconds.

| Phase | Pair 1 selected → on-demand | Pair 2 selected → on-demand |
|---|---:|---:|
| Character entry to visible input | 1.74 → 1.83 | 1.89 → 1.82 |
| Submit to editable chat textarea | 2.63 → 2.81 | 2.52 → 2.40 |
| Submit to quote request | 2.69 → 2.88 | 2.58 → 2.48 |
| Submit to first visible reply | 4.58 → 4.93 | 4.45 → 5.68 |
| Generation POST to full response | 0.78 → 1.16 | 0.95 → 2.31 |

All 32 journeys sent, persisted and settled one turn each, with zero outstanding holds. All four temporary Compose projects were removed. The editor and quote pairs changed direction, and the full generation response took longer in both candidate batches. The comparison leaves the cause of the longer response interval unresolved. The release selection stays with `0-IOFsF8GbV3PmxZBvOOQ` because first reply missed both paired bounds. The four experimental source files were restored from the verified release. Both selected release and recovery archives were rechecked against 996 worktree source files, and their SHA-256 values matched the recorded digests.

Run `compare.py` from a fresh child of `.artifacts/` with `baseline 1`, `candidate 1`, `candidate 2` and `baseline 2` in order. The original driver and four reports are under `.artifacts/next-optional-ui-comparison/`. The trial package at `.artifacts/next-optional-ui-release/kyalulu-cloud.tar.gz` has SHA-256 `3e16c0991135bd6755a60da8e8350ef58644a7a579bcb27195703e623a2ecf0c` and uses the two `:optional-ui` Linux images. The comparison uses the `:opening-delivery` images for the selected build.

### Locate the immediate-send delay around the quote

Build `0-IOFsF8GbV3PmxZBvOOQ` served both frontends from the same local images. The immediate-send comparison used Chromium 151.0.7922.34 at 393 × 852, normal HTTP caching, blocked service workers, the existing 80 ms emulation profile and a deterministic provider. Run order was Vite, Next, Next, Vite with eight fresh signed-in accounts per batch. The 32 browser sends, stored replies and settlements reconciled one to one. The disposable Compose project was removed.

The fixture records request-to-response durations in Chromium and FastAPI using their individual monotonic clocks. Caddy marks its proxy branch entry and upstream headers. Each observation is joined by a disposable request ID, which is dropped from the final report. For generation, FastAPI measures through the final SSE event containing the reply. Chromium records only network durations and the existing client completion timing. Preliminary runs exposed two fixture defects. The browser can cancel the response body after consuming the terminal SSE event, and attaching an additional observer separates two inherited stopwatch starts. The final run handles stream termination and retains event-order checks on the shared request trace. Preliminary samples are excluded.

| Median across 16 profiles per frontend | Vite | Next |
|---|---:|---:|
| Character entry to visible input | 5.88 s | 1.75 s |
| Submit to quote request | 1.92 s | 2.56 s |
| Quote request to parsed response in the client | 275 ms | 591 ms |
| Quote request duration inside FastAPI | 242 ms | 520 ms |
| Generation POST to full response in the client | 988 ms | 1,042 ms |
| Generation POST to final SSE event inside FastAPI | 949 ms | 992 ms |
| Submit to first visible reply | 3.31 s | 4.40 s |

The Next quote started 796 and 535 ms later in the paired orders. The browser's quote interval increased by 279 and 412 ms, and the FastAPI interval by 236 and 351 ms. The generation POST to client completion moved from 1,042 to 1,026 ms in the first pair and from 956 to 1,044 ms in the second. In this fixture the repeatable gap is concentrated before the generation POST.

The session-list request was still in flight at quote start in 16 of 16 Next visits and zero of 16 Vite visits. The 393 px layout hides the chat sidebar. `ActiveChat` also uses the list for session identity and recovery of old navigation drafts. The overlap makes this request a candidate for a controlled scheduling experiment. It leaves causation and the impact on desktop behavior open. Compare postponing only the list on the eligible small-screen first-send path while preserving desktop access, authentication, old-draft recovery and the ledger checks.

Use `.artifacts/next-reply-transport/measure.py` and `summarize.py` from a fresh child of `.artifacts/` with the `:opening-delivery` images and the same Playwright Chromium. The fixture changes are confined to temporary files. The raw timing and aggregate reports are `same-release.json` and `summary.json`.

### Test deferring the initial session-list request

Run the selected Next build with the same loopback Docker stack, 393 × 852 browser profile, mock provider, two Relay hosts and immediate sends. Both arms intercept the exact session-list GET, including its cache-busting query, after the character input has loaded. The control releases it immediately. The deferred arm releases the first list request only when that profile finishes receiving its quote. Subsequent list requests continue as usual. An initial fixture run missed the query-bearing request and is excluded. In the final run all 16 deferred visits held their initial list until their quote completed. The median hold was 945 and 930 ms in the two arm orders.

| Batch medians, control → deferred | Pair 1 | Pair 2 |
|---|---:|---:|
| Submit to editable chat textarea | 2.70 → 2.43 s | 2.43 → 2.43 s |
| Submit to quote request | 2.75 → 2.51 s | 2.48 → 2.48 s |
| Quote request to parsed response | 620 → 631 ms | 593 → 598 ms |
| Quote duration inside FastAPI | 547 → 532 ms | 513 → 495 ms |
| Submit to first visible reply | 4.90 → 4.42 s | 4.31 → 4.32 s |

The first pair already differed by 165 ms in character input time before interception began. Across the two pairs, delaying the list reduced FastAPI quote medians by 15–18 ms and browser quote waits increased by 5–11 ms. The first-reply improvement occurred in one pair. This leaves the larger Vite-to-Next quote gap unexplained and the selected release retains its existing list timing. All 32 sends, saved replies and settlements reconciled one to one, with zero outstanding holds, and the disposable project was removed.

Repeat with `.artifacts/next-session-list-schedule/compare.py` from a fresh child of `.artifacts/`. It uses the shared `next-reply-transport` fixture and the same `:opening-delivery` images. The final data is in `same-release.json` and `summary.json`.

### Measure the phases of FastAPI quote preparation

The same verified build and images completed another immediate-send comparison in Vite, Next, Next, Vite order, eight signed-in accounts per batch. The fixture binds durations to each request with a context variable and records only duration and history-mode metadata. It records elapsed time including awaits. The wrapped calls include SQLite connection and scheduling time, so this measurement cannot isolate SQL execution.

| Median inside FastAPI, Vite → Next | Pair 1 | Pair 2 |
|---|---:|---:|
| Whole quote response | 234 → 516 ms | 341 → 549 ms |
| `CloudGenerations.prepare` | 211 → 477 ms | 319 → 503 ms |
| Stored history and revision | 27 → 168 ms | 70 → 207 ms |
| Memory scope selection | 29 → 118 ms | 69 → 113 ms |
| Settings load | 13 → 80 ms | 49 → 31 ms |
| Prompt compilation | 1.71 → 1.99 ms | 1.98 → 2.31 ms |
| Quote persistence | 13 → 12 ms | 12 → 23 ms |

The phase medians are independent, and preparation includes the history, settings, prompt and memory calls. All 16 Vite quotes captured the history revision within the quote. All 16 Next quotes carried the revision returned by the atomic opening write and validated it against the stored snapshot. The two paths use the same history resolver with different revision arguments. No fixture request had enabled memory retrieval. All 32 generations, stored turns and settlements reconciled, with zero outstanding holds. The fixture project was removed.

The largest repeated gaps were the stored-history and memory-scope operations. The current scope path can open a write transaction even when it returns an existing identity. Check CPU quota sensitivity and the revision modes before attributing the difference to a query or changing the transaction boundaries. Carry forward same-account isolation, stale-revision rejection, scope migration rules and quote-to-generation fingerprint agreement. The release candidate remains the verified `0-IOFsF8GbV3PmxZBvOOQ` build.

Run `.artifacts/next-quote-phases/measure.py` from a fresh child of `.artifacts/` using the shared timing fixture and the `:opening-delivery` images. See `same-release.json` and `summary.json` for durations and reconciliation.

### Isolate the FastAPI CPU quota in the first-send fixture

Keep the selected images, mock provider, two Relay sessions, Chromium profile and memory and task limits from the quote phase comparison. Switch only the disposable FastAPI container between 0.5 and 1 CPU and read the applied cgroup quota before every batch. The four combinations run in Vite 0.5, Next 0.5, Next 1, Vite 1 order and then in reverse. Each batch uses eight fresh profiles. Every visit completed its send and persisted and settled once, with zero outstanding holds. The temporary project was removed.

| Pooled medians across 16 profiles per combination | Vite 0.5 CPU | Vite 1 CPU | Next 0.5 CPU | Next 1 CPU |
|---|---:|---:|---:|---:|
| FastAPI quote | 285 ms | 174 ms | 422 ms | 169 ms |
| Stored history and revision | 83 ms | 27 ms | 155 ms | 57 ms |
| Memory scope selection | 86 ms | 23 ms | 51 ms | 25 ms |
| Submit to quote request | 1.96 s | 1.44 s | 2.59 s | 3.46 s |
| Submit to first visible reply | 3.44 s | 2.70 s | 4.19 s | 4.51 s |

FastAPI quote medians improved with 1 CPU in both orders. On Next they changed from 389 to 203 ms and from 458 to 139 ms. FastAPI's measured throttle count fell from 22–25 periods per batch at 0.5 CPU to 2–5 at 1 CPU across both frontends. The 1 CPU Next batches still differed substantially before quote start. Their route request began 0.64 and 1.60 s after submit, and the per-profile median from route request to destination account status start was 1.20 and 2.76 s. First reply moved from 4.03 to 3.74 s in one Next pair and 4.40 to 6.40 s in the other. Capacity is a lever for the quote phase in this fixture. End-to-end first reply still needs its own acceptance on the destination host and network.

Run `.artifacts/next-quote-cpu/compare.py` from a fresh child of `.artifacts/` using the shared phase fixture and the `:opening-delivery` images. See `same-release.json` and `summary.json` for the applied limits, cgroup counters and raw timings.

### Compare supplied and captured history revisions within Next

Hold the Next build, profiler, 1 CPU FastAPI limit and immediate-send workload fixed. The control passes the saved opening revision to the real quote implementation. The comparison fixture clears the revision on a copy of the synthetic quote request and asks that implementation to capture it. It asserts that the captured revision equals the original receipt before returning the quote. Both arms leave the browser's generation request and generation validation on the existing path. The fixture uses the real storage and accounting on disposable data.

| Batch medians, supplied → captured | Pair 1 | Pair 2 |
|---|---:|---:|
| Stored history and revision | 148 → 65 ms | 108 → 95 ms |
| Whole quote response inside FastAPI | 289 → 425 ms | 259 → 269 ms |
| Submit to quote request | 2.89 → 1.98 s | 1.99 → 2.15 s |
| Submit to first visible reply | 4.14 → 4.44 s | 3.60 → 3.63 s |

The history resolver interval fell in both captures, while the whole quote and first reply took longer in both pairs. The first pair already differed by about 0.91 s before the fixture's quote-stage change could act. The comparison leaves the differences in per-stage scheduling unresolved and provides no release case for changing the revision handshake. All 32 visits completed one generation, one saved turn and one settlement, with zero outstanding holds. The project was removed. The selected release keeps the supplied-revision path and all current revision checks.

Repeat with `.artifacts/next-quote-revision-mode/compare.py` from a fresh child of `.artifacts/`. It uses the shared quote and CPU fixtures and `:opening-delivery` images. See `same-release.json` and `summary.json`.

### Give the chat route response priority over chat-only scripts

Keep the verified Next build and the 1 CPU FastAPI fixture. Intercept the three immutable ActiveChat scripts outside the Runtime manifest on all visits. The control releases them immediately. The comparison releases them after the browser finishes the successful App Router fetch. Runtime's shared scripts and the account check keep their existing paths. The initial instrumentation missed some resource completions. The final run accounts for the delivery URL suffix and terminal fetch events and asserts that all expected scripts are intercepted.

| Batch medians, control → route first | Pair 1 | Pair 2 |
|---|---:|---:|
| Submit to App Router request | 0.67 → 1.61 s | 0.75 → 0.60 s |
| App Router request to destination status start | 1,126 → 1,038 ms | 1,001 → 976 ms |
| Submit to editable chat textarea | 2.19 → 3.38 s | 2.10 → 2.08 s |
| Submit to first visible reply | 3.81 → 4.81 s | 3.47 → 3.62 s |

All 48 held scripts across the 16 route-first visits resumed after their route fetch, with no timeout. The median holds were 121 and 348 ms. The account check started slightly earlier relative to the route in both pairs. The first pair also incurred a longer wait before the route request. Visible reply was later in both pairs, so the selected release keeps its current script ordering. All 32 fixture visits opened in the same document, checked destination status before requesting history, and generated, saved and settled once. The disposable Docker project was removed.

Run `.artifacts/next-chat-route-first/compare.py` from a fresh child of `.artifacts/` using the shared timing fixture and `:opening-delivery` images. The reports are `same-release.json` and `summary.json`.

### Verify an account change while the first chat transition is pending

The Windows Chromium fixture runs the selected release's packaged Next service behind the local Caddy policy. After account A's opening write completes, it holds the App Router request, changes the fixture session cookie to account B and resumes the request. The destination status and the first history request use account B's scope. Account B sees an empty composer. The fixture observes no quote or generation POST. It then restores account A's cookie and reloads the same chat URL. The exact draft is editable again, and the fixture still observes zero quote and generation requests for that conversation.

The first integrated attempt passed the handoff check while its shared cookie jar interfered with the original tab's later composer check. The final check uses a separate browser context with a restored copy of the fixture sign-in. The full coexistence suite then passed, including its full history and credit reconciliation, failed-script recovery, proxy rollback and offline startup. This is a local synthetic account-switch check of the selected build. Real OAuth and cross-device session propagation remain destination acceptance cases.

Reproduce with `.artifacts/next-chat-route-first/check_handoff_account.py` using the installed workspace Next runtime, matching Playwright Chromium and the selected package. The final record is `handoff-account-isolated.log`.

### Check Firefox and WebKit on Windows

Exercise the selected build `0-IOFsF8GbV3PmxZBvOOQ` at a 393 × 852 viewport. The fixture sends a real HTTP redirect from a separate loopback HTTPS origin and mocks the identity exchange and generation in FastAPI. It checks the official character HTML and canonical URL with scripts disabled, activates the conversation button with the keyboard, submits through the mock callback, reloads the chat and rolls all page switches back to Vite. A separate disposable Firefox profile exercises the device shell. No physical browser or model provider participates.

| Engine | Cloud journey and proxy rollback | Device shell and worker lifecycle |
|---|---|---|
| Firefox 153.0, English UI | Passed. One mock authorization request, one quote, one generation, one saved turn and one settlement. Reload and Vite rollback preserved the history and unsent draft. | Passed after stopping the disposable loopback listener. Upgraded the companion Vite worker to the selected Next worker, reopened the saved device chat in a fresh browser process with the listener down, retained its draft and outbox, checked migration isolation, and restored the Vite worker and held chunk. |
| Playwright WebKit 26.5, Japanese UI | The final journey completed and reconciled once. Review stays open because a cancelled stylesheet load during the first-send navigation produced an unhandled rejection. The error reproduced with native navigation and no Playwright request interception. | Open. A secure isolated context registered the older worker and created its cache. The worker was still installing after 30 seconds with no controller. An earlier 120-second controller wait also expired. |

The Firefox sandbox process initially exited while creating a Windows registry key. A host launch with a disposable profile completed. Firefox's Playwright offline emulation returned `NS_ERROR_OFFLINE` at the cold root navigation after a successful update. The passing transport-loss run keeps the browser's offline emulation disabled and verifies that the actual fixture listener refuses connections during the reopen. The shardless run checks persistence and launch behavior.

Playwright WebKit rejected the original redirect interception. Both final Cloud runs use real local HTTPS responses. WebKit's final report records `[object Event]` from the cancelled `/_next/static/css/77d36f1879029b46.css` during first send, alongside one earlier visit that reached chat but missed the five-second reply wait. Keep the strict page error check and investigate the navigation and worker install before claiming WebKit acceptance. The prior desktop Chrome offline GGUF evidence and the Firefox shell evidence leave physical Android and iPhone acceptance open.

Run `.artifacts/next-cross-browser/verify.py firefox` and `verify.py webkit` with the matching Playwright engines and installed workspace Next dependencies. For the Firefox shell test run `verify_device_shell.py firefox --disconnect`; use `verify_device_shell.py webkit` for the installation probe. See `firefox-native-navigation.log`, `firefox-real-disconnect.log`, `webkit-native-navigation.log` and `webkit-device-diagnostics.log`.

## Current local release candidate

Next build `HhX6361m-9hQW6dhAOC8u` keeps the localized return status visible while a signed-in callback resolves its saved destination. The intermediate home screen stays unmounted. The focused login-return regression, 38 Web tests across login, session setup and first-send behavior, and the Next type check passed.

The packaged build passed the 393 × 852 Cloud journey on Windows Chromium, Firefox 153.0 and Playwright WebKit 26.5. The Firefox and WebKit fixtures each completed one simulated authorization, quote, generation, stored turn and settlement. Both preserved history and the unsent draft after proxy rollback, with zero unhandled browser errors. The combined run also emitted one FastAPI incomplete-response diagnostic during the Firefox case. The journey and reconciliation assertions still passed.

Desktop WebKit upgraded an installed Vite worker directly to the candidate. After the loopback listener stopped, a fresh browser process reopened its existing isolated device chat with the same conversation ID, draft and pending outbox. Reconnecting allowed the companion worker to restore the Vite delivery, and the held Next chunk remained available. This checks the shell, upgrade and recovery. The last real offline GGUF turn was on desktop Chrome with the preceding `0-IOFsF8GbV3PmxZBvOOQ` build.

Three cold Chromium 151.0.7922.34 profiles per frontend compared the candidate's Mocha entry and its bundled Vite fallback behind the same loopback proxy. The 393 × 852 profiles used 80 ms emulated latency, 2 Mbps download, 750 kbps upload and blocked service workers. Each column is a median.

| Character entry | Vite | Next |
|---|---:|---:|
| First readable heading | 870 ms | 558 ms |
| First usable character input | 2,260 ms | 1,618 ms |
| LCP at first interaction | 2,032 ms | 1,228 ms |
| Initial JavaScript transfer | 317,382 B | 153,239 B |
| Completed API reads to usable input | 3 | 1 |

All three captured drafts per frontend matched the submitted text at the login sheet. The three candidate logins sent and persisted the intended first message once per journey. Their median from the fixture login click was 1,241 ms to chat and 2,171 ms to the first reply. The previous build's balanced signed-in comparison put the median from immediate submit to first visible reply at 3.31 s on Vite and 4.40 s on Next. Repeat that matched signed-in comparison on the destination host before expanding traffic.

Docker Desktop ran the candidate on Linux amd64 behind Caddy. Next and FastAPI started as non-root processes with read-only root filesystems. The rehearsal passed all 80 individual switch combinations across 20 declared routes. The deliberate wrong-wave probe was rejected, and pilot, quarter and all assigned the expected cohorts. Both the proxy rollback and replacement with the companion Cloud image preserved signed-in history, the unsent draft and the held immutable chunk. The corresponding-source endpoint returned the archive bytes from the candidate. The Next cgroup peaked at 326.6 MiB in this rehearsal with no OOM kill. The disposable Compose project, network and data volume were removed.

| Local artifact | Worker | SHA-256 |
|---|---|---|
| `.artifacts/next-oauth-return-release/kyalulu-cloud.tar.gz` | `2dd25ec38bea01165df6` | `6e21cdaf1c7d45792124f2140d676fc3d425508ced5bb574d8c16e80139ebdef` |
| `.artifacts/next-oauth-return-recovery/kyalulu-cloud.tar.gz` | `94341d9af19480a93719` | `d208c87fe899bf253f35d8a2db49c076c592f0952af640fa82432b1675afdd85` |

Both archives use the configured `https://relay.kyalulu.com` Relay origin. The Linux rehearsal resolves the application and Relay hostnames within its disposable fixture. Each archive matched 996 corresponding files from the `4f24140` worktree. The verifier checked 1,364 candidate members and 1,078 recovery members. Reproduce with `scripts/verify_online_release.py DIRECTORY --expected-sha256 DIGEST --expected-relay-origin https://relay.kyalulu.com --compare-worktree`.

Run `verify.py webkit firefox --candidate` and `verify_device_shell.py webkit --candidate --legacy --disconnect` from `.artifacts/next-cross-browser/` with the workspace venv and the matching Playwright browsers. For the character entry measurement use `tests/e2e_online_coexistence.py` with `--samples 3`, the extracted candidate web directory and the matching Node build. See `candidate-cross-browser.log`, `candidate-chromium-measurement.log` and `candidate-webkit-legacy-device.log` in the release directory. For Linux, run `.artifacts/next-oauth-return-linux/rehearse.py` with `kyalulu-online-local:oauth-return`, `kyalulu-cloud-local:oauth-return`, `kyalulu-cloud-local:oauth-return-recovery` and `kyalulu-relay-local:capacity`. The rollout and recovery evidence is in its `results.json`.

| Migration stage | Verified scope | Remaining acceptance |
|---|---|---|
| 0. Baseline | Route inventory, prior public HTTP sample, local reproduction of the direct-navigation 404 and three-sample UX baseline | The destination operator identifies the deployed revision and routing configuration. |
| 1. Coexistence | Same-origin Caddy delivery, current Linux container startup, cohorts, CSP, old chunks and route rollback on loopback | The destination operator verifies TLS, headers, deployed predecessor worker inventories and resource limits. |
| 2. Character to first send | Public HTML, share metadata, keyboard draft recovery and fixture login in Chromium, Firefox and WebKit | Repeat with the authorized identity provider and target device profiles. Apply the first-reply performance budget before expanding beyond the pilot. |
| 3. Cloud chat | Quote, consent, interruption, in-flight account change, recovery, active rollback and synthetic ledger reconciliation | Run the target load with real integrations and the agreed error and latency budgets. |
| 4. Remaining online pages | Route switches, account and role checks, publication withdrawal and language changes in the local browser suite | Validate all selected routes with staging configuration and roles. |
| 5. Device, remote PC and PWA | Desktop Chrome offline GGUF on the preceding build, Firefox and WebKit shell upgrades and transport-loss recovery, legacy data import, sync conflicts and fixture Relay switching | Verify an installed upgrade, inference and recovery on physical Android and iPhone devices. Exercise the real Relay and paired PC. |
| 6. Cutover and retirement | Latest release and companion image, local wave checks, proxy and image recovery preserving fixture history | Production authorization, live observation, followed by legacy online delivery retirement. |

## 2026-12-01 · Stage 2 candidate `1ce9772`

Built from the clean detached checkout of `1ce9772a4e8ce08e8daf74d56a57f69f88fc7949`. Windows Node 26.5.1, pnpm 10.30.1 and uv 0.12.5 ran through WSL interop. The pinned SDK inputs matched all 56 SDK and four runtime digests at llama revision `46ca246de9bb1c35269722a6240d37d9dfd79cad`. Both archives bind the unified worker to `https://relay.kyalulu.com`. The candidate also binds the Next build to that origin.

### Exact release pair

| Archive under `.artifacts/stage2/` | SHA-256 | Next build ID | Worker | Verified members |
|---|---|---|---|---:|
| `candidate/kyalulu-cloud.tar.gz` | `48da85ab935a90889fcbc1a72448becfba559dcb1d36f59ab11b4900bcc93676` | `5YQRdXYA8FNm3eo4zXJpn` | `8e74f3a0d4128a84ece1` | 736 |
| `recovery/kyalulu-cloud.tar.gz` | `f646d26e295bed7b2eeceb1b689ebeaca1e4d5e73e1dcd0560867c10ab1f9cc3` | — | `128b99b1cc841fcbc177` | 450 |

The corresponding-source archive SHA-256 values are `1e9e6d38230f677267d356b525ca7418c59dc217397094ab636879e349323c41` and `a13252d75c527031e1dc16b11b31780006848e684af4b7d50214049f32436f50` in release order. All 1,545 corresponding-source members matched by path and content across the archives, and the verifier compared 996 worktree files for each. The candidate and recovery each retain all 117 Next static files and 50 hashed assets in the eligible immutable inventory of the verified historical `2dd25ec38bea01165df6` worker. Recovery also retains the 117 Next static files and 50 hashed assets in the candidate's worker inventory. These inventory counts include paths the releases share.

The catalog generator run under the installed Python 3.14.7 changed the tracked Unicode casefold table. I restored the committed table and rebuilt both frontends before packaging. The clean rebuild changed the unified device chunk hash. The older archive at SHA-256 `6e21cdaf1c7d45792124f2140d676fc3d425508ced5bb574d8c16e80139ebdef` supplied the verified retained assets.

```powershell
pnpm install --frozen-lockfile
uv sync --locked --all-packages --all-extras --no-install-workspace
uv run --no-sync python scripts/build_app_catalog.py
# Restore the committed casefold table when regeneration changes it.
$env:VITE_RELAY_ORIGIN = 'https://relay.kyalulu.com'
pnpm --filter web build:app
pnpm --filter online build
uv run --no-sync python scripts/sync_online_route_groups.py
$base = '.artifacts/stage2'
uv run --no-sync python scripts/prepare_cloud_bundle.py --online --web-dist .artifacts/unified-app --retain-web "$base/prior/web" --expected-relay-origin $env:VITE_RELAY_ORIGIN --output "$base/candidate"
# Verify the candidate and extract it before packaging the companion.
uv run --no-sync python scripts/verify_online_release.py "$base/candidate" --expected-sha256 48da85ab935a90889fcbc1a72448becfba559dcb1d36f59ab11b4900bcc93676 --expected-relay-origin $env:VITE_RELAY_ORIGIN --compare-worktree
uv run --no-sync python scripts/prepare_cloud_bundle.py --unified --web-dist .artifacts/unified-app --retain-web "$base/candidate/package/web" --retain-web "$base/prior/web" --expected-relay-origin $env:VITE_RELAY_ORIGIN --output "$base/recovery"
uv run --no-sync python scripts/verify_online_release.py "$base/recovery" --expected-sha256 f646d26e295bed7b2eeceb1b689ebeaca1e4d5e73e1dcd0560867c10ab1f9cc3 --expected-relay-origin $env:VITE_RELAY_ORIGIN --compare-worktree
```

`prepare_cloud_bundle.py` ran the PWA preparation, built-manifest route validation, source collection and retained-asset integrity checks. The `verify-pair.ps1` fixture computed each SHA-256 independently with `Get-FileHash` and extracted the verified archive with `tar.exe`. Reports are in `.artifacts/stage2/{candidate,recovery}-verification.json`.

### Linux Docker and browser recovery

Docker Desktop 29.9.2 ran the extracted Linux amd64 pair behind Caddy 2.10.2 with the application and Relay names mapped within the loopback fixture. Next and Cloud ran non-root with read-only filesystems. The running application, Cloud runtime and web assets matched the archive manifest byte for byte. The shared route manifest exercised all 80 individual group/route combinations across 20 routes, as well as the character-only pilot and pilot, quarter, and all cohorts. The bundled probe rejected a deliberately incorrect wave. Public checks covered rendered Mocha HTML, canonical URL, CSP nonce, image optimization, hydration and immutable assets, the corresponding-source download, and device and migration headers.

- The local identity callback returned the guest to the intended chat. One quote and one generation produced one durable turn and one settlement with zero outstanding holds. Reload preserved the saved reply. Holding the App Router request after account A's opening, switching to B, and resuming caused the destination to read B's status and history only. Restoring A recovered the draft. This switch produced zero quote or generation POSTs.
- Switching all page groups to Vite preserved Cloud history, an unsent draft and a fetched Next chunk. The proxy kept the prior release's immutable chunk byte-identical. Stopping the Cloud writer before changing to the recovery image preserved the history and draft and restored the verified recovery worker.
- Chromium installed the Vite recovery worker and upgraded to the candidate on the same Docker-backed HTTPS origin. It reopened the device conversation offline. Activation of the companion worker preserved the saved history messages, draft and pending outbox. Recovery served the expected worker bytes and the held Next chunk. The device test exercised the existing stored opening with no inference weights.

```powershell
docker build --build-arg NODE_VERSION=26.5.1 --build-arg NEXT_BUILD_ID=5YQRdXYA8FNm3eo4zXJpn -t kyalulu-stage2-online:candidate "$base/candidate/package/online"
docker build -t kyalulu-stage2-cloud:candidate "$base/candidate/package"
docker build -t kyalulu-stage2-cloud:recovery "$base/recovery/package"
$env:PYTHONPATH = 'runtime'
uv run --no-sync python "$base/rehearse-linux.py"
uv run --no-sync python "$base/linux-account.py"
uv run --no-sync python "$base/linux-device.py"
uv run --no-sync python tests/e2e_next_device_upgrade.py --old "$base/recovery/package/web" --new "$base/candidate/package/web" --rollback "$base/recovery/package/web"
uv run --no-sync python -m pytest tests/test_online_release_relay.py tests/test_online_rollout_probe.py tests/test_online_route_groups.py -q
uv run --no-sync python -m pytest tests/test_cloud_parity.py tests/test_cloud_model_choices.py tests/test_cloud_cost_accounting.py -q
```

The 13 release checks and 81 opening, revision validation, quote and accounting checks passed. Linux rehearsal evidence is in `.artifacts/stage2/results.json`, `linux-account-result.json` and `linux-device-result.json`. The preliminary Windows Caddy coexistence driver stopped at its single-CSP-header assertion. The subsequent Linux rehearsals exercised the intended login, account-switch and worker cases and completed their cleanup assertions.

### Matched first-reply measurement

The exact candidate and its bundled Vite fallback served the signed-in Mocha character journey through the same Windows-hosted Linux Docker stack. Chromium 151.0.7922.34 used fresh 393 × 852 mobile contexts with DPR 2, empty HTTP caches on entry, normal cache reuse within each visit, blocked workers, and 80 ms latency with 2 Mbps download and 750 kbps upload. Synthetic accounts started with the same eligibility, consent, credits and empty history. FastAPI used a deterministic in-process provider with a 120 ms fixture delay. The per-condition order alternated Vite/Next and Next/Vite across four paired blocks of eight simultaneous visits per frontend. The same CPU set and container settings applied throughout. Next had 1 CPU and 288 MiB, FastAPI 0.5 CPU and 288 MiB, Caddy 0.25 CPU and 192 MiB, and Relay 0.25 CPU and 96 MiB.

Input timing ends at the first editable character field. The two submit timings start at the browser's submit-button click. Editable chat is the first rendered, enabled chat textarea. First reply is the first observed painted frame, sampled with two animation frames after the fixture reply appears in the DOM. The immediate visits had 38–84 ms from filling the draft to click. The representative draft visits had 2,558–2,609 ms. The drafting interval is outside both submit metrics.

| Condition and metric | Vite p50 / p95, seconds | Next p50 / p95, seconds | Successful n per frontend | Failed or timed out per frontend |
|---|---:|---:|---:|---:|
| Immediate · usable public input | 5.943 / 6.063 | 1.797 / 2.011 | 32 | 0 |
| Immediate · submit to editable chat | 1.226 / 2.203 | 2.345 / 2.804 | 32 | 0 |
| Immediate · submit to first reply | 3.009 / 5.824 | 3.859 / 4.342 | 32 | 0 |
| Draft · usable public input | 5.909 / 5.951 | 1.764 / 1.987 | 32 | 0 |
| Draft · submit to editable chat | 0.937 / 1.247 | 1.888 / 2.097 | 32 | 0 |
| Draft · submit to first reply | 2.496 / 2.694 | 3.243 / 3.691 | 32 | 0 |

All 128 main visits completed, with one quote, provider generation, saved turn and settlement per visit. Reload produced zero duplicate sends. The ledgers finished with zero outstanding holds. Four preliminary smoke visits, one per frontend and condition, passed and were excluded from the table. No main visits were excluded.

| Next as a percentage of Vite | Immediate, estimate (95% interval) | Draft, estimate (95% interval) | Budget verdict |
|---|---:|---:|---|
| Usable input p50 | 30.2% (28.4–31.3%) | 29.9% (29.3–31.1%) | Pass in both at ≤80% |
| First reply p50 | 128.3% (77.0–141.0%) | 129.9% (124.4–141.8%) | Fail in both at ≤110% |
| First reply p95 | 74.6% (66.2–136.6%) | 137.0% (125.7–140.5%) | Immediate point estimate passes. Draft fails at ≤115%. |

The intervals use 8,000 bootstrap replicates of the paired blocks and visits within each block. With 32 visits per frontend and condition, the nearest-rank p95 is the second-largest observation. One immediate Vite batch had a 5.26 s median first reply, compared with 2.61–3.08 s in its other batches. It remains in the analysis. Next was slower in three of the four immediate pairs and all four draft pairs. The local p95 is indicative. **Chat rollout is blocked by the first-reply budget.**

| Median phase span in ms | Immediate Vite | Immediate Next | Draft Vite | Draft Next |
|---|---:|---:|---:|---:|
| Submit to atomic opening write start | — | 35 | — | 29 |
| Atomic write start to App Router request | — | 598 | — | 545 |
| Submit to split opening intro response complete | 643 | — | 453 | — |
| App Router request to destination account check start | — | 1,103 | — | 386 |
| Status request to completed body | 306 | 99 | 252 | 101 |
| Status body complete to quote request | 618 | 569 | 502 | 793 |
| Submit to quote request | 1,796 | 2,395 | 1,381 | 1,922 |
| Quote duration in browser / FastAPI | 295 / 239 | 571 / 436 | 311 / 270 | 550 / 438 |
| Quote body complete to generation dispatch | 1 | 1 | 1 | 1 |
| Submit to generation dispatch | 2,070 | 3,088 | 1,682 | 2,429 |
| Generation dispatch to reply visibility observed by driver | 1,216 | 1,158 | 1,071 | 1,024 |

Every phase median in the table uses 32 visits. The atomic write span includes the response and the time until App Router dispatch. On Next, all 64 opening writes returned 201. The destination status request preceded the history request. Next's App Router request to status start was substantially longer on immediate submits, with eight runtime scripts per draft visit already available before navigation in the drafting condition. The quote started 0.60 s later on immediate visits and 0.54 s later after drafting. The browser quote interval increased by 276 and 239 ms, of which FastAPI elapsed time accounted for 197 and 168 ms at the median. Generation dispatched about 1.02 s and 0.75 s later. After dispatch, the driver observed the reply slightly sooner on Next in both conditions. These are medians of overlapping phase measurements. The results locate the delay before dispatch and leave the contribution of each underlying scheduling or storage operation open. The candidate retained its opening transaction, destination account check, history revision validation, quote binding, and save and settlement paths.

```powershell
uv run --no-sync python "$base/measure-stage2.py" --smoke
uv run --no-sync python "$base/measure-stage2.py"
uv run --no-sync python "$base/summarize-stage2.py"
docker image rm kyalulu-stage2-online:candidate kyalulu-stage2-cloud:candidate kyalulu-stage2-cloud:recovery
```

The timing adapter reused the opening comparison and transport fixtures with the pinned images. The full evidence is under `.artifacts/stage2/` in `same-release.json`, `completed-batches.json`, and `latency-summary.json`. The temporary Compose containers, networks, volumes and three stage images were removed.

### Developer preview experiment

In a disposable source copy of the candidate, each frontend gained a read-only `/character-spotlight/:characterId` route using the existing official catalog. Both previews returned the public heading and content, the canonical path and the revised `og:title`. Five paired runs measured process launch to the first verified HTML response and one metadata save to the next verified HTML response. The Vite path used prebuilt assets with FastAPI and Uvicorn WatchFiles forced polling. Next used webpack `dev` with `.next` cleared between starts, against the already running FastAPI fixture. Both previews ran on Windows loopback, with HTTP polls spaced 50 ms apart. The timing captures crawler-visible HTML and metadata.

| Operation | Vite + FastAPI | Next |
|---|---:|---:|
| Files changed for the detail page | 5 | 2 authored + 1 generated |
| Manual route or allowlist declarations | 5 (4 repeats after the first) | 2 (1 repeat after the first) |
| Files changed for the metadata edit | 1 | 1 |
| Cold preview startup, median of 5 (range) | 2,729 ms (2,700–2,740) | 7,401 ms (7,130–8,136) |
| Edit to verified preview, median of 5 (range) | 20,134 ms (19,484–20,484) | 1,701 ms (1,673–1,740) |

Vite used a view and React Router declaration, the two guest route checks, a WebDist route allowlist entry, and a branch in the SSR metadata renderer. Next used the filesystem route and the shared rollout manifest, which regenerated the Caddy matcher. The metadata suffix lived in `public_pages.py` for Vite and the new route page for Next. The Vite edit time includes the full Windows Uvicorn autoreload cycle.

The copy came from `git archive HEAD`. Setup ran `pnpm install --frozen-lockfile`, `python scripts/sync_online_route_groups.py --write` and `pnpm --filter web build:app`. The preview driver started `python -m uvicorn preview_cloud:factory --factory --host 127.0.0.1 --port PORT --reload --reload-dir PATH --no-access-log` for the legacy path and `node node_modules/next/dist/bin/next dev --webpack --hostname 127.0.0.1 --port PORT` from `apps/online`. The experimental source copy was removed. The individual times are in `.artifacts/stage2/dx-results.json`.


### 2026-12-01 · Stage 2 first-reply diagnosis and fix

The diagnostic run rebuilt the archived `1ce9772` packages using their release Dockerfiles and ran the Stage 2 matrix in two alternating pairs of eight visits per frontend and condition. All 64 visits produced one quote, one provider generation, one saved turn and one settlement. Reloads sent zero duplicate turns and the ledgers had zero outstanding holds. Chromium 151.0.7922.34 used the original mobile viewport, network shaping, HTTP cache, disabled workers, mock provider, CPU set and container quotas. The diagnostic run added browser User Timing marks, CDP request and script-evaluation events, ASGI response timings and worker-side timing for the aiosqlite calls. The measurements below are medians, with 16 visits per frontend and condition unless indicated. The clock domains stay separate.

| Phase (ms) | Immediate Vite | Immediate Next | Draft Vite | Draft Next |
|---|---:|---:|---:|---:|
| Opening PUT inside FastAPI | — | 738 | — | 760 |
| Opening PUT from Chromium dispatch to headers | — | 766 | — | 785 |
| Opening headers to first App Router GET | — | 5 | — | 6 |
| App Router GET to headers | — | 102 | — | 152 |
| App Router GET to last Runtime script complete | — | 1,251 | — | 28 |
| App Router GET to last route-entry script complete | — | 972 | — | 419 |
| Chromium script evaluation through status dispatch | — | 17 | — | 14 |
| Destination status inside FastAPI | — | 2 | — | 3 |
| Status body complete to first history dispatch | −348 | 216 | −324 | 427 |
| History and settings request overlap, from history dispatch to the later body | 539 | 438 | 465 | 377 |
| Later history or settings body to quote dispatch | 564 | 26 | 523 | 29 |
| Quote inside FastAPI | 323 | 591 | 335 | 561 |
| Quote preparation, history snapshot and revision check | 49 | 202 | 48 | 224 |
| Quote preparation, memory scope | 78 | 114 | 74 | 91 |
| Quote SQLite work, total worker CPU | 4 | 4 | 3 | 3 |
| Quote SQLite work, total worker completion to awaiting coroutine resume | 139 | 290 | 152 | 271 |

- **Opening.** The application awaited the atomic opening response. The write returned HTTP 201 in every Next visit. FastAPI accounted for nearly the entire interval before the App Router GET, and the browser started that GET within 5–6 ms of having the response headers. The success response carries the revision and the proxy's current route-delivery signal.
- **App Router and Runtime.** The browser transferred a median of 89,422 encoded bytes for the eight Runtime scripts in the immediate condition. All eight came from cache in every draft visit. The cold route-entry scripts added about 3.3 KB and the chat-only scripts about 58 KB. The archive's independent Stage 2 run measured 940 versus 16 ms to the last Runtime script from the route request. In the diagnostic run, the original route-entry chunks still loaded after the route request. The RSC response was about 2.1 KiB where CDP reported loading completion (9 immediate, 11 draft). Its header wait had a long tail (891 and 489 ms at p95), and the browser's cumulative script-evaluation time was 17 and 14 ms. The timing difference between drafting conditions comes primarily from transferring the cold Runtime scripts. The trace includes the full interval before the status fetch and leaves some post-script mount and scheduling time unattributed.
- **Destination status to quote.** On Next, the destination's status preceded history in every visit. The browser started history and settings together. In the original Stage 2 run, the later of the last chat-only script completion and the status body preceded history dispatch by 201 ms on immediate visits and 463 ms on draft visits. When history and settings had both arrived, a Next quote followed in about 25–29 ms. On Vite, an additional settings PUT preceded the quote. The longer Next draft interval is before history dispatch, where the chat view mounts on the status-protected route.
- **Quote.** Both frontends reached the same FastAPI preparation and history resolver. Next supplied the opening revision in all 32 quotes and Vite captured one in all 32. The surplus elapsed time concentrated in the history snapshot and memory scope. In the history resolver alone, waiting for the coroutine to resume after SQLite worker completion took 86 and 154 ms on Next versus 22 and 36 ms on Vite. Total SQLite worker CPU was roughly equal. The median cgroup throttle-period increase during a quote was 5.5 and 5 on Next versus 3 in both Vite conditions. These counters include all concurrent requests; the coroutine timing gives the direct evidence of scheduling delay. The earlier revision-mode and CPU-quota experiments also leave the revision handshake as the production path. The reason each request encountered the particular run-queue delay remains host- and workload-dependent.
- **Dispatch.** The original Stage 2 traces show approximately 1 ms from quote completion to generation dispatch and similar dispatch-to-visible-reply timings across frontends.

The diagnostic driver and timing summaries are in `.artifacts/stage2-first-reply/`. Run `measure.py baseline --diagnose` on the rebuilt baseline images and `report-phases.py .artifacts/stage2-first-reply/baseline/diagnosis` to aggregate the trace. Timings stored by the added probes use fixed endpoint labels and numeric measurements.


The one-factor screens used two alternating blocks of eight Next visits per arm and condition, comparing each packaged variant with the archived candidate. The timed workload retained the Stage 2 setup. The later screens ran the same cross-account and reload assertions in groups of four after the timed interval. Every completed visit recorded one quote, generation, saved turn and settlement, with zero outstanding holds. The snapshot screen stopped during its final control block.

| First-reply p50 per paired block, control → trial (s) | Immediate pair 1 / pair 2 | Draft pair 1 / pair 2 | Disposition |
|---|---:|---:|---|
| App Router prefetch during the opening PUT | 4.646 → 4.647 / 4.634 → 4.108 | 3.661 → 4.012 / 3.580 → 4.256 | Reverted. The RSC prefetch started with the PUT and caused additional route requests. Draft first reply regressed in both orders. |
| Runtime byte fetch as soon as the signed-in composer is available | 4.342 → 3.692 / 4.512 → 3.825 | 3.931 → 3.619 / 4.044 → 4.001 | Immediate gain repeated. All 16 immediate trial visits reused eight Runtime scripts. |
| State-driven Next chat view loading in place of the lazy boundary | 4.120 → 3.803 / 4.010 → 4.142 | 3.158 → 3.571 / 3.229 → 3.958 | Reverted. The status-to-history phase improved in one draft order but the first-reply gain did not repeat. |
| Combine SELECT and fetch into one SQLite worker call per stored-context query | 4.356 → 3.701 / — → 4.027 | 3.439 → 3.454 / 3.450 → 3.165 | Reverted. FastAPI quote medians were 490 → 381 ms in the first immediate pair and 437 → 588 / 491 → 476 ms in the draft pairs. The run stopped before any sends in the last immediate control block. The 56 completed visits are retained in the partial evidence. |
| Also fetch the two chat route-entry scripts, compared with early Runtime fetching alone | 3.303 → 3.037 / 3.545 → 3.861 | 3.728 → 3.895 / 3.588 → 3.336 | Reverted. Both route-entry fetches completed before submit in the trial arms. First reply changed direction in the reverse order. |
| Start the two history and settings reads immediately after destination authorization, fixture only on the retained build | 3.140 → 4.971 / 3.578 → 3.179 | 3.078 → 3.053 / 3.238 → 3.419 | Discarded. All 32 trial visits adopted both reads and draft history dispatch moved from 477–505 ms after the status body to 2 ms. Draft first reply changed direction. In the first immediate pair, the trial's status was already about 2.1 s later before the read change could act. |

The retained prototype changes `apps/online/app/characters/[characterId]/CharacterComposer.tsx`. Once the signed-in Cloud composer is available and both Next route groups are enabled, it starts the existing low-priority immutable Runtime fetches. They can finish while the atomic opening is in flight. The document-visibility, data-saver and execution-target guards still apply at prefetch start. The effect aborts pending requests when its eligibility changes or the component unmounts. The navigation and one-shot draft marker still depend on the committed opening result. The destination resolves the account before requesting history, then quotes and dispatches generation with the opening revision. These fetches send no history, draft or message data. All 79 active Vite HTML and JavaScript entry files and hashed assets checked were byte-identical across the packages.


The full confirmation ran four alternating pairs of eight visits per frontend and condition against build `DqZch1BBZuGKCVwIgxX7v`. It used the original Chromium profile and Docker caps with fresh accounts and caches. The untimed reload checks ran four at a time after reply timing. All 128 visits sent, saved and settled once, with zero outstanding holds, reload duplicates, failed visits, Relay probe errors, snapshot errors, OOMs or restarts. The timing project was removed. The first-reply comparison uses the archived control for the before columns and the Vite arm of the confirmation for the after columns.

| Condition | Before Vite p50 / p95 (s) | Before Next p50 / p95 (s) | After Vite p50 / p95 (s) | After Next p50 / p95 (s) | Successful n per frontend and run |
|---|---:|---:|---:|---:|---:|
| Immediate first reply | 3.009 / 5.824 | 3.859 / 4.342 | 2.720 / 3.375 | 3.103 / 3.408 | 32 |
| Draft first reply | 2.496 / 2.694 | 3.243 / 3.691 | 2.487 / 2.795 | 3.178 / 3.479 | 32 |
| Immediate usable input | 5.943 / 6.063 | 1.797 / 2.011 | 5.889 / 5.980 | 1.703 / 1.902 | 32 |
| Draft usable input | 5.909 / 5.951 | 1.764 / 1.987 | 5.889 / 6.043 | 1.723 / 1.897 | 32 |

| Next / Vite | Before estimate (95% interval) | After estimate (95% interval) | After budget |
|---|---:|---:|---|
| Immediate first reply p50 | 128.3% (77.0–141.0%) | 114.1% (100.5–128.8%) | Fail at ≤110% |
| Immediate first reply p95 | 74.6% (66.2–136.6%) | 101.0% (97.5–125.8%) | Point estimate passes at ≤115% |
| Draft first reply p50 | 129.9% (124.4–141.8%) | 127.8% (119.7–134.4%) | Fail at ≤110% |
| Draft first reply p95 | 137.0% (125.7–140.5%) | 124.5% (118.5–132.3%) | Fail at ≤115% |
| Immediate usable input p50 | 30.2% (28.4–31.3%) | 28.9% (28.1–31.2%) | Pass at ≤80% |
| Draft usable input p50 | 29.9% (29.3–31.1%) | 29.3% (28.1–30.9%) | Pass at ≤80% |

The intervals resample paired blocks and visits within blocks with the original 8,000-replicate bootstrap. The nearest-rank p95 at this sample size is the second-largest observation. The original immediate Vite outlier batch remains in the before statistics. Next's immediate App Router to status span fell from 1,103 to 382 ms, and submit to generation dispatch fell from 3,088 to 2,476 ms. Next's draft status-body to quote span was still 758 ms, and the draft FastAPI quote median was 381 ms versus 246 ms for Vite. **The prototype makes immediate replies faster and the Stage 2 budget still blocks chat rollout.** The final timing artifacts are in `.artifacts/stage2-first-reply/early-runtime/full/`. Reproduce with `measure.py early-runtime --fast-postcheck` and the Stage 2 summarizer.


The selected candidate and its recovery archive passed release verification against 996 corresponding worktree files. The SHA-256 values are `50ed646d39c625998224f3fb67443984edaf72af217edddaac64cff47328d03e` for the candidate and `c5349d5e800c4285ac0499185618743f489ab3f69c679c38de94bb9336d4f9a5` for recovery. Docker Desktop built their Linux images with the packaged Dockerfiles. Both retained worker inventories were verified during packaging and the running files were checked during the Linux rehearsal.

- `pnpm typecheck` and `pnpm --filter web test` passed. Vitest reported 106 files and 1,958 tests.
- Pytest passed 81 checks in `test_cloud_parity.py`, `test_cloud_model_choices.py` and `test_cloud_cost_accounting.py`, and 13 checks in `test_online_release_relay.py`, `test_online_rollout_probe.py` and `test_online_route_groups.py`.
- Chromium workflow checks `e2e_cloud_login.py`, `e2e_cloud_target_switch.py`, `e2e_commercial_ui.py`, `e2e_unified_entry.py` and `e2e_generation_commits.py` passed with local fixtures. The generation-commit check completed 84 cases.
- The Linux rollout checked all 80 route-switch combinations, rejected the deliberately wrong wave and preserved history, draft and a held Next chunk through Caddy and companion-image rollback. The signed-in mock-provider check settled one saved turn exactly once. Switching accounts while navigation was held hid the original draft, restored it on return and dispatched zero additional sends. The device rehearsal upgraded the worker, reopened stored history offline and recovered the draft, outbox and held Next chunk. The results are in `.artifacts/stage2-first-reply/early-runtime/linux/`.

The fixture-only history and settings screen used the same build in both arms and reconciled all 64 sends, saves and settlements. Its results are in `.artifacts/stage2-first-reply/early-runtime/trial-vs-early-runtime-startup/`. Earlier history dispatch alone provides no release case. All disposable Docker containers, networks, volumes and Stage 2 image tags were removed. The prototype adds speculative static downloads for eligible signed-in visits that never submit. Staging performance, real identity and inference integrations, and physical-device performance remain unverified.


### 2026-12-01 · Stage 2 first-reply server-side fix

The retained early-Runtime release, `DqZch1BBZuGKCVwIgxX7v`, was the control. Eight fresh synthetic accounts sent concurrently through the same loopback Linux Docker stack, 120 ms mock provider and two fixture Relay connections. Chromium 151 used the original mobile profile, 80 ms latency, 2 Mbps download and 750 kbps upload. The 64-visit origin diagnosis used the Stage 2 limits, including 0.5 CPU and 288 MiB for FastAPI. It joined ASGI request timings to CDP requests and recorded SQLite enqueue, worker start, worker finish, event-loop callback and coroutine resume. The observer recorded request overlap by route and same-owner equality without exporting identities, credentials or message content. The extra wrapper and quota probes used one pair of eight visits per frontend and condition each.

#### Opening PUT

In all 32 Next visits the opening PUT initialized a fresh tenant database. The browser waited for its 201 before the App Router request. The request covered tenant schema creation plus migrations, interrupted-generation recovery, the Cloud wrapper and the opening transaction. Vite's first private read initializes its tenant before its send in this fixture.

| Next opening median (ms) | Immediate | Draft |
|---|---:|---:|
| ASGI entry to headers | 730 | 517 |
| ASGI request-body await | 30 | 13 |
| Auth owner resolution / eligibility | 0.9 / 0.3 | 0.8 / 0.3 |
| Tenant schema and migrations | 284 | 154 |
| Tenant interrupted-generation recovery | 5 | 14 |
| Settings load before the write transaction | 60 | 60 |
| Opening endpoint save, including settings read and connection close | 271 | 213 |
| Memory scope resolution, including catalog version reads | 16 | 11 |
| Intro insert / in-transaction revision snapshot | 1 / 8 | 1 / 12 |
| Opening commit on the worker / wait to resume | 14 / 4 | 17 / 8 |
| All 54 observed SQLite awaits, worker queue / worker wall / thread CPU | 48 / 145 / 10 | 25 / 184 / 13 |
| All observed SQLite awaits, worker finish to coroutine resume | 307 | 216 |
| Event-loop thread runnable and waiting for CPU, from schedstat | 244 | 90 |
| Response construction | <1 | <1 |

Row medians are independent and nested. The worker wall includes storage waits and preemption. The additional 32-visit probe measured opening catalog loads at 5/4 ms, compilation at 3/2 ms, pre-write backup at 13/8 ms and workspace sync revision publication at 5/4 ms. It saw openings at 783/444 ms. Eight concurrent openings shared FastAPI's CPU budget and used distinct tenant databases. Each opening made 16 measured connection and worker calls for the schema alone. The first real opening spent 14–17 ms at the median in SQLite commit itself. The opening receipt depends on settings, the pinned memory scope and the intro being durable together, with the revision computed in that transaction. Schema setup can run earlier or with fewer scheduler handoffs. The backup still guards the mutation and the sync revision still publishes the result before success.

#### Quote

| Quote median (ms) | Immediate Vite | Immediate Next | Draft Vite | Draft Next |
|---|---:|---:|---:|---:|
| ASGI entry to headers | 314 | 428 | 242 | 413 |
| History resolver including connection and close | 66 | 167 | 46 | 125 |
| History snapshot inputs inside the resolver | 23 | 106 | 17 | 96 |
| Resolver SQLite worker CPU | 1.4 | 1.4 | 1.2 | 1.3 |
| Resolver worker finish to coroutine resume | 44 | 86 | 32 | 40 |
| Memory scope | 23 | 96 | 41 | 75 |
| Scope SQLite worker CPU | 0.7 | 0.7 | 0.7 | 0.8 |
| Scope worker finish to coroutine resume | 13 | 73 | 32 | 18 |
| All 29 observed SQLite awaits, worker queue / worker wall | 14 / 17 | 86 / 27 | 11 / 13 | 36 / 31 |
| All observed SQLite awaits, worker finish to coroutine resume | 187 | 219 | 161 | 155 |
| Event-loop thread runnable and waiting for CPU | 119 | 199 | 66 | 127 |
| Cloud cgroup throttled periods during quote | 3 | 4 | 2 | 4 |

Both revision modes followed exactly the same 29 SQLite calls, including eight calls inside the snapshot and six for the existing memory pin. Vite captured the revision and Next compared the supplied opening revision to the fresh revision. In the earlier revision-mode experiment, changing that argument on Next produced no repeated quote gain. In this run the median Next quote began 1,515 ms after its own opening commit for immediate sends and 1,400 ms after for draft sends. The minimum across both conditions was 954 ms. No same-owner opening, settings or history request overlapped a quote. There were 11 same-owner readonly session-list overlaps among 16 Next quotes in each condition. Across all owners, sessions/history/settings overlaps numbered 79/40/20 on immediate Next and 65/20/12 on draft Next. Vite quotes overlapped other quotes and generations. Next's memory-scope `BEGIN IMMEDIATE` took 0.3/0.4 ms in the worker at the median, with a maximum of 3.6 ms. The measured delay was outside SQLite's lock acquisition.

Each aiosqlite connection had its own worker thread and the workload recorded zero cgroup task-creation refusals. The quota-only probe at 1 CPU dropped immediate Next quote SQLite finish-to-resume from 541 to 130 ms, scope from 104 to 33 ms and event-loop runnable time from 516 to 34 ms in its pair. Draft finish-to-resume moved from 172 to 110 ms. Opening ASGI elapsed moved from 783/444 to 244/278 ms and its schema phase from 300/126 to 54/100 ms. The cgroup counters and runnable time show CPU scheduling pressure contributing to the delay. Exact callback waits varied by block. In particular, the larger 64-visit run found draft total finish-to-resume medians of 155 ms on Next and 161 ms on Vite, with Next still incurring more enqueue, worker wall and runnable wait. Across the four batches, the baseline recorded 26–45 throttled periods per batch and the 1-CPU probe recorded 3–6. The trace establishes a shared scheduling cost and rules out a still-committing opening transaction as the source of that cost. The contribution of each concurrent route to CPU demand remains unresolved.

#### Paired screens

Each row compares two alternating eight-visit Next blocks per arm and condition against early Runtime alone. Every recorded journey saved and settled one turn, with one provider call and zero outstanding holds. The screening harness originally treated named Next arms as legacy in its post-run prefetch assertion. The affected runs completed their timed journeys, saved evidence and tore down. Their cache-hit data verified eight Runtime hits on all draft visits in both arms. The driver now recognizes the named Next arms and records warm fetches that began before the CDP observer attached.

| Change, paired first-reply p50 control → trial (s) | Immediate pair 1 / 2 | Draft pair 1 / 2 | Disposition |
|---|---:|---:|---|
| Run hosted schema and migrations in a single worker job | 3.387 → 3.487 / 3.895 → 3.235 | 3.471 → 3.371 / 3.521 → 3.328 | Advanced. Opening to navigation improved by 15/665 ms immediate and 126/204 ms draft. |
| Read all revision inputs in one SQL statement | 4.181 → 3.103 / 3.130 → 3.188 | 2.870 → 2.979 / 3.237 → 2.820 | Reverted. The first-reply gain changed direction in each condition. |
| Move the pre-write backup to a worker, preserving owner serialization | 3.485 → 3.545 / 3.839 → 3.987 | 3.579 → 3.603 / 3.501 → 3.454 | Reverted. Immediate regressed twice. |
| Initialize the tenant during the authenticated character status request | 3.716 → 5.445 / 4.761 → 3.755 | 3.569 → 3.330 / 3.572 → 3.438 | Reverted. Immediate changed direction and first-pair input p50 rose from 2.038 to 2.284 s. |
| Reuse settings and state from the stored-context snapshot in Cloud preparation | 4.240 → 3.624 / 4.720 → 4.583 | 3.763 → 4.137 / 4.343 → 4.544 | Reverted. Quote time fell in all four pairs, while first reply regressed in both draft pairs. |

The schema-worker prototype changes only hosted initialization in `runtime/python/storage/db.py`. A single AnyIO worker opens SQLite, runs the existing DDL and ordered migrations, commits or rolls back, then closes. The existing per-owner initialization lock and database identity check remain in place. Local runtime initialization keeps its existing path. `tests/test_cloud_parity.py` instruments the worker entry point to verify initialization reuse and replacement. The test suite also covers rollback and retry on migration failure plus legacy database restore. The opening transaction, account check before history, quote fingerprint, revision validation, generation reservation, settlement and account storage boundaries are unchanged by the server prototype. The timing candidate reused all 312 packaged Web files and 284 packaged Next files byte for byte from the early-Runtime control.

A second paired 64-visit run directly instrumented the schema-worker candidate and early-Runtime control. Every eight-account block initialized eight tenants. The worker change replaced 16 aiosqlite awaits with one AnyIO worker await and left 38 instrumented aiosqlite awaits in the opening. The control-to-trial ASGI opening medians were 785 → 712 and 719 → 764 ms immediate, and 803 → 660 and 799 → 570 ms draft. First-reply medians were 4.659 → 4.108 and 4.219 → 4.259 s immediate, and 4.439 → 4.033 and 3.861 → 3.970 s draft. The repeated draft opening gain supports retaining the schema change as a narrower prototype. Its first-reply gain changed direction. Revision JSON encoding and the SHA-256 call together took under 0.1 ms at the median in both opening and quote. See `schema-worker/server-phase-proof/`.

The traces, per-await aggregators, screens and confirmation are in `.artifacts/stage2-first-reply/`. See `early-runtime/server-diagnosis/`, `early-runtime/server-diagnosis-complete/` and `early-runtime/server-diagnosis-1cpu/` for the original probe, the wrapper probe and the higher-quota probe. See each variant's `trial-vs-early-runtime/` and `schema-worker/full/` for the paired measurement data.


#### Full confirmation and rollout decision

The full 0.5-CPU run returned to the normal Stage 2 transport stopwatch. It completed four alternating pairs of eight accounts per frontend and condition. All 128 visits produced one quote, one provider call, one saved turn and one settlement. Reloads produced zero duplicates and the ledger had zero outstanding holds. The run recorded zero failed visits, task-creation refusals, Relay probe errors, snapshot errors, OOMs or restarts. The before columns use the prior full early-Runtime run with the same controls. Compare the Next/Vite ratio within each run because both frontends slowed between runs.

| Submit to visible first reply | Early Runtime Vite p50 / p95 (s) | Early Runtime Next p50 / p95 (s) | Schema worker Vite p50 / p95 (s) | Schema worker Next p50 / p95 (s) | n per frontend and run |
|---|---:|---:|---:|---:|---:|
| Immediate | 2.720 / 3.375 | 3.103 / 3.408 | 3.500 / 4.352 | 4.094 / 4.996 | 32 |
| 2.5 s drafting dwell | 2.487 / 2.795 | 3.178 / 3.479 | 3.628 / 4.354 | 4.045 / 4.978 | 32 |

| Acceptance measure | Early Runtime ratio (95% interval) | Schema worker ratio (95% interval) | Verdict |
|---|---:|---:|---|
| Immediate first reply p50 | 114.1% (100.5–128.8%) | 117.0% (91.0–142.7%) | Fails ≤110% by 244 ms |
| Immediate first reply p95 | 101.0% (97.5–125.8%) | 114.8% (92.0–141.9%) | Passes ≤115% by 9 ms at the point estimate |
| Draft first reply p50 | 127.8% (119.7–134.4%) | 111.5% (96.0–128.5%) | Fails ≤110% by 54 ms |
| Draft first reply p95 | 124.5% (118.5–132.3%) | 114.3% (96.1–129.6%) | Passes ≤115% by 29 ms at the point estimate |
| Immediate usable input p50 | 28.9% (28.1–31.2%) | 30.8% (29.0–33.5%) | Passes ≤80% |
| Draft usable input p50 | 29.3% (28.1–30.9%) | 29.8% (28.0–32.2%) | Passes ≤80% |

The estimates use nearest-rank p95 and 8,000 bootstrap resamples of paired blocks and visits. Both p95 intervals cross their budget. The full run leaves end-to-end improvement unproven. Next's opening-to-navigation phase was 743/691 ms versus 552/523 ms in the prior run. Both frontends also took longer after generation dispatch. On the proposed build Next dispatched at 3,016/2,938 ms versus 2,496/2,527 ms for Vite. The FastAPI quote still took 542/513 ms versus 256/297 ms. Next's remaining median gap to Vite was 594/417 ms. Meeting the stated budgets with the measured Vite medians requires removing 244/54 ms, plus enough margin to make the tail reliable.

The measured remainder still includes avoidable serial work. It establishes no lower bound for all designs that preserve the invariants. Keeping the present flow blocks chat rollout on this evidence. A product decision that could remove a critical-path stage is to let the destination mount an empty opening state while the authenticated PUT commits. Permit history, quote and automatic send only after both the per-account destination check and a successful opening receipt. A failed PUT or account switch would leave the original owner's draft available for retry, using the same opening session ID after an uncertain commit. That change needs an explicit pending and retry state and a rollback-safe way to confirm which route owns the handoff, since the current opening receipt also carries the proxy's route-delivery signal. The measured 691–743 ms opening-to-navigation spans give the scale of possible overlap, with no measured end-to-end gain for that design. Raising the CPU budget reduced FastAPI wait in the diagnostic and needs separate capacity and acceptance runs.


#### Correctness and recovery

- Typecheck passed. Vitest passed all 1,958 tests in 106 files on an isolated rerun with six workers and the original test timeouts. The first run, concurrent with the other checks, recorded two 5 s timeouts in `appSync.test.ts` and `deviceGenerationStorage.test.ts`.
- Pytest passed 149 checks across hosted opening, revision, accounting, model choices, conversation history, memory and mobile generation. The three online release, rollout and route-group suites passed all 13 checks.
- The five workflow Chromium drivers passed for Cloud login, execution target switching, commercial UI, unified entry and generation commits. The generation-commit driver passed all 84 cases.
- Both release archives matched 996 worktree files. The candidate digest was `c6c8628131d02d63954b928dccde6730d13e12fba7b3e79d64ec8f3043831ff6` and the recovery digest was `540e58b3818b346a13f39036c177ab64e3330e5c8780dd3ff39564deca091388`. Docker Desktop rebuilt the candidate and companion Linux images with the packaged Dockerfiles.
- Linux passed 80 route combinations, rejected the wrong wave and preserved history, draft and a held Next chunk through proxy and companion-image rollback. The signed-in rehearsal recorded one quote, one provider dispatch, one saved turn, one settlement and no outstanding holds. The held-navigation account switch hid the original draft and restored it on return with zero extra sends. The installed-worker upgrade and rollback preserved offline history, draft and outbox.

Check logs are in `.artifacts/stage2-first-reply/server-checks/` and Linux evidence is in `.artifacts/stage2-first-reply/schema-worker/linux/`. The Stage 2 containers, networks, volumes and image tags were removed. The measurements apply to disposable accounts, Chromium emulation and the fixture provider on this host. Real identity and inference services, the destination host and physical devices were outside the run.

### 2026-12-02 · Stage 2 tenant warm-up trial

Fresh fixture accounts entered the signed-in character page before their tenant database existed. A fixture-only ASGI probe identified the request that ran schema initialization and interrupted-generation recovery under the owner lock. Chromium captured each request from before the character page loaded. The table uses the browser's submit event as zero. The initialization completion bound uses receipt of the response headers, minus the origin time between recovery completion and header emission. A negative value proves initialization had finished at least that long before submit.

| Arm | Send | Requests that initialized the tenant | First request median vs submit (ms) | Initialization complete by median (range, ms) | Opening headers inside FastAPI p50 (ms) |
|---|---|---|---:|---:|---:|
| Vite control | Immediate | Profile 6, sessions 1, characters 1 | −1,108 | −709 (−1,038 to −636) | — |
| Vite control | Draft | Profile 8 | −3,563 | −3,203 (−3,614 to −3,135) | — |
| Next early Runtime | Immediate | Opening PUT 8 | +2.5 | +297 (+219 to +324) | 585 |
| Next early Runtime | Draft | Opening PUT 8 | +2.3 | +358 (+65 to +450) | 695 |
| Next early Runtime + warm-up | Immediate | Profile 8 | −587 | −339 (−586 to −329) | 390 |
| Next early Runtime + warm-up | Draft | Profile 8 | −3,230 | −3,078 (−3,366 to −2,938) | 370 |

All 16 same-session Vite trial visits also initialized on startup through profile. Across the four Vite blocks the trigger was GET `/api/cloud/profile` in 30 of 32 visits, GET `/api/chat/sessions` in one and GET `/api/characters` with the signed-in cookie in one. Next's status GET resolved the account without initializing the tenant. In control, every Next opening incurred schema initialization, with 244/300 ms median schema times for immediate/draft sends. The traced cold initializer completed before submit in all 16 warmed Next visits, and the opening incurred no schema initialization in those visits. The browser still waited for its opening receipt. The earlier initialization removed 195/325 ms from the median FastAPI opening in the screen. The first-reply medians moved from 3.595 to 3.464 s immediate and 3.552 to 3.395 s draft. Vite's simultaneous medians moved from 3.125 to 2.973 s immediate and 3.078 to 3.073 s draft.

The trial reused the existing authenticated GET `/api/cloud/profile`. `CharacterComposer.tsx` started it at low priority when the signed-in official-character Cloud composer and both Next route groups were available, the opening capability and delivery signals were on, the page was visible and data saver was off. The server checked the expected account header against the authenticated cookie before creating the storage context or entering the owner lock. The composer discarded the response body. Submit used the existing independent atomic opening path. The first private request still runs the existing tenant schema setup and interrupted-job recovery. On account change, a request accepted before the change can finish for the original owner. A stale request carrying an old owner header with a new cookie returns 403 before touching either tenant.

The batched schema worker was screened on top of the warm-up, in two alternating pairs of eight fresh Next accounts per condition and arm. All 64 tenants initialized ahead of submit. Paired first-reply medians for warm-up alone versus warm-up plus worker were 3.365 → 3.317 and 3.411 → 3.343 s immediate, and 3.561 → 3.978 and 3.113 → 3.238 s draft. The two draft blocks got faster schema execution while first reply took longer. The repeatable draft regressions ruled out the worker as an addition to warm-up. I restored the original migration and initialization code and its original test.

The full confirmation compared early Runtime with early Runtime plus warm-up in one Docker Desktop session. Four rotating eight-account blocks per frontend, condition and variant balanced their position and the preceding variant. Each block used a fresh browser context per account, the same mobile viewport and network shaping, the same 120 ms mock provider and the original 0.5 CPU Cloud quota. The full run kept the normal Stage 2 stopwatch. Before confirmation Docker Desktop reported 24 vCPUs and 44.87 GiB. The three Windows host CPU samples were 14.6%, 27.0% and 22.8%. The eight `penpot-local` containers were the only other running containers. They were left running. Their Docker stats snapshot totaled about 6.8% CPU on Docker's per-core scale and 3.94 GiB memory. After confirmation the host CPU samples were 29.6%, 21.5% and 24.7%, and the same Penpot containers used about 7.6% CPU and 3.94 GiB memory.

#### Full interleaved confirmation

Each row has 32 visits per frontend and variant. First reply is the first painted frame after reply insertion. Ratios use the Vite sample from the same variant and session. The 95% intervals use 8,000 paired bootstraps of blocks and visits, and p95 uses nearest rank.

| Variant | Send | Vite p50 / p95 (s) | Next p50 / p95 (s) | Next/Vite p50 (95% interval) | Next/Vite p95 (95% interval) | Point budget verdict |
|---|---|---:|---:|---:|---:|---|
| Early Runtime only | Immediate | 3.208 / 5.141 | 3.576 / 4.024 | 111.5% (76.1–123.4%) | 78.3% (74.2–118.1%) | p50 fails by 47.2 ms. p95 passes. |
| Early Runtime only | Draft | 3.505 / 4.327 | 3.679 / 4.161 | 105.0% (91.5–116.3%) | 96.2% (87.0–114.0%) | Both pass. |
| Early Runtime + warm-up | Immediate | 3.168 / 3.542 | 3.701 / 4.192 | 116.8% (109.4–124.2%) | 118.4% (109.3–123.0%) | p50 fails by 216.3 ms. p95 fails by 118.7 ms. |
| Early Runtime + warm-up | Draft | 3.010 / 3.408 | 3.601 / 4.096 | 119.6% (111.7–128.6%) | 120.2% (113.8–125.3%) | p50 fails by 289.5 ms. p95 fails by 176.8 ms. |

The limits are 110% for p50 and 115% for p95. Usable public input p50 was 29.4%/29.8% of Vite for the control and 29.5%/29.9% for warm-up, within the 80% limit. One immediate Vite control block had a 4.915 s median, versus 2.979–3.249 s in the other three blocks. All blocks are included. Both Vite arms used the same character entry and runtime bytes with service workers blocked. Packaging the new Next build regenerated the companion Next assets and worker manifest.

Warm-up reduced the opening-to-App-Router median from 737 to 570 ms immediate and 702 to 532 ms draft. Next's first-reply medians moved in opposite directions, +124.5 ms immediate and −78.5 ms draft. The immediate trial was faster than the immediate control in only one of four paired Next blocks. Submit-to-generation dispatch improved by 74.5/99 ms at the median. FastAPI quote time was still 570/531 ms on warmed Next versus 259/215 ms on its Vite arm. On the early-Runtime control those quote times were 495/591 ms Next versus 283/276 ms Vite. The opening improved in both conditions, and the first-reply effect changed direction in the full run.

All 256 visits had one quote, one provider dispatch, one saved turn and one settlement. Reload and cross-account checks passed in every block. There were zero outstanding holds, snapshot errors or Relay errors. Each block ran eight tenant schemas. The run used Chromium 151.0.7922.34 and completed from December 1 23:46 to December 2 00:02 JST.

#### Proposed diff and rollout decision

Retain the early Runtime fetch in `CharacterComposer.tsx`, which delivers usable input at roughly 30% of Vite's latency in this confirmation. It fetches immutable bytes after the signed-in character composer is available, with the existing Next route, visibility, Cloud target and data-saver guards. Destination account verification, the atomic opening, history-revision validation, quote binding and turn/settlement accounting use their existing paths. The warm-up and batched migrations are both reverted. The current proposal still needs at least 47.2 ms off immediate p50 at this session's 3.208 s Vite median, and the immediate p50/p95 and draft p50 intervals still cross their limits. The earlier full early-Runtime run also missed immediate p50. The gap applies to the current flow in this run. Other designs could recover more time.

Keep chat rollout gated. The next product decision is whether Next may display a pending chat shell while the opening PUT commits. History, quote and automatic send would each wait for both the owner check and the opening receipt. The shell would need account-safe pending, failure and retry behavior, and route selection that still respects rollout rollback. The current measured opening-before-navigation medians of 737/702 ms indicate the available overlap, with the end-to-end gain still unmeasured.

Raw timing data and scripts are under `.artifacts/stage2-first-reply/`. See `warm-tenant/screen-paired/`, `warm-tenant-worker/screen-worker/`, `warm-tenant/confirmation/` and the host snapshots alongside the confirmation. The trial used disposable accounts, local TLS, a fixed mock provider and Chromium network emulation. Real sign-in, physical devices, production traffic and the cost of speculative reads at fleet scale were outside the run.

#### Correctness on the retained diff

- `pnpm typecheck` passed. `pnpm --filter web test --maxWorkers=6` passed 1,958 tests in 106 files.
- The Cloud parity, model-choice, cost-accounting, conversation, memory and mobile-generation pytest suites passed 149 checks. The online release, rollout probe and route-group suites passed 13.
- The isolated profile GET fixture passed after correcting its SQLite row assertion. Two concurrent valid reads initialized only the signed-in account's tenant. A mismatched owner returned 403 before creating either tenant. The tenant held zero session settings, session scopes, history or generation rows, and the ledger held zero operations.
- All five workflow Chromium scripts passed, covering Cloud login, Cloud target switching, commercial UI, unified entry and generation commits. The generation-commit report passed all 84 cases.
- The rebuilt Linux candidate and recovery archives each matched 996 worktree files. Linux passed 80 route combinations and rejected the wrong wave. Rollback preserved authenticated history, the draft and the held Next chunk. The account-switch and first-send rehearsal recorded one quote, one provider dispatch, one saved turn, one settlement, zero holds and zero extra dispatches. The original owner recovered the draft. The device upgrade and recovery preserved offline history, draft and outbox.
- Stage 2 Docker containers, networks, volumes and image tags were removed. Penpot remained running.

Final check logs are under `.artifacts/stage2-first-reply/early-runtime/final-checks/` and `early-runtime/final-linux/`.

### 2026-12-02 · Stage 2 one-shot streaming send

The prototype keeps early Runtime byte prefetch on Next. It adds provisional reply deltas for both Cloud frontends and puts the direct signed-in official-character first send on a new one-shot Cloud endpoint. Vite keeps the existing opening, quote and generation request sequence. Next follow-up sends, regeneration, explicit alternative models and saved persona starts keep their existing paths.

#### Contract and invariants

`POST /api/chat/start/stream` takes `session_id`, `generation_id`, `text`, `max_credits` and an optional `model_id` (default `cloud-standard`). It requires the signed-in same-origin session cookie and a matching `X-Kyalulu-Owner`. A fresh first send additionally carries `character_id`. The server loads the official SFW greeting and does the eligibility, storage and spending checks before dispatch. An append carries `history_revision` instead. The server resolves and checks the stored history and fences the revision again at reservation.

The first-send settings and greeting are virtual during preparation. Their revision and the message/provider snapshot are bound to the internal quote, with the spending hold tied to the owner and generation key. A successful finish commits settings, pinned scope, greeting, user message, assistant reply, generation result and sync head in one existing attached SQLite transaction. A failed or cancelled opening leaves the session data empty. Existing settlement and restart recovery reconcile credits against the durable result. A matching retry uses the existing operation and result. A conflicting payload under the same owner and generation key returns 409.

Both Cloud SSE endpoints emit `meta`, `progress`, `delta`, `done` and `error`. Meta identifies the owner, session and generation. Delta carries the decoded reply text or a reset when a validation retry starts. Existing adapters supply native deltas, including the single chunk produced by buffered providers. Done follows successful commit and settlement and supplies the authoritative text and durable IDs. Failed replies clear the preview. Explicit Stop uses the existing cancel endpoint. User credits apply only to a saved successful reply. The operator retains known provider cost on failure and cancellation and retains the reserved bound when usage is uncertain. A dropped browser connection leaves the authorized job running for later status recovery.

Next starts the stream and navigates together. The pending chat verifies the current account in parallel with the stream and checks all three identity fields before showing the submitted text or reply. After reload or failure, its retry button checks generation status first. A committed operation recovers through the existing chat. An ambiguous attempt reuses the same ID. A confirmed failed attempt keeps the draft and may explicitly retry with a new ID. Account changes hide the earlier owner's preview and preserve their scoped recovery record. The standard composer mounts after the committed reply.

Cloud tenant initialization starts after sign-in or the first authenticated status. The existing owner lock handles overlap with a private request. Hosted schema migration and opening reservation each use one SQLite worker call. Send admission and finish count current storage using an exact worker-thread scan. The scan preserves the existing growth margins and excludes temporary and lock files. An authoritative usage cache would need coordinated invalidation across sync, restore and asset writes. Generation backups run in an owner-serialized worker after a successful commit and retain the existing 20-hour window. Legacy storage mutations retain their original backup behavior.

The shared renderer handles the additive event only on Cloud. Local and paired PC retain the core API's token/reset path, and device generation retains its existing local protocol. The paced fixture provider and test accounts were local and synthetic.

#### Measurement

A is the archived `1ce9772` Vite fallback. B is the rebuilt Vite fallback and C is the rebuilt Next path. Both mocks ran four interleaved blocks of eight fresh accounts per arm and send condition. The conditions were immediate submit and a 2.5 s drafting dwell. Each mock therefore has 32 visits per arm and condition, with 384 visits overall. Docker Desktop held Cloud at 0.5 CPU and 288 MiB, Next at 1 CPU, Caddy and Relay at 0.25 CPU, and the same two-core cpuset. The unchanged Cloud queue admits two provider calls concurrently. The Chromium viewport, network shaping, and local mocked authentication follow Stage 2.

The instant fixture emits the complete structured provider reply after 120 ms. The paced fixture waits 600 ms and delivers 300 reply pieces, 25 ms apart, followed by the structured state, finish reason and usage. Its scheduled provider span is 8.075 s per admitted call. The browser timings include queueing, which can span four waves at eight concurrent accounts. Usable input starts at the character navigation. The other metrics start at the submit event. Browser observers record the first painted own message, editable composer, first visible reply prefix, and complete text with its terminal UI state. The tables show seconds, p50 and nearest-rank p95 with 95% intervals from 8,000 paired block-and-visit bootstrap resamples.

The paced run ran 00:52–01:18 JST. Host CPU samples were 24.0–26.5% before and 11.7–30.1% after. The instant run ran 01:18–01:30 JST. Host CPU samples were 10.5–18.4% before and 27.3–37.2% after. Docker Desktop reported 24 vCPUs and 44.87 GiB. The eight Penpot containers remained running. Docker snapshots and precise timestamps are saved next to each report.

**Instant mock**

| Send | Measure | A era Vite | B new Vite | C new Next |
|---|---|---:|---:|---:|
| Immediate | Usable character input | 5.894 [5.882–5.910] / 5.949 [5.930–5.950] | 5.915 [5.862–5.952] / 5.970 [5.917–5.979] | 1.764 [1.714–1.822] / 2.010 [1.838–2.037] |
| Immediate | Visible own message | 1.192 [1.093–1.277] / 1.477 [1.441–1.492] | 1.250 [1.178–1.458] / 1.705 [1.494–1.792] | 1.062 [0.925–1.142] / 1.243 [1.095–1.243] |
| Immediate | Editable chat | 1.177 [1.088–1.277] / 1.477 [1.441–1.477] | 1.250 [1.171–1.458] / 1.693 [1.478–1.792] | 1.891 [1.761–2.108] / 2.360 [2.188–2.440] |
| Immediate | First visible reply token | 2.894 [2.775–3.024] / 3.261 [3.159–3.325] | 2.897 [2.676–3.173] / 3.537 [3.077–3.672] | 1.148 [1.062–1.243] / 1.541 [1.343–1.607] |
| Immediate | Reply complete | 3.094 [2.974–3.258] / 3.477 [3.359–3.541] | 3.260 [2.977–3.572] / 3.870 [3.409–3.988] | 1.218 [1.095–1.377] / 1.858 [1.640–1.890] |
| Draft | Usable character input | 5.894 [5.873–5.936] / 5.963 [5.928–5.980] | 5.897 [5.885–5.942] / 5.981 [5.913–5.986] | 1.784 [1.747–1.860] / 1.941 [1.859–1.947] |
| Draft | Visible own message | 1.377 [1.179–1.412] / 1.660 [1.498–1.778] | 1.296 [1.228–1.344] / 1.678 [1.546–1.688] | 1.097 [1.008–1.242] / 1.269 [1.128–1.293] |
| Draft | Editable chat | 1.361 [1.179–1.405] / 1.660 [1.498–1.766] | 1.292 [1.215–1.343] / 1.672 [1.530–1.678] | 1.835 [1.762–2.002] / 2.404 [2.175–2.426] |
| Draft | First visible reply token | 3.020 [2.893–3.176] / 3.446 [3.296–3.478] | 3.067 [2.843–3.844] / 4.326 [3.355–4.460] | 1.128 [1.057–1.254] / 1.428 [1.228–1.675] |
| Draft | Reply complete | 3.219 [3.095–3.376] / 3.645 [3.545–3.678] | 3.490 [3.161–4.194] / 4.626 [3.672–4.744] | 1.153 [1.067–1.293] / 1.903 [1.441–1.975] |


**Paced mock under contention (eight concurrent accounts, two provider slots)**

| Send | Measure | A era Vite | B new Vite | C new Next |
|---|---|---:|---:|---:|
| Immediate | Usable character input | 5.915 [5.903–5.947] / 6.033 [5.947–6.480] | 5.950 [5.471–5.967] / 5.995 [5.974–6.033] | 1.786 [1.622–2.072] / 2.303 [1.785–2.570] |
| Immediate | Visible own message | 1.344 [1.243–1.659] / 2.160 [1.539–2.243] | 1.397 [1.163–1.678] / 1.825 [1.478–1.932] | 1.056 [0.883–1.285] / 1.435 [1.088–1.436] |
| Immediate | Editable chat | 1.343 [1.243–1.652] / 2.160 [1.535–2.239] | 1.396 [1.163–1.685] / 1.810 [1.478–1.932] | 21.849 [17.628–26.086] / 34.560 [34.335–34.633] |
| Immediate | First visible reply token | 24.249 [19.199–29.441] / 37.707 [35.689–37.807] | 15.770 [11.361–20.209] / 28.626 [28.176–28.691] | 13.585 [9.269–17.836] / 26.244 [26.151–26.301] |
| Immediate | Reply complete | 24.465 [19.407–28.799] / 37.908 [35.922–38.024] | 23.884 [19.492–28.233] / 36.607 [36.241–36.691] | 21.398 [17.099–25.652] / 34.077 [33.901–34.199] |
| Draft | Usable character input | 5.920 [5.905–5.942] / 5.960 [5.944–5.969] | 5.936 [5.913–5.959] / 6.023 [5.959–6.031] | 1.780 [1.734–1.823] / 1.993 [1.844–2.075] |
| Draft | Visible own message | 1.278 [1.180–1.330] / 1.699 [1.477–1.847] | 1.278 [1.171–1.343] / 1.556 [1.477–1.576] | 1.086 [0.984–1.175] / 1.262 [1.127–1.268] |
| Draft | Editable chat | 1.278 [1.177–1.346] / 1.699 [1.477–1.847] | 1.270 [1.171–1.340] / 1.556 [1.477–1.560] | 21.733 [17.444–26.027] / 34.450 [34.300–34.510] |
| Draft | First visible reply token | 23.659 [19.326–27.927] / 36.328 [35.909–36.526] | 15.649 [11.332–20.029] / 28.462 [28.105–28.524] | 13.445 [9.233–17.709] / 26.233 [26.066–26.294] |
| Draft | Reply complete | 23.877 [19.561–28.144] / 36.544 [36.109–36.742] | 23.698 [19.422–28.093] / 36.459 [36.088–36.557] | 21.265 [16.999–25.610] / 33.999 [33.849–34.077] |

All 384 visits produced one generation dispatch, one stored user/assistant turn and one settlement. There were zero outstanding holds, journey errors, Relay probe errors or resource snapshot errors. A and B each sent one browser quote and one generation POST per visit. C sent zero browser quotes and one one-shot POST per visit. The separate destination account check runs in parallel with C's generation and precedes any display of its pending content. There is no initial history/settings load on the pending screen.

C beat A on first-token p50 and p95 in both mocks and send conditions. Instant first-token p50 fell from 2.895/3.020 s to 1.148/1.128 s for immediate/draft. Paced first-token p50 fell from 24.249/23.659 s to 13.585/13.446 s. C's completion p50 and p95 were also lower in all four comparisons. The paced completion p50 confidence intervals allow a regression. The paced first-token p50 ratios were 56.0% (33.6–92.0%) immediate and 56.8% (33.4–90.7%) draft. B on its own showed the value of provider streaming with paced input. Its instant first-reply p50 was close to A's. The combined experiment does not estimate the impact of each backend optimization separately.

The standard Next chat editor opens after the first reply commits. The own message appeared at about 1.1 s on C in both mocks, while paced editable-chat p50 rose to 21.85/21.73 s. This is the primary UX trade-off in the pending shell. The current one-shot UI uses a visible 500-credit ceiling and the server also caps the quote by the wallet and operator budget. The shared old send flow retains its existing quote-consent behavior. Actual provider delivery, interruption at production scale and long-term storage/backup performance were outside the experiment.

The timing images include the complete first-send implementation. The final release adds an append-only presence guard that rejects an empty-history revision for a nonexistent conversation, plus test source updates. The timed journeys all opened new conversations; their first-send code is the same. The existing control-store hold and tenant reservation are separately durable. Recovery retains the operator bound on an uncertain crash between them, with zero user charge. A crash in that gap can leave a draft whose original ID has no tenant status and whose retry receives a conflict. The prototype preserves the draft in that case.

Timing data, bootstrap summaries and rerun scripts are under `.artifacts/stage2-first-reply/one-shot/`. The source comparison and Linux evidence for the final diff are under `.artifacts/stage2-first-reply/one-shot-final/`.

#### Correctness and recovery

- `pnpm typecheck` passed. Full Web Vitest passed 1,961 tests in 107 files, including the new delta, reset, owner switch and retry tests.
- Cloud parity, model, accounting, conversation, memory and mobile-generation pytest passed 149 tests. Online release and rollout pytest passed 13. The one-shot suite passed four cases covering account mismatch, concurrent and terminal replay, revision conflict, missing conversations, cap and storage rejection, live preview, provider failure and explicit cancellation.
- The workflow browser checks passed for Cloud login, Cloud target switch, commercial UI, unified entry, generation commits (84 cases), device generation lock, device target switching and paired PC via Relay (20 checks). The fixtures used local endpoints and mocked generation. The device target-switch evidence retains a hash of the fixture message.
- Both final archives passed corresponding-source verification against 999 worktree files. The candidate digest was `7dfceebd24b3efdebfa303f33d467fa337cab471865cadf46e5f527c23dd4bff`. The recovery digest was `176c5496ac86436b84b384ff5d1ccc8116da8a5254ee4a1a37f0a3f3120de523`.
- Linux passed 80 route combinations, rejected the wrong wave and preserved history, drafts and a held Next chunk through proxy and recovery-image rollback. The paced account-switch test held both App Router responses, exchanged the fixture session cookies, and verified no cross-account pending text, reply or generation status. Each original owner recovered the reply using status after switching back. The two visits produced two provider calls, two turns, two settlements, zero extra send POSTs and zero holds. The installed worker upgrade and recovery preserved offline history, draft and outbox.
- Cleanup found zero Stage 2 containers, images, networks or volumes. All eight Penpot containers remained running.

### 2026-12-02 · Stage 2 streaming follow-up

The earlier eight-account paced run remains above as the **contention scenario**. Its two-slot provider queue could put an account in the fourth wave. The run below measures a first send with a provider slot available.

A is the unchanged `1ce9772` Vite fallback. B and C use the final follow-up Cloud build. B serves its Vite fallback and C serves its Next routes. Each arm used eight interleaved two-account blocks per send condition, for 16 visits per arm and condition and 96 fresh-account visits overall. The visits used the same Chromium settings, network shaping, TLS proxy and fresh profile fixtures as the earlier Stage 2 run. The two-account cap applies to the whole block, including provider execution. The Cloud quota was 0.5 CPU and 288 MiB. Next had 1 CPU, Caddy and Relay each had 0.25, and the stack used the same two-core cpuset. The mock waited 600 ms after admission, then emitted 300 reply pieces 25 ms apart, followed by state and usage. The scheduled generation took 8.075 s before runtime and transport overhead.

All latency cells are seconds and give p50 and nearest-rank p95, each followed by a 95% interval from 8,000 paired block-and-visit bootstrap resamples. With 16 visits per arm and condition, the p95 is the sample maximum. The observable is the first paint of an editable textarea, including the verified pending editor on C. The own message, visible reply and terminal reply measurements use the same submit event and two-animation-frame observation. The character-input row starts at page navigation.

The confirmation ran 01:55–02:19 JST in Chromium 151.0.7922.34. Docker Desktop reported 24 vCPUs and 44.87 GiB. Sampled host CPU was 10.9–12.4% before and 12.0–12.6% after. All eight Penpot containers remained running. Queue instrumentation saw at most one slot in use at arrival and a maximum admission wait of 0.059 ms. Every visit produced one dispatch, one saved turn and one settlement. There were no outstanding holds, journey errors, Relay errors or snapshot errors.

| Send | Measure | A archived Vite | B new Vite | C new Next |
|---|---|---:|---:|---:|
| Immediate | Usable character input | 5.362 [5.314–5.393] / 5.408 [5.376–5.408] | 5.353 [5.292–5.375] / 5.420 [5.374–5.420] | 1.587 [1.577–1.621] / 1.679 [1.620–1.679] |
| Immediate | Visible own message | 0.574 [0.563–0.597] / 0.628 [0.580–0.628] | 0.564 [0.556–0.595] / 0.630 [0.580–0.630] | 0.529 [0.513–0.531] / 0.563 [0.531–0.563] |
| Immediate | Editable chat | 0.573 [0.548–0.597] / 0.613 [0.580–0.613] | 0.561 [0.549–0.581] / 0.616 [0.569–0.616] | 0.530 [0.513–0.531] / 0.563 [0.531–0.563] |
| Immediate | First visible reply token | 9.255 [9.212–9.312] / 9.378 [9.310–9.378] | 1.511 [1.495–1.529] / 1.546 [1.528–1.546] | 0.763 [0.754–0.781] / 0.798 [0.780–0.798] |
| Immediate | Reply complete | 9.477 [9.429–9.528] / 9.577 [9.527–9.577] | 9.521 [9.477–9.629] / 9.946 [9.595–9.946] | 8.594 [8.537–8.613] / 8.713 [8.629–8.713] |
| Draft | Usable character input | 5.350 [5.333–5.370] / 5.407 [5.370–5.407] | 5.362 [5.345–5.395] / 5.407 [5.380–5.407] | 1.596 [1.569–1.627] / 1.678 [1.631–1.678] |
| Draft | Visible own message | 0.552 [0.546–0.580] / 0.596 [0.568–0.596] | 0.571 [0.539–0.600] / 0.618 [0.583–0.618] | 0.530 [0.529–0.545] / 0.547 [0.544–0.547] |
| Draft | Editable chat | 0.551 [0.538–0.571] / 0.585 [0.568–0.585] | 0.571 [0.533–0.594] / 0.618 [0.583–0.618] | 0.530 [0.529–0.545] / 0.547 [0.544–0.547] |
| Draft | First visible reply token | 9.278 [9.254–9.328] / 9.346 [9.327–9.346] | 1.514 [1.480–1.544] / 1.563 [1.532–1.563] | 0.755 [0.745–0.779] / 0.797 [0.777–0.797] |
| Draft | Reply complete | 9.495 [9.463–9.536] / 9.562 [9.544–9.562] | 9.544 [9.486–9.579] / 9.646 [9.595–9.646] | 8.578 [8.514–8.596] / 8.727 [8.596–8.727] |

Next reduced first-token p50 by 91.8% immediate and 91.9% after drafting relative to the archived Vite. Its p95 was under 0.8 s in both conditions. Reply-complete p50 improved by 9.3% and 9.7%. The editable Next composer was available at 0.530 s p50 in both conditions, with p95 0.563 s immediate and 0.547 s after drafting. The paired 95% intervals for the editable p50 ratios over A were 87.0–96.7% and 92.6–99.3%. The prior 21.85/21.73 s editable medians include the eight-account contention scenario and the old editor's wait for terminal commit.

#### First delta through FastAPI, Caddy and Chromium

The table gives p50 / p95 in milliseconds. A sends the whole reply in `done` and has no app-level first delta. The ASGI probe timestamps the first delta passed to the server transport relative to request entry. A Chromium fetch clone timestamps the incoming SSE frame after Caddy, and a DOM observer with two animation frames records the first visible reply. The transport and browser overhead is the browser's fetch-to-delta elapsed time minus the FastAPI POST-to-delta elapsed time for the same request. This includes both network directions, Caddy and browser receipt processing.

| Send | Arm | FastAPI POST→delta | Provider first piece→delta | Submit→browser SSE delta | Submit→paint | Transport and browser overhead | Receipt→paint | Delta→done at browser |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Immediate | A | — | — | — | — | — | — | — |
| Immediate | B | 683.0 / 707.7 | 0.2 / 0.4 | 1493.1 / 1526.9 | 1511.0 / 1546.0 | 9.1 / 20.2 | 20.0 / 35.0 | 7806.2 / 8193.2 |
| Immediate | C | 728.3 / 759.0 | 0.2 / 0.3 | 738.8 / 766.8 | 763.0 / 798.0 | 12.5 / 17.9 | 26.8 / 32.9 | 7814.1 / 7940.6 |
| Draft | A | — | — | — | — | — | — | — |
| Draft | B | 679.2 / 737.7 | 0.2 / 0.3 | 1494.2 / 1541.4 | 1513.5 / 1563.0 | 6.2 / 22.8 | 24.4 / 34.9 | 7817.7 / 7907.5 |
| Draft | C | 716.6 / 758.7 | 0.2 / 1.3 | 728.1 / 765.5 | 755.0 / 797.0 | 11.7 / 41.3 | 24.8 / 34.1 | 7806.3 / 7943.0 |

All 96 SSE responses arrived without a `Content-Encoding` header. In the 64 streaming visits, the browser received the first delta at least 7.727 s before `done`, with at most 41.3 ms of combined transport and browser overhead. That bounds any Caddy buffering in this fixture well below the provider delivery interval for the full reply. The probe and result files record timings, status and counts without draft or reply text.


#### Follow-up changes and verification

- `apps/online/app/chats/OpeningPanel.tsx` exposes an editable follow-up textarea after the destination account check. Send remains disabled throughout the pending view. The first message and reply still require valid stream identity for a live send. Input is stored independently of the first message, so the regular composer loads the follow-up draft without merging in the first message again.
- `apps/online/app/_runtime/cloudOpening.ts` reads and writes that draft only for a verified current account and attempt. Account switch hides the pending editor and its contents. The original owner can read the draft again after a fresh account check. `apps/web/src/lib/chatRecovery.ts` preserves the draft and atomically replaces only the pending ID when an explicit retry has proof the original attempt reached a safe terminal outcome.
- `runtime/python/cloud/generation.py` and `runtime/python/cloud/store.py` persist a dispatch gate when holding funds for a new one-shot opening. They open the gate after storing the tenant receipt and before launching generation. On restart a still-closed gate proves zero provider liability. Recovery releases the funds and records a zero-charge failure. The previous key remains fenced. Rows without the new gate and crashes after dispatch is allowed retain the conservative accounting path.
- `runtime/python/cloud/app.py` returns `reservation_released: true` on authenticated generation status only when the owner has a failed, released pre-dispatch reservation and a second check finds no tenant receipt. An explicit retry then rotates the old key. An unknown outcome continues to reuse the same key. The status payload contains no first-message or draft data.
- `apps/web/src/lib/cloudOpening.test.ts` covers draft edits before admission, stale edits after account switch, handoff after completion and key rotation only on server confirmation. `tests/test_cloud_one_shot.py` seeds the exact partially committed state, verifies absence of a hint while the hold is pending, tests startup recovery and proves the fresh request produces one saved turn and one user charge. Replay with the fresh key returns the same result. The old key stays rejected.
- `pnpm typecheck`, all 1,963 Vitest tests in 107 files, and 257 pytest cases passed. Pytest included the one-shot, Cloud parity, model, cost accounting and cost review, conversation, memory, mobile generation, release, rollout and route-group suites.
- The eight local workflow browser scripts passed for Cloud login, Cloud target switch, commercial UI, unified entry, generation commits (84), device generation lock, device target switch (two), and paired-PC Relay (20).
- The rebuilt candidate and recovery archives each matched 999 worktree files. The archived baseline and final Next images were rebuilt from their packages. The Cloud dependency registry was temporarily unreachable for the final build, so the candidate and recovery used the rebuilt baseline dependency layer with matching pinned requirements and all runtime and web files replaced from each verified package. The Linux harness checked the staged source and runtime bytes.
- Linux passed 80 route combinations, rejected the wrong wave and preserved history, drafts and a held Next chunk through proxy and companion-image rollback. The offline worker upgrade and recovery preserved history, the draft and the outbox. The paced Next account-switch rehearsal typed into the verified editor with Send disabled, switched to the other owner during the stream, and proved neither draft nor stream content was exposed. On return the original reply was recovered through its status with the follow-up text present in the regular composer. The two visits produced two provider calls, two saved turns, two settlements and no extra sends or holds.

A crash after the dispatch gate opens can still require operator review, even if it occurred before an upstream request was actually sent. The gate proves only the earlier interval. The account-switch test and the timing run used local fixture providers and Caddy. Provider pacing and intermediary behaviour on a live deployment remain outside this measurement.


The candidate archive was `53cd71660fa5aa88c872c52d921176d7e0a0439207586f8ce1893706e9ec5fda` and the recovery archive was `4ef6a1d94f069b263d8cfd1dcf3b324bd361e0a9933ea892c5e5a944d484fa31`. The build, host, timing and correctness evidence is in `.artifacts/stage2-first-reply/stream-followup/`. Cleanup verified that no Stage 2 containers, networks, volumes or image tags remained. All eight Penpot containers remained up.

### 2026-12-02 · Cloud generation concurrency

`KYALULU_CLOUD_GENERATION_CONCURRENCY` sets 1–64 active generations and defaults to 2. `KYALULU_CLOUD_GENERATION_QUEUE_MAX` sets 0–128 additional waiting sends and defaults to 32. The same validation applies to directly constructed Cloud settings and environment overrides. The existing Pro/normal weighted order and FIFO within each tier remain in use. Cloud now reserves a queue position before a financial or tenant reservation and before the HTTP response starts. A full queue returns HTTP 429 `generation_queue_full`. Overflow leaves no hold, generation row or conversation. A retry with the same key is eligible once capacity returns. The slot is released on pre-start errors or when the job finishes. The deployment examples document the settings without changing the rollout or worker count.

#### Local load test

Each row is one simultaneous burst of distinct authenticated fixture accounts creating their first conversation through the real HTTPS Caddy and Cloud stack. The load client parses SSE over loopback. First delta and completion are observed at the client and start at POST dispatch. They exclude browser route work. Timing quantiles use successful sends and nearest-rank p95. Each row gives its account denominator. Cloud queue admission and the first provider dispatch were measured inside FastAPI. The mock replaces only the provider transport, authorizes only fixture destinations, and generates fixed data. It has three profiles.

- Instant emits the complete structured reply after 120 ms.
- Paced waits 600 ms and emits 300 pieces spaced by 25 ms. The programmed provider duration is 8.075 s.
- Long waits 2.25 s and emits 600 pieces spaced by 35 ms. The programmed provider duration is 23.215 s.

The 288 MiB profile uses 0.5 Cloud CPU and the original two-core cpuset with Next, Relay and Caddy up. The one-vCPU approximation pins all four services to one core and divides CPU quotas into 0.60 Cloud, 0.20 Next, 0.10 Caddy and 0.10 Relay. Their respective no-swap memory caps are 352, 240, 96 and 96 MiB, leaving 240 MiB of a 1 GiB envelope for the host. The Linux VM and host OS were outside this budget. The four caps constrain the sum, and peak totals below sum each service's own high-water mark, an upper bound on the actual combined peak. Next served a document through Caddy and Relay answered WebSocket pings during sends. This exercises co-residency and a connected Relay, with no independent production-like traffic against Next or Relay.

The Cloud RSS column is the Uvicorn process high-water RSS. The CPU column is Cloud cgroup CPU-time over the configured quota, followed by the fraction of periods throttled. Event-loop lag samples use a 50 ms loop timer. SQLite finish time includes the attached commit helper and scheduling. AnyIO queued is aggregate over the sampled timer points. Exactly-once verification compares every successful response to the durable generation IDs and turn, one transactionally recorded credit charge and one provider cost. It checks that 429 requests have no records or holds and that all remaining sends have an uncharged terminal or empty state.

All eight Penpot containers were left running. Docker Desktop reported 24 vCPUs and 44.87 GiB of available VM memory. Host CPU samples were 22.6–41.5% before the Cloud matrix, 10.6–14.2% before the VPS matrix and 16.1–23.5% after the VPS matrix. Some Cloud instant cases overlapped with pytest. These were fresh, sequential stack runs, so compare settings at the same load within a profile. The p95 of eight accounts is the slowest account in that burst.

The primary harness inherited a 64-task Cloud limit from its diagnostic overlay. The packaged Compose setting caps Cloud at 128 tasks. The separate one-vCPU retest below repeats the four heaviest bursts with the packaged task cap. The error columns show the count over all attempts, and their timing quantiles cover successful requests. The peak task count is the cgroup count and can include the sampler process. The AnyIO column is the maximum number waiting observed in the loop samples.

##### Cloud 0.5 vCPU and 288 MiB, 64-task diagnostic cap

| Mock | Slots / wait cap / accounts | First delta s p50/p95 | Complete s p50/p95 | Queue s p50/p95 | HTTP 429 / other errors | Peak Cloud RSS MiB | Cloud CPU % quota / throttled periods % | Loop lag ms p95/max | SQLite finish ms p50/p95 | Tasks / AnyIO queued max | Verified turns / holds |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| instant | 2 / 32 / 8 | 1.07/1.57 | 1.23/1.76 | 0.58/0.95 | 0/8 · 0/8 | 82 | 43 / 5 | 60/115 | 142/288 | 21 / 0 | 8 / 0 |
| instant | 4 / 32 / 8 | 1.05/1.48 | 1.43/1.88 | 0.16/0.73 | 0/8 · 0/8 | 82 | 44 / 10 | 150/431 | 310/516 | 23 / 0 | 8 / 0 |
| instant | 8 / 32 / 8 | 1.82/1.95 | 2.35/2.83 | 0.00/0.00 | 0/8 · 0/8 | 84 | 30 / 3 | 334/399 | 511/976 | 26 / 0 | 8 / 0 |
| instant | 16 / 32 / 16 | 1.52/1.65 | 2.41/3.13 | 0.00/0.00 | 0/16 · 0/16 | 89 | 47 / 6 | 266/304 | 680/1593 | 34 / 0 | 16 / 0 |
| instant | 32 / 32 / 32 | 4.86/6.23 | 6.57/8.31 | 0.00/0.00 | 0/32 · 0/32 | 97 | 32 / 9 | 1305/1335 | 1636/2099 | 49 / 0 | 32 / 0 |
| instant | 32 / 32 / 48 | 3.39/7.13 | 6.78/8.45 | 0.00/1.15 | 0/48 · 0/48 | 95 | 48 / 12 | 633/1099 | 1481/2842 | 40 / 0 | 48 / 0 |
| instant | 64 / 32 / 64 | 4.18/11.02 | 8.36/12.12 | 0.00/0.00 | 0/64 · 0/64 | 102 | 44 / 9 | 697/1616 | 1602/4004 | 52 / 0 | 64 / 0 |
| paced | 2 / 32 / 8 | 13.24/25.72 | 20.91/33.39 | 12.34/24.68 | 0/8 · 0/8 | 81 | 10 / 1 | 1/41 | 44/57 | 16 / 0 | 8 / 0 |
| paced | 4 / 32 / 8 | 5.10/9.43 | 12.80/17.10 | 4.09/8.40 | 0/8 · 0/8 | 82 | 13 / 1 | 1/78 | 49/117 | 18 / 0 | 8 / 0 |
| paced | 8 / 32 / 8 | 1.08/1.18 | 8.91/9.18 | 0.00/0.00 | 0/8 · 0/8 | 82 | 21 / 2 | 9/41 | 94/168 | 22 / 0 | 8 / 0 |
| paced | 8 / 32 / 16 | 5.43/10.22 | 13.30/17.85 | 4.03/8.63 | 0/16 · 0/16 | 87 | 22 / 3 | 1/106 | 52/390 | 31 / 0 | 16 / 0 |
| paced | 16 / 32 / 16 | 1.49/1.70 | 9.68/9.98 | 0.00/0.00 | 0/16 · 0/16 | 88 | 33 / 3 | 22/292 | 282/612 | 28 / 0 | 16 / 0 |
| paced | 16 / 32 / 32 | 6.21/11.31 | 14.45/19.25 | 4.14/8.81 | 0/32 · 0/32 | 94 | 33 / 4 | 47/147 | 154/636 | 41 / 0 | 32 / 0 |
| paced | 32 / 32 / 32 | 2.27/2.65 | 11.04/12.15 | 0.00/0.00 | 0/32 · 0/32 | 91 | 47 / 6 | 95/285 | 294/1062 | 28 / 0 | 32 / 0 |
| paced | 32 / 32 / 48 | 2.89/12.10 | 12.20/20.79 | 0.00/8.65 | 0/48 · 0/48 | 94 | 43 / 8 | 72/321 | 378/1387 | 32 / 0 | 48 / 0 |
| paced | 64 / 32 / 64 | 3.39/4.46 | 14.15/16.60 | 0.00/0.00 | 0/64 · 0/64 | 106 | 64 / 15 | 148/1119 | 524/1615 | 43 / 0 | 64 / 0 |
| paced | 8 / 8 / 20 | 5.54/10.12 | 13.35/17.83 | 4.09/8.51 | 4/20 · 0/20 | 88 | 22 / 3 | 1/94 | 67/338 | 33 / 0 | 16 / 0 |
| long | 8 / 8 / 16 | 14.71/26.94 | 36.15/49.26 | 11.72/23.82 | 0/16 · 0/16 | 85 | 17 / 1 | 1/318 | 132/462 | 26 / 0 | 16 / 0 |

The 18 bursts produced 448 saved and settled sends out of 452 attempts, with four deliberate 429 responses and zero other errors. Peak Cloud-process RSS was 106 MiB. The sum of all four containers' separate peak readings was at most 262.46 MiB.

##### One-vCPU stack approximation, 64-task diagnostic cap

| Mock | Slots / wait cap / accounts | First delta s p50/p95 | Complete s p50/p95 | Queue s p50/p95 | HTTP 429 / other errors | Peak Cloud RSS MiB | Cloud CPU % quota / throttled periods % | Loop lag ms p95/max | SQLite finish ms p50/p95 | Tasks / AnyIO queued max | Verified turns / holds |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| instant | 2 / 32 / 8 | 0.90/1.22 | 0.97/1.29 | 0.54/0.75 | 0/8 · 0/8 | 83 | 41 / 0 | 51/70 | 56/386 | 22 / 0 | 8 / 0 |
| instant | 4 / 32 / 8 | 0.63/0.87 | 0.79/1.08 | 0.14/0.37 | 0/8 · 0/8 | 82 | 47 / 0 | 113/113 | 138/244 | 21 / 0 | 8 / 0 |
| instant | 8 / 32 / 8 | 0.54/0.68 | 0.80/1.14 | 0.00/0.00 | 0/8 · 0/8 | 84 | 45 / 7 | 95/95 | 155/529 | 25 / 0 | 8 / 0 |
| instant | 16 / 32 / 16 | 0.94/1.02 | 1.68/2.06 | 0.00/0.00 | 0/16 · 0/16 | 88 | 44 / 0 | 180/213 | 404/1181 | 30 / 0 | 16 / 0 |
| instant | 32 / 32 / 32 | 1.70/2.41 | 3.57/4.11 | 0.00/0.00 | 0/32 · 0/32 | 99 | 40 / 4 | 390/780 | 806/1870 | 49 / 0 | 32 / 0 |
| instant | 32 / 32 / 48 | 2.19/2.96 | 4.01/4.43 | 0.00/0.36 | 0/48 · 14/48 | 108 | 43 / 8 | 550/599 | 820/1850 | 64 / 1 | 34 / 0 |
| instant | 64 / 32 / 64 | 2.78/5.45 | 4.89/6.07 | 0.00/0.00 | 0/64 · 26/64 | 109 | 36 / 6 | 551/818 | 1188/1379 | 64 / 2 | 38 / 0 |
| paced | 2 / 32 / 8 | 13.23/25.74 | 20.91/33.42 | 12.36/24.66 | 0/8 · 0/8 | 83 | 8 / 1 | 1/98 | 39/61 | 19 / 0 | 8 / 0 |
| paced | 4 / 32 / 8 | 5.08/9.35 | 12.74/17.04 | 4.09/8.36 | 0/8 · 0/8 | 82 | 10 / 1 | 1/79 | 54/81 | 20 / 0 | 8 / 0 |
| paced | 8 / 32 / 8 | 1.03/1.12 | 8.90/9.21 | 0.00/0.00 | 0/8 · 0/8 | 83 | 15 / 0 | 8/107 | 127/385 | 23 / 0 | 8 / 0 |
| paced | 8 / 32 / 16 | 5.36/9.97 | 13.16/17.88 | 4.05/8.73 | 0/16 · 0/16 | 90 | 16 / 1 | 1/139 | 56/400 | 35 / 0 | 16 / 0 |
| paced | 16 / 32 / 16 | 1.48/1.53 | 9.50/10.01 | 0.00/0.00 | 0/16 · 0/16 | 90 | 24 / 1 | 12/207 | 263/908 | 31 / 0 | 16 / 0 |
| paced | 16 / 32 / 32 | 6.12/12.01 | 14.78/19.86 | 4.17/9.91 | 0/32 · 0/32 | 99 | 26 / 2 | 22/249 | 115/1075 | 53 / 0 | 32 / 0 |
| paced | 32 / 32 / 32 | 1.86/2.29 | 10.51/11.65 | 0.00/0.00 | 0/32 · 0/32 | 99 | 36 / 2 | 73/219 | 309/1659 | 48 / 0 | 32 / 0 |
| paced | 32 / 32 / 48 | 2.88/12.37 | 12.44/20.98 | 0.00/8.91 | 0/48 · 0/48 | 96 | 32 / 2 | 57/406 | 505/895 | 36 / 0 | 48 / 0 |
| paced | 64 / 32 / 64 | 3.19/4.53 | 15.46/17.48 | 0.00/0.00 | 0/64 · 0/64 | 103 | 48 / 3 | 153/1491 | 595/2039 | 37 / 0 | 64 / 0 |
| paced | 8 / 8 / 20 | 5.44/10.04 | 13.19/17.84 | 4.04/8.74 | 4/20 · 0/20 | 93 | 18 / 3 | 1/170 | 76/210 | 42 / 0 | 16 / 0 |
| long | 8 / 8 / 16 | 14.51/26.86 | 36.01/48.23 | 11.66/23.80 | 0/16 · 0/16 | 85 | 14 / 0 | 1/97 | 81/225 | 24 / 0 | 16 / 0 |

The 18 bursts produced 408 saved and settled sends out of 452 attempts. Four returned the intended 429. Forty returned 503 in two instant cases at the diagnostic task ceiling, with zero charges or outstanding holds. Peak Cloud-process RSS was 109 MiB. The sum of the separate container peak readings was at most 274.13 MiB.

##### One-vCPU stack approximation, 128-task cap retest

| Mock | Slots / wait cap / accounts | First delta s p50/p95 | Complete s p50/p95 | Queue s p50/p95 | HTTP 429 / other errors | Peak Cloud RSS MiB | Cloud CPU % quota / throttled periods % | Loop lag ms p95/max | SQLite finish ms p50/p95 | Tasks / AnyIO queued max | Verified turns / holds |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| instant | 32 / 32 / 48 | 2.56/4.86 | 6.28/7.23 | 0.00/1.65 | 0/48 · 0/48 | 112 | 34 / 5 | 543/1352 | 1349/2939 | 77 / 8 | 48 / 0 |
| instant | 64 / 32 / 64 | 3.70/5.61 | 7.41/8.13 | 0.00/0.00 | 0/64 · 0/64 | 120 | 38 / 9 | 901/1209 | 1750/2131 | 98 / 13 | 64 / 0 |
| paced | 32 / 32 / 48 | 2.59/11.95 | 12.05/20.63 | 0.00/8.76 | 0/48 · 0/48 | 99 | 32 / 2 | 66/511 | 461/1358 | 40 / 0 | 48 / 0 |
| paced | 64 / 32 / 64 | 3.54/4.15 | 13.30/15.34 | 0.00/0.00 | 0/64 · 0/64 | 125 | 51 / 6 | 173/912 | 1043/2334 | 94 / 16 | 64 / 0 |

All 224 sends in the four retest bursts saved and settled exactly once. Docker recorded zero task creation rejections. Increasing the diagnostic limit to the packaged value eliminated the 503s in the repeat. The larger bursts still encounter queueing or significant latency at zero queue wait. No OOMs occurred in either profile.

#### What limits throughput

Owner locks serialize a tenant's admission, writes and live generation, and the control store also rejects a second pending operation for that owner. Different owners can stream at the same time. Admission binds the quoted upper bound in a control-store `BEGIN IMMEDIATE` transaction and removes reserved operator funds from the available balance. Settlement releases the hold transactionally. A four-owner test with funds for two holds admitted exactly two and released both without overcommitting the budget. Across the bursts the verifier saw no duplicate bills, unexpected charges or outstanding holds. The mocks supplied known usage and did not model a provider invoice incident. The existing budget, rate, eligibility, identity and quota gates still apply.

Different tenants have separate SQLite files, but control-store budget writes, settlement and the attached workspace revision update share one writer. With the instant mock on the 288 MiB profile, zero queue wait at 32 simultaneous sends coexisted with 6.23 s first-delta p95, 8.31 s completion p95, 2.10 s attached-finish p95 and 1.31 s event-loop lag p95. Control `BEGIN IMMEDIATE` waits as high as 1.13 s and 1.43 s appeared on the 64-slot paced cases. These are measured stall and serialization points. The probes measure the attached transaction and event-loop stalls in aggregate. The individual contribution of cold tenant initialization, prompt assembly and cgroup scheduling remains unresolved. A transaction rewrite or more worker threads was unnecessary for the recommended range, so neither changed.

Cloud uses aiosqlite's thread per connection, AnyIO workers for tenant initialization, opening writes, storage scans and backups, and the default asyncio executor around the shielded attached-write helper. Only the 64-task-ceiling stress cases showed HTTP 503 task-cap failures. At those limits the instant 48- and 64-account bursts recorded exactly 14 and 26 task creation rejections, respectively, with the same counts of HTTP 503 and no OOM. In the 128-task retest, AnyIO queued up to 13 callers for 64 instant sends and 16 for 64 paced sends. The 64-slot paced retest reached 94 tasks, 125 MiB of Cloud RSS, and a 4.15 s first-delta p95 with zero generation queue wait. An AnyIO queue counter does not measure aiosqlite's or the default executor's queues. The tested low-load runs showed no evidence that increasing the AnyIO limit would improve admission.

The OpenRouter and OpenAI-compatible adapters create HTTPX clients around calls. There is no shared provider connection pool acting as a lower global cap. Default HTTPX timeouts are 10 s to connect and 120 s for the other phases, including the per-read idle timeout. Time spent queued before invoking the provider does not consume that timeout. The fixture does not measure upstream key/account request limits, connection costs, retry storms, slow-network limits or 429 billing behaviour.

Every queued send retains its prepared prompt, state and quote. In-flight jobs also retain SSE update events for replay until terminal cleanup. Memory was below the fixture caps even at 64 short-context sends, while latency increased substantially. Large stored contexts, attachments, long streams, slow clients, repeated bursts, backup overlap and concurrent production-like Next or Relay work can change memory and latency. The data supports an initial operating point. Sustained capacity remains unmeasured.

Keep a single Uvicorn worker. The lifespan process-lock on the data directory fences other processes. Owner locks, queue and fairness cursor, live progress and SSE buffers, task pointers for cancellation, and tenant initialization and backup tracking are process-local. Removing that lock or assigning more workers would require coordinated admission and cancellation, durable or shared work state, and a different write-concurrency design.

#### Proposed settings and Linux rehearsal

Start with **8 active / 8 waiting** on the current ~1 GiB VPS, with one Uvicorn worker. The paced eight-account first-delta p95 went from 25.72 s at two slots to 1.18 s at eight with the 288 MiB Cloud limit, and from 25.74 s to 1.12 s on the one-vCPU profile. One more wave raises paced queue p95 to about 8.6 s. The long mock puts queue p95 at 24.02 s with that one extra wave. The capped queue avoids deeper waits. On the one-vCPU profile 16 active paced sends remained usable, with 1.53 s first delta and 10.01 s complete at p95, while 32 and 64 active sends showed increasing tail latency even with no queue. Instant sends showed the same high-load contention when replies completed together. Starting at eight leaves room for unmeasured co-tenant load and provider constraints. On a larger CPU host, evaluate 16 active and 8–16 waiting against real context sizes, Relay load and upstream limits before considering 32. A shared SQLite writer still limits write throughput.

The packaged Linux rehearsal exercised 8 active / 8 waiting with the 128-task cap.

| Mock | Slots / wait cap / accounts | First delta s p50/p95 | Complete s p50/p95 | Queue s p50/p95 | HTTP 429 / other errors | Peak Cloud RSS MiB | Cloud CPU % quota / throttled periods % | Loop lag ms p95/max | SQLite finish ms p50/p95 | Tasks / AnyIO queued max | Verified turns / holds |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| paced | 8 / 8 / 8 | 1.00/1.05 | 8.87/9.13 | 0.00/0.00 | 0/8 · 0/8 | 83 | 15 / 0 | 4/160 | 185/295 | 23 / 0 | 8 / 0 |
| paced | 8 / 8 / 16 | 5.31/9.87 | 13.10/17.59 | 4.03/8.56 | 0/16 · 0/16 | 87 | 16 / 1 | 1/127 | 54/228 | 30 / 0 | 16 / 0 |
| paced | 8 / 8 / 18 | 5.29/9.76 | 12.98/17.48 | 4.03/8.35 | 2/18 · 0/18 | 85 | 16 / 0 | 2/192 | 62/202 | 27 / 0 | 16 / 0 |
| long | 8 / 8 / 16 | 14.66/26.90 | 36.11/48.26 | 11.77/24.02 | 0/16 · 0/16 | 87 | 13 / 1 | 1/156 | 63/131 | 32 / 0 | 16 / 0 |

Of 58 attempts, 56 saved and settled exactly once and two overflowed cleanly. In each of the four bursts, replay of a completed key returned the same assistant receipt with no additional provider call. Relay responded during generation. The sum of separate container memory peaks in these four runs was at most 256.07 MiB. These results use deterministic mocked provider costs.

#### Checks and evidence

- The broad Cloud and release pytest selection passed 458 cases. The final focused run passed 15 cases in `test_cloud_generation_queue.py` and `test_cloud_one_shot.py`, including the additional parallel-funding test. Queue coverage includes parsing and bounds, weighted ordering and cancellation at 1, 8 and 32 active slots, and HTTP 429 at waiting limits of zero and one followed by same-key retry and replay.
- The rebuilt candidate package matched 999 worktree sources. Its bundle SHA-256 was `201545d67c4c246965435604bc5215ebd8e22d13f776b60fdc7e4062ec7504af`. The Linux Cloud image used the exact packaged runtime with the rebuilt, pinned dependency layer. The existing verified Next build was reused because this change is Python-only.
- The workloads, raw aggregates, host snapshots, runner and cleanup results are under `.artifacts/stage2-first-reply/concurrency/`. The bounded stacks used internal networks and loopback Caddy. Only mock providers and fixture accounts were used. Repository defaults remain 2 active / 32 waiting. No staging or production settings changed.
- Cleanup verified that no Stage 2 containers, networks, volumes or image tags remained. All eight Penpot containers remained up.

### 2026-12-02 · Backend performance loop · round 1

#### Follow-up sends and regeneration

The reviewed baseline `bd58465` already rendered `delta` events from the legacy Cloud stream. On a regular turn it saved settings, resolved and persisted a quote, then started the stream. Both quote and start prepared history, prompt, memory and pricing. The usual Standard send and regeneration with saved settings now use one `POST /api/chat/start/stream` before the first delta. The owned history response supplies the displayed snapshot's revision from the same SQLite read transaction. Recovery obtains the new revision with its existing history read. A changed revision or regeneration target stops the send and preserves the draft for reload.

The client sends the session, generation key, last user message, revision, options and an explicit credit ceiling. The Standard model advertises the ceiling from the configured tariff, maximum prompt bytes, output limit and three-attempt budget. This also fixes a prototype regression found in the survey. The 500-credit opening ceiling rejected a 515-credit legacy quote for a populated session. The final OpenRouter Standard ceiling is 1,160 credits. The hold is the actual prepared cap, with the same wallet, storage and operator budget checks as before. The `quote` SSE event shows that cap and the chosen destination after admission. The existing provider billing semantics apply. The app verifies meta owner, session, generation and model before it renders the stream. It verifies terminal receipt IDs and uses the existing durable recovery and cancellation paths. Regeneration validates the latest assistant and its saved user message and replaces the same assistant row.

The legacy quote path still handles training or Contributor sends, alternative model IDs, BYOK, unsaved settings, first sends without a stored conversation, and older servers that lack the new history or model fields. The official opening fingerprint remains compatible with older receipts. Device and local or paired PC protocols still use their existing endpoints. Sync schemas are unchanged.

#### API survey

The synthetic fixture has 50 chats with 2,004 messages, including one 240-message chat, extractive chapter and arc summaries, 35 saved memories, four personas, two worlds, four general-audience publications, 30 credit grant records and a backup. Checkout and login use fixture transports. Only loopback HTTPS Caddy routed to the Linux Cloud service. Cloud used 0.5 CPU and 288 MiB with the packaged 128-task cap. Next and Relay were present. All eight Penpot containers remained up. The harness recorded elapsed time, status, decoded bytes, response coding, settings call count and elapsed time, YAML parse count and elapsed time, and auth resolver and server time. It recorded no request text or credentials.

The first observation is the first hit to that endpoint in each fresh stack. Earlier requests in the same journey can already have initialized the tenant, warmed the connection, or loaded a shared catalog. First visits share the process and its warmed state within each stack. Within each stack, the following eight requests are the warm samples. The report uses medians and nearest-rank p95. HTTP timings include Caddy and response body transfer, and use a local client without injected network latency. Each arm alternated first in successive blocks. Parallel test execution and the host load snapshots affect low millisecond comparisons.

Three alternating blocks per arm yielded three first and 24 warm samples per row. Here the survey's candidate is the intermediate build with the final chat-list code and the earlier follow-up ceiling. The ceiling and model-advertisement change were measured in the final send run. Host CPU snapshots before the paired survey were 42.0–43.5%. The browser test's preceding samples were 34.2–42.5%. Neither sample measures CPU during an individual request. The decoded sizes use the response body after content coding. The status columns include the expected legacy community gate, empty sync validation response and callback redirect.

| Journey / request | Base first ms | Base warm ms | Candidate first ms | Candidate warm ms | Bytes decoded | HTTP | Measured work or handler path |
|---|---:|---:|---:|---:|---:|---|---|
| app status | 20.7/57.0 | 8.7/12.8 | 40.4/42.2 | 8.1/20.7 | 7,422 | 200 | Starts best-effort tenant warm-up. JSON includes route metadata. |
| capabilities | 10.2/14.1 | 8.3/11.4 | 8.0/16.1 | 8.2/16.0 | 445 | 200 | Static feature projection. |
| models | 10.8/15.7 | 9.3/10.9 | 7.5/16.8 | 7.9/18.0 | 4,638 | 200 | Builds public routes and model projection. |
| unified status | 8.3/12.7 | 9.3/10.6 | 8.5/13.8 | 8.1/16.6 | 609 | 200 | Account and offer projection. |
| preferences | 7.4/10.5 | 7.5/11.2 | 8.1/12.6 | 7.9/14.6 | 2 | 200 | Owner preference read. |
| profile | 9.3/10.5 | 7.8/11.1 | 8.3/24.0 | 8.1/14.9 | 83 | 200 | Warm owner and profile reads. |
| discover/catalog signed-in | 18.6/22.8 | 18.5/31.1 | 24.3/40.9 | 20.3/48.4 | 5,860 | 200 | Seven native YAML parses plus tenant library merge. |
| character detail | 9.0/11.6 | 8.5/10.8 | 12.2/14.8 | 9.0/16.2 | 291 | 200 | Packaged public card lookup. |
| character opening detail | 7.4/12.3 | 9.2/12.9 | 9.0/13.2 | 8.9/15.6 | 512 | 200 | Packaged card plus opening content. |
| chat list | 262.9/318.0 | 292.8/389.7 | 20.2/21.3 | 15.9/22.8 | 25,405 | 200 | Measured per-chat settings and YAML work. Batched and reused. |
| chat history | 11.8/12.6 | 12.1/74.2 | 10.9/14.9 | 11.3/15.0 | 20,138 | 200 | Bounded 50-row page and generation metadata lookup. |
| chat history with revision | 12.8/85.2 | 11.8/81.5 | 14.6/26.9 | 15.1/25.3 | 20,138–20,224 | 200 | Adds transactional full-context digest on candidate. |
| chat settings | 8.5/24.9 | 9.5/14.1 | 13.4/18.6 | 11.5/17.3 | 157 | 200 | Session then global settings fallback. |
| summary/context | 41.9/46.1 | 20.1/23.7 | 55.2/58.9 | 21.0/38.4 | 56,264 | 200 | Full revision digest and source-linked summaries. |
| memory chat settings | 19.3/26.3 | 15.9/26.2 | 25.5/27.3 | 14.6/30.1 | 81 | 200 | Session settings and scope lookup. |
| memory list | 12.5/17.5 | 11.9/20.5 | 10.2/20.1 | 11.4/30.0 | 19,340 | 200 | Scope rows and provenance serialization. |
| memory scopes | 8.8/12.4 | 9.1/11.0 | 9.0/20.0 | 10.5/32.9 | 113 | 200 | Owner scope aggregation. |
| profile and credits | 12.9/13.7 | 11.3/13.1 | 13.6/19.5 | 13.7/86.8 | 17,319–17,328 | 200 | Wallet, account, route, storage and sync reads. |
| personas | 11.7/12.8 | 8.7/10.3 | 11.8/24.1 | 9.4/19.3 | 1,380 | 200 | Native YAML plus tenant creator records. |
| worlds | 9.6/10.4 | 8.1/9.8 | 8.3/13.7 | 9.4/16.4 | 902 | 200 | Native YAML plus tenant creator records. |
| library | 8.4/8.7 | 8.0/8.8 | 11.8/13.7 | 9.6/12.9 | 12 | 200 | Tenant library projection. Empty portable library in this fixture. |
| creator list | 8.6/9.6 | 8.3/12.6 | 11.1/12.7 | 9.8/13.6 | 1,075 | 200 | Latest persona asset versions. |
| creator detail | 9.5/11.8 | 8.8/16.3 | 10.7/14.0 | 10.5/13.5 | 553 | 200 | One asset and its version list. |
| publications mine | 11.8/18.4 | 11.9/20.7 | 15.4/18.0 | 14.5/20.0 | 2,701 | 200 | Owner moderation list and events. |
| publications discover | 11.3/20.7 | 11.8/21.6 | 11.5/31.0 | 12.0/19.2 | 6,584 | 200 | Three approved general works. Viewer checks. |
| publication detail | 11.3/16.4 | 11.1/19.7 | 9.9/14.3 | 10.3/14.9 | 546 | 200 | One approved work and its review check. |
| community legacy gate | 8.1/12.8 | 7.7/14.0 | 7.5/11.6 | 7.0/11.4 | 80 | 503 | Legacy community disabled under unified routing. |
| sync status | 10.4/15.4 | 8.7/14.4 | 8.8/14.8 | 8.1/12.6 | 43 | 200 | Workspace revision and mode. |
| sync devices | 8.2/12.3 | 7.6/13.9 | 9.4/10.4 | 9.6/13.0 | 14 | 200 | Device registrations. Empty before enrollment here. |
| sync runtime consent | 8.2/13.3 | 9.0/12.8 | 8.2/10.9 | 8.5/12.1 | 45 | 200 | Owner consent read. |
| sync pull | 26.3/31.2 | 8.6/13.9 | 21.7/36.5 | 9.5/15.9 | 42 | 200 | No changes before selection. Populated pull measured separately. |
| sync snapshot export | 42.8/79.5 | 76.6/102.7 | 45.1/114.3 | 85.0/108.7 | 1,119,658 | 200 | Whole-workspace scan and serialization. Gzip on wire. |
| backup list | 8.2/40.3 | 8.0/12.8 | 9.6/9.9 | 9.0/12.3 | 14 | 200 | Existing backup metadata. |
| manual export | 33.4/57.2 | 68.3/93.7 | 36.0/57.9 | 72.5/183.2 | 41,270–41,353 | 200 | Owner-locked validated backup and ZIP work. |
| branch | 98.3/116.6 | 70.8/143.6 | 98.3/264.4 | 86.9/131.7 | 56 | 200 | Transactional copy and summary update. |
| edit | 39.5/94.4 | 74.4/103.2 | 81.2/177.6 | 71.4/129.8 | 20 | 200 | Invalidation, truncation and summary rebuilding. |
| sync empty push | 8.2/10.5 | 8.7/14.4 | 11.1/12.3 | 9.0/13.0 | 58 | 400 | Invalid empty batch. Valid direction timings below. |
| checkout mock | 52.4/101.9 | 60.5/108.8 | 113.6/147.3 | 57.5/98.5 | 45 | 200 | Hold and customer/checkout request to Stripe fixture. |
| billing portal mock | 10.7/12.7 | 8.6/14.1 | 10.8/11.6 | 9.9/11.7 | 44 | 200 | Mock Stripe request using existing customer. |
| profile with mock auth recheck | 39.4/75.9 | 32.4/350.2 | 54.8/67.2 | 37.6/355.1 | 83 | 200 | Revalidates and writes checked timestamp. |
| profile with mock auth refresh | 39.4/47.9 | 30.7/940.1 | 34.0/37.4 | 32.8/339.4 | 83 | 200 | Rotates session token and verifies owner. |
| eligibility | 15.9/30.3 | 7.0/9.2 | 22.2/34.9 | 7.4/15.4 | 314 | 200 | Signed fixture eligibility ticket. |
| mock login email | 28.9/29.9 | 27.1/49.3 | 45.4/109.8 | 34.7/59.8 | 13 | 200 | PKCE and OTP request to auth fixture. |
| mock email callback | 109.6/184.4 | 91.5/337.0 | 181.9/394.8 | 106.9/215.2 | 0 | 303 | Mock token exchange, owner verification and session write. |

The separate valid sync run enabled runtime selection consent and pushed a synthetic two-message general conversation from the device protocol. It then pulled the change list and fetched the selected entity body. It used one fresh sample and four repeats per arm, measured under the same Cloud limits. A first-only entry gives the single observation twice to retain the format.

| Sync request | Base first ms | Base warm ms | Final first ms | Final warm ms | Bytes decoded |
|---|---|---|---|---|---|
| sync selection consent | 200.1/200.1 | — | 89.2/89.2 | — | 44–44 |
| device→Cloud push | 59.9/59.9 | 65.4/88.5 | 49.6/49.6 | 46.0/63.5 | 175–175 |
| Cloud→device pull | 14.1/14.1 | 17.1/18.5 | 12.4/12.4 | 9.5/13.0 | 554–2606 |
| Cloud entity body | 11.4/11.4 | 14.0/21.6 | 6.9/6.9 | 8.7/9.5 | 512–512 |

#### Ranked findings and retained changes

1. Standard append and regeneration carried two serial pre-stream requests. Removing unchanged-settings writes and separate quote preparation eliminates both on the common Cloud route. A server-confirmed history or generation conflict preserves the draft. Manual or automatic settings changes invalidate the old history revision and refresh it from the server. Settings changes in flight can still take the legacy path.
2. Chat list caused 50 settings calls and 50 YAML loads for 50 conversations. The fix reads settings in the history list transaction and reuses identities within that request. It preserves the per-session and global fallback, versioned library bindings, previews, ordering and sync markers. The output length and rendering contract are unchanged.
3. The legacy sync snapshot serializes a large aggregate and was the largest measured decoded payload. Caddy already uses gzip for that JSON. The next priority is to profile capture, serialization and transfer with actually modified, selected entities, then measure the existing segmented sync path. No legacy sync contract change was included.
4. Editing, branching and backup/export do real storage work and have lower journey frequency than the chat list. Rebuilding source-linked summaries and export packaging are candidate spans. The survey did not isolate a safe targeted reduction worth shipping.
5. The standard discover request still parses seven catalog YAML files. It is lower impact on this catalog than chat-list repetition. Test a cache keyed by packaged file identity on a larger catalog before changing shared filesystem behaviour. No private HTTP cache rules changed.
6. Auth revalidation and refresh spent most of their measured time inside the auth resolver. Warm auth without revalidation is small in the fixture. Keep revocation and owner checks intact. Measure provider-network latency and session read concurrency before considering any auth change. The fixture does not establish real upstream latency.

The warm chat-list p50/p95 improved from **292.8/389.7 ms** to **15.9/22.8 ms**. Settings calls fell from 50 to zero and YAML loads fell from 50 to one. Before the change, the settings calls consumed 148.6/205.3 ms and YAML parsing consumed 110.1/167.4 ms. These times are p50/p95 for the corresponding within-request probe sums. The server-only timings, status counts, actual resource caps and host samples are in the raw evidence.

#### Every-turn timings

The same Next chat route exercised the shared editor in Chromium. Each fresh stack ran one active visit at a time. Two interleaved blocks gave four visits per arm, mock and action. The instant provider waits 120 ms and returns one reply. The paced provider waits 600 ms then emits 300 pieces 25 ms apart, with 8.075 s programmed production time. Baseline and final both use these mocks through Caddy. Timing starts at the UI click. An animation-frame observer records the first new assistant text and then the return of its actions after stream completion and verified recovery. The completion column includes that recovery. The client used loopback without injected WAN latency. At this sample size p95 equals the maximum, so use these as descriptive timings.

| Mock | Action | Build | n | First delta ms | Complete ms |
|---|---|---|---:|---:|---:|
| instant | append | baseline | 4 | 360.6/370.1 | 447.0/570.5 |
| instant | append | candidate | 4 | 265.1/336.3 | 414.9/543.1 |
| instant | regenerate | baseline | 4 | 507.2/712.7 | 674.5/861.4 |
| instant | regenerate | candidate | 4 | 250.7/313.5 | 389.0/443.4 |
| paced | append | baseline | 4 | 880.0/1278.1 | 8594.4/9013.7 |
| paced | append | candidate | 4 | 735.6/771.8 | 8453.0/8582.4 |
| paced | regenerate | baseline | 4 | 822.8/846.0 | 8583.2/8673.4 |
| paced | regenerate | candidate | 4 | 740.2/802.8 | 8479.5/8510.8 |

The browser observed one settings PUT, one quote POST and one stream POST on every baseline action. The final editor dispatched one start-stream POST per action. Both still run their existing read-side recovery after the terminal reply. All 32 browser actions produced exactly one settled operation with zero holds. Each append added one user and one assistant row. Regeneration kept the same row count and replaced the latest assistant. The independent API pass stops its clock when the client receives the first delta or `done`. It excludes browser render and status/history recovery.

| Mock | Action | Build | n | First delta ms | Complete ms |
|---|---|---|---:|---:|---:|
| instant | append | baseline | 4 | 296.8/1367.6 | 365.0/1516.3 |
| instant | append | candidate | 4 | 221.7/326.2 | 294.1/536.2 |
| instant | regenerate | baseline | 4 | 324.8/386.1 | 417.0/477.6 |
| instant | regenerate | candidate | 4 | 203.1/249.2 | 285.6/325.5 |
| paced | append | baseline | 4 | 774.1/788.0 | 8517.2/8713.9 |
| paced | append | candidate | 4 | 682.4/695.3 | 8452.0/9633.4 |
| paced | regenerate | baseline | 4 | 778.6/810.6 | 8605.6/8820.0 |
| paced | regenerate | candidate | 4 | 673.2/935.6 | 8512.7/8795.7 |

#### Verification

- Passed `pnpm typecheck`, 1,970 Vitest cases across 107 files, and the final Cloud, runtime and release pytest selection (285 passed in 232.29s (0:03:52)).
- Passed workflow browser scripts for generation commits, Cloud login and target switch, commercial UI, unified entry, history mutation, device generation lock, device target switch, and paired PC via Relay. The generation commit, target switch and commercial scripts also passed a final rerun.
- Passed the rebuilt Linux route-wave and rollback checks, offline upgrade and recovery, and streamed account switch. The account-switch rehearsal preserved the original owner's draft and saved reply while withholding them from the other account. The paired per-turn run verified history and exactly-once credit settlement on both builds.
- The archived baseline and final candidate each verified 999 source files. Baseline archive `8a6dff2e88f6a1c6e9bd40560cb3202287d55b46d6a21097e129d64273343951`. Final candidate archive `b5df6eb4a2bfca43657a9353fc9bceea2147ff7201c9f05fde8074399099c48f`. Packages used the pinned dependency layers available on the local host.
- No changes to production, staging or frozen sync schema. Mock traffic stayed local. Full raw timings, batch checks and measurement drivers are in `.artifacts/stage2-first-reply/round1/`.
- Cleanup confirmed zero Stage 2 Docker containers, volumes, networks or image tags. The eight Penpot containers remained up.


### 2026-12-02 · Backend performance loop · round 2

Baseline `067afef`. Production-mode Chromium drove packaged Next and Vite through the same local Caddy site. Each block used a disposable stack and the round-1 fixture with 50 conversations, 2,004 messages, 240 messages in the long chat, summaries, 35 memories, four personas, two worlds, publication review records and credits. Each screen opened in a fresh signed-in browser context, then reloaded in that context. Cloud had 0.5 CPU, 288 MiB and 128 tasks. Next, Caddy and Relay were present. Eight Penpot containers remained running. The host reported 24 Docker CPUs and 44.87 GiB RAM. The final run alternated release order and frontend order. Browser checks and other fixture stacks also ran on the host. Treat the timings as descriptive.

CDP counted same-origin browser API requests and transferred bytes, including response overhead. All KiB includes observed document and static resources through 800 ms after the useful-content observation. Worker precache traffic is outside the page CDP trace. Warm means same-profile reload with HTTP cache available. No measured reload was controlled by the worker. Installed-worker upgrade and offline behavior have separate checks. Next character detail has one additional server-side card fetch per render, excluded from browser counts. The local Next fixture process was restarted after Caddy wrote its test CA so that the server-side fetch trusted the certificate. Paints use Chromium FCP and the first animation frame after a visible screen-specific element. This was a character card, active composer, conversation row, visible history, profile counts, credit balance, creator section, persona row or publication record as appropriate. The creator marker measures the workspace section and can precede list population. The timeout was 3.5 s after DOMContentLoaded. Missing useful observations show in the n column. There were three attempts per frontend, screen, profile and build. Nearest-rank p95 is the maximum of available observations. Request counts include attempts without a useful observation.

#### Findings and decisions

1. **Next route module waterfall.** In the first three paired blocks, status completed about 310–319 ms before route data started on most Next screens. The route JavaScript request was launched after the gate, and its scripts had usually finished within about 15 ms. React's lazy fallback held the first useful render after those scripts finished. Moving the selected route import alongside the status check and rendering the fallback directly cut status-to-data gaps to 7–29 ms on Home, Discover, chat list, profile, credits, creator, personas and publication review. The long chat also had a nested lazy boundary, with a 434 → 125 ms gap after status. Only the selected screen's code starts early. The authenticated component still mounts under RuntimeGate and its existing owner scope. Character detail uses a separate SSR composer and did not improve.
2. **Vite assets and public portraits.** Caddy already compressed most nontrivial API JSON with zstd in Chromium and gzip in the endpoint client. The Cloud boundary sent Vite JS/CSS and official portraits with `no-store, no-transform`. The Vite assets therefore arrived uncompressed and were downloaded on reload. Fingerprinted JS/CSS now get immutable cache headers and can be compressed. The five packaged official PNG paths can revalidate with their existing file validators. Fingerprinted Next behavior follows its previous policy. Documents, worker scripts, unversioned application assets and private API reads retain their existing policies. The three cold Home and Discover portraits still account for about 3.75 MB by themselves. Smaller thumbnails are the largest remaining transfer opportunity.
3. **Avoided requests and wait.** Home consumed only characters from a three-request join. It now requests characters alone. Chat list requests the suggestions catalog only for zero or one populated chat, and the guest Create example and guest chat suggestions fetch only characters. Active Cloud chat no longer requests the unsupported prompt-presets endpoint. Device, local and paired-PC preset reads still use their existing path. Approved Works starts its first list request immediately and debounces text input only. Its first request followed status by 573 → 13 ms on Next and 562 → 355 ms on Vite in the loader screening runs. Request aborts and publication scope checks remain in force.
4. **Cache scope and duplicate reads.** The official card endpoint returns a weak content ETag, with a distinct variant for the opening fields and validation required before reuse. Both representations are public, general-audience release data. The authenticated catalog merges private library rows, the publication catalog filters by viewer, and models and status can depend on the user or current deployment. Those stay uncached. Next character detail sometimes sends two status calls around mount and visibility. Each was about 5 ms in the initial trace and the return can refresh account access. No broad deduplication was justified. No repeated API polling appeared in the recorded load window. Production traces showed no general StrictMode duplicate requests.
5. **Legacy snapshot.** The legacy JSON endpoint captured SQLite and serialized a large response on the event loop. Capture and response encoding now run in one worker job while the same owner lock is held. A concurrent profile probe used a separate account and started 5 ms after the snapshot request. Selection, workspace revision, pending-generation exclusion and the wire format remain intact. Manual ZIP export already runs in a worker. The paged download protocol already captures in a worker and validates the owner and workspace revision on each page.
6. **Long reads and auth.** ActiveChat's history and settings already start together. The fenced read hashes stored context from the same SQLite read snapshot. The context inspector also reads summary source links and resolves memory scope on demand. The fenced history and context costs below did not justify changing revision semantics or dropping summary fields. Auth recheck uses a mock identity request, and refresh rotates then verifies. The gateway timings include outlying waits outside the timed owner resolver. Given the mock and host variance, they do not establish a reliable upstream tail. The owner, expiry and revocation checks remain intact.

#### Request waterfalls

Screens using the shared runtime first verify `/api/mobile/status`. On authenticated mount, profile prefetch overlaps with the screen effects once the gate opens. `/api/cloud/app/status` provides separate unified application controls. The Next character composer reads status directly.

| Screen | Critical or useful content | Screen requests in the same wave and changes |
|---|---|---|
| Home | Character catalog for the hero and recommendations. The Next preview paints earlier. | Characters, worlds and sessions originally awaited together. Final issues only characters. Unified status is independent. |
| Discover | Character cards and worlds. Next preview can paint without them. | Characters and worlds already overlap. Account-visible library contents stay scoped. |
| Character | Next SSR card then composer status check. Vite has a public preview followed by runtime data. | Vite reads characters, worlds and sessions as a joined request group for detail, setting labels and existing chats. Next uses one server-side official card. |
| Chats | Session rows and world labels after status. | Sessions and worlds already overlap. Characters now load when the list would display suggestions. Capabilities supply actions. |
| Long chat | Fenced history for first visible message. Settings and models separately prepare editing. | Fenced history, settings, sessions, capabilities, models, characters, personas and worlds overlap. One unsupported Cloud presets read removed. Summaries and memory load on panel use. |
| Profile | Stats use sessions and characters. Profile identity can render earlier. | Account balance, sessions and characters start together. |
| Credits | Wallet result for balance and usage. | Account request after status. It remains a fresh owner-scoped read. |
| Creator | Workspace and Library list. | Library, capabilities, sessions for usage counts and publication review data begin together. |
| Personas | Persona list after status. | One scoped creator list read. World reads occur when that tab is selected. |
| Publication review | Review queue items after status. | Queue, Library choices and consent reads overlap. |
| Approved Works | Scoped catalog for first card. | Initial request starts without the text-input timer. |

#### Screen measurements

The package used for these three blocks predates a final chat-list retry cleanup that clears a stale suggestions error and avoids restarting the suggestions read during a list refresh. A separate final-image check confirmed five chat-list requests on both shells. The first paired browser captures without the asset policy change are in `paired.jsonl`. The final asset comparison is in `final-screens.jsonl`.

Arrows show baseline → packaged candidate.

**Next**

| Screen | Profile | API requests | API KiB | All KiB | FCP p50/p95 (ms) | Useful p50/p95 (ms) | Useful n |
|---|---|---:|---:|---:|---:|---:|---:|
| home | cold | 6 → 4 | 6.3 → 5.0 | 4021 → 4020 | 92/116 → 84/96 | 710/749 → 407/415 | 3 → 3 |
| home | warm | 6 → 4 | 6.5 → 5.0 | 3719 → 52 | 88/120 → 68/92 | 842/843 → 520/620 | 3 → 3 |
| discover | cold | 5 → 5 | 5.6 → 5.5 | 3998 → 3998 | 68/88 → 76/104 | 683/691 → 439/700 | 3 → 3 |
| discover | warm | 5 → 5 | 5.6 → 5.4 | 1199 → 29 | 84/116 → 260/420 | 856/879 → 539/557 | 3 → 3 |
| character | cold | 2 → 1 | 3.7 → 1.9 | 294 → 292 | 112/152 → 160/444 | 184/204 → 235/838 | 3 → 3 |
| character | warm | 1 → 1 | 2.1 → 2.1 | 8 → 8 | 72/76 → 80/240 | 103/119 → 121/331 | 3 → 3 |
| chat list | cold | 6 → 5 | 6.5 → 3.7 | 1646 → 1644 | 68/72 → 68/152 | 697/726 → 471/766 | 3 → 3 |
| chat list | warm | 6 → 5 | 6.7 → 3.7 | 1338 → 51 | 80/128 → 132/848 | 814/921 → 437/1169 | 3 → 3 |
| long chat | cold | 12 → 11 | 9.5 → 9.4 | 1665 → 1654 | 72/72 → 64/84 | 902/902 → 687/694 | 3 → 3 |
| long chat | warm | 12 → 11 | 9.7 → 9.5 | 1318 → 33 | 80/108 → 132/136 | 829/863 → 546/560 | 3 → 3 |
| profile | cold | 5 → 5 | 8.0 → 7.9 | 391 → 392 | 72/144 → 68/88 | 725/730 → 474/644 | 3 → 3 |
| profile | warm | 5 → 5 | 7.9 → 7.8 | 52 → 52 | 104/136 → 104/132 | 777/851 → 449/529 | 2 → 3 |
| credits | cold | 3 → 3 | 4.6 → 4.5 | 368 → 368 | 64/64 → 88/188 | 651/652 → 455/584 | 3 → 3 |
| credits | warm | 3 → 3 | 4.6 → 4.4 | 29 → 28 | 56/80 → 168/2224 | 808/813 → 475/2336 | 2 → 3 |
| creator | cold | 6 → 6 | 4.2 → 4.0 | 418 → 418 | 60/60 → 64/132 | 651/656 → 411/801 | 3 → 3 |
| creator | warm | 6 → 6 | 4.1 → 3.9 | 28 → 27 | 60/76 → 92/176 | 650/750 → 410/446 | 3 → 3 |
| personas | cold | 3 → 3 | 2.5 → 2.4 | 333 → 333 | 52/64 → 76/288 | 657/660 → 430/806 | 3 → 3 |
| personas | warm | 3 → 3 | 2.3 → 2.3 | 26 → 26 | 84/444 → 104/204 | 735/939 → 429/506 | 3 → 3 |
| publication review | cold | 5 → 5 | 3.0 → 3.0 | 323 → 323 | 56/72 → 68/132 | 679/683 → 466/532 | 3 → 3 |
| publication review | warm | 5 → 5 | 2.8 → 2.8 | 26 → 26 | 64/76 → 136/140 | 752/810 → 443/571 | 3 → 3 |
| approved works | cold | 3 → 3 | 2.7 → 2.6 | 324 → 324 | 72/84 → 104/136 | 935/951 → 464/544 | 2 → 3 |
| approved works | warm | 3 → 3 | 1.9 → 2.5 | 26 → 26 | 80/120 → 444/1052 | 961/961 → 595/1319 | 1 → 3 |

**Vite**

| Screen | Profile | API requests | API KiB | All KiB | FCP p50/p95 (ms) | Useful p50/p95 (ms) | Useful n |
|---|---|---:|---:|---:|---:|---:|---:|
| home | cold | 6 → 4 | 6.1 → 4.9 | 4874 → 4079 | 88/160 → 124/168 | 258/423 → 232/247 | 3 → 3 |
| home | warm | 6 → 4 | 6.0 → 4.8 | 4873 → 50 | 232/412 → 88/1160 | 547/574 → 227/1649 | 3 → 3 |
| discover | cold | 5 → 5 | 5.4 → 5.4 | 4851 → 4056 | 96/100 → 84/332 | 221/247 → 299/726 | 3 → 3 |
| discover | warm | 5 → 5 | 5.4 → 5.4 | 4850 → 28 | 352/532 → 92/116 | 577/643 → 193/287 | 3 → 3 |
| character | cold | 5 → 5 | 5.8 → 5.9 | 2469 → 1675 | 92/100 → 76/304 | 262/285 → 314/612 | 3 → 3 |
| character | warm | 5 → 5 | 5.8 → 5.8 | 2468 → 28 | 304/1288 → 64/108 | 550/1462 → 300/339 | 3 → 3 |
| chat list | cold | 6 → 5 | 6.3 → 3.6 | 2493 → 1696 | 136/188 → 132/216 | 266/387 → 305/376 | 3 → 3 |
| chat list | warm | 6 → 5 | 6.3 → 3.6 | 2492 → 49 | 160/212 → 396/496 | 470/519 → 504/619 | 3 → 3 |
| long chat | cold | 12 → 11 | 9.3 → 9.2 | 2472 → 1678 | 152/160 → 132/144 | 428/459 → 451/469 | 3 → 3 |
| long chat | warm | 12 → 11 | 9.2 → 9.2 | 2471 → 31 | 276/424 → 160/208 | 560/756 → 480/537 | 3 → 3 |
| profile | cold | 5 → 5 | 7.8 → 7.8 | 1207 → 413 | 88/88 → 136/208 | 260/269 → 330/359 | 3 → 3 |
| profile | warm | 5 → 5 | 7.7 → 7.8 | 1206 → 50 | 176/372 → 100/444 | 470/600 → 373/725 | 3 → 3 |
| credits | cold | 3 → 3 | 4.4 → 4.4 | 1183 → 389 | 92/152 → 172/464 | 216/218 → 236/722 | 3 → 3 |
| credits | warm | 3 → 3 | 4.4 → 4.4 | 1183 → 26 | 308/316 → 192/200 | 480/611 → 388/409 | 3 → 3 |
| creator | cold | 6 → 6 | 3.9 → 3.9 | 1312 → 429 | 120/132 → 132/356 | 482/530 → 496/806 | 3 → 3 |
| creator | warm | 6 → 6 | 3.9 → 3.9 | 1311 → 26 | 252/284 → 116/120 | 649/678 → 468/551 | 3 → 3 |
| personas | cold | 3 → 3 | 2.3 → 2.3 | 1200 → 395 | 84/136 → 168/292 | 478/493 → 646/785 | 3 → 3 |
| personas | warm | 3 → 3 | 2.2 → 2.2 | 1199 → 24 | 480/556 → 104/176 | 1006/1295 → 606/610 | 2 → 3 |
| publication review | cold | 5 → 5 | 2.8 → 2.8 | 1194 → 394 | 92/96 → 204/376 | 519/537 → 608/1059 | 3 → 3 |
| publication review | warm | 5 → 5 | 2.8 → 2.8 | 1193 → 25 | 212/312 → 168/444 | 738/789 → 643/1033 | 3 → 3 |
| approved works | cold | 3 → 3 | 2.5 → 2.5 | 1192 → 392 | 80/140 → 128/168 | 787/795 → 587/622 | 3 → 3 |
| approved works | warm | 3 → 3 | 2.4 → 2.5 | 1191 → 24 | 192/216 → 92/124 | 857/861 → 506/585 | 3 → 3 |

The first paired loader-only run had complete useful-content observations. Next cold p50 was 684 → 389 ms on Home, 676 → 401 ms on Discover, 677 → 409 ms on Chats and 832 → 530 ms on long chat. Approved Works improved from 914 → 405 ms on Next and 711 → 459 ms on Vite in those runs. The packaged asset run saw larger host tails. It confirms the byte reduction and most Next p50 gains. It does not establish a universal Vite cold-load gain or a general p95 improvement. On Vite Home, JS/CSS went from 1,184,286 to 370,778 bytes cold and 1,184,112 to zero on reload. The three official portraits went from 3,753,241 bytes on reload to 69 bytes of validation responses, with the bodies served from cache. Cold portrait bytes stayed at about 3.75 MB.

#### Sync, context, auth and export

Two alternating blocks with one first call and seven repeats per arm and endpoint. Through Caddy on the capped Cloud profile. Server time ends at response headers, after JSON encoding. Auth time is the measured owner resolver. A transport retry was not added to the application.

| Request | First p50/p95 (ms) | Warm p50/p95 (ms) | Warm server p50 (ms) | Warm auth p50 (ms) | Body decoded / wire bytes |
|---|---:|---:|---:|---:|---:|
| snapshot | 67.2/73.3 → 47.3/64.5 | 82.6/94.0 → 40.9/64.7 | 69.3 → 29.5 | 1.0 → 1.0 | 1120004 → 1120004 / 41232 → 41252 |
| selected snapshot | 21.6/23.8 → 26.3/35.7 | 18.3/30.2 → 18.0/54.5 | 10.7 → 9.3 | 1.0 → 1.0 | 182867 → 182867 / 8622 → 8622 |
| history | 13.3/13.7 → 13.7/14.0 | 11.4/45.3 → 12.1/36.4 | 4.4 → 4.6 | 1.1 → 1.0 | 20138 → 20138 / 720 → 720 |
| history fenced | 16.5/17.0 → 14.6/14.8 | 13.8/43.1 → 13.7/32.9 | 6.8 → 7.6 | 1.1 → 1.0 | 20224 → 20224 / 784 → 784 |
| long context | 44.9/54.2 → 39.8/42.2 | 17.9/48.5 → 17.6/40.6 | 10.6 → 10.2 | 1.0 → 1.0 | 56264 → 56264 / 4037 → 4026 |
| export | 38.4/41.5 → 41.6/42.7 | 40.3/81.7 → 44.5/67.2 | 25.8 → 36.1 | 1.1 → 1.0 | 41336 → 41330 / 41336 → 41330 |
| profile | 8.4/9.3 → 8.6/9.5 | 8.4/10.9 → 8.2/37.3 | 2.0 → 1.9 | 1.0 → 1.0 | 83 → 83 / 83 → 83 |
| recheck | 182.8/341.9 → 186.2/321.9 | 30.1/953.3 → 48.6/4573.2 | 19.7 → 22.4 | 18.6 → 20.7 | 83 → 83 / 83 → 83 |
| refresh | 189.3/356.5 → 21.8/22.4 | 23.1/350.7 → 44.8/347.5 | 14.9 → 17.0 | 13.8 → 15.8 | 83 → 83 / 83 → 83 |
| card | 8.4/9.1 → 8.0/8.4 | 8.4/29.6 → 8.5/11.1 | 1.8 → 1.9 | 0.0 → 0.0 | 512 → 512 / 512 → 512 |
| profile during snapshot | 63.3/70.9 → 42.5/43.5 | 47.6/61.5 → 20.1/30.3 | 2.4 → 2.1 | 1.3 → 1.2 | 83 → 83 / 83 → 83 |
| profile during export | 19.5/24.4 → 13.7/16.1 | 13.7/51.2 → 14.1/26.6 | 5.4 → 5.3 | 2.0 → 2.0 | 83 → 83 / 83 → 83 |
| card validation | — → 8.3/9.3 | — → 8.3/9.7 | — → 1.9 | — → 0.0 | — → 0 / — → 0 |

The complete legacy snapshot was about 1.12 MB decoded and 41 KB on the wire. The worker moved both snapshot capture and JSON encoding off the event loop and reduced warm p50 by about 42 ms. This change preserves the existing limits and representation. The versioned paged download test with the same account measured four transfers per selection. Full capture was 330.7/473.4 ms p50/p95, then 266.7/290.9 ms for eight sequential pages and 41,834 wire bytes. Selecting the long chat was 190.1/211.8 ms to capture and 139.6/173.4 ms for five pages and 8,840 wire bytes. The fixture verified that all 2,004 or 240 expected messages arrived and closed each transfer before starting another. The one active transfer limit rejected an initial fixture run that left a completed download open. The paged path has a different capacity and recovery contract. Keep it and use the capture and page timings to prioritize further investigation.

#### Verification

- Passed `pnpm typecheck` and full web Vitest after the last code change, 1,970 tests in 107 files.
- Passed 312 pytest cases across Cloud, account profile, one-shot, queue, parity and accounting, models, conversation parity, memory, portable runtime, release Relay, rollout, route groups, unified bridge and release source collection. The cache-policy tests cover validation, public-card variants, and exclusions. The snapshot endpoint test verifies that two concurrent owners receive only their own selected settings. Both test files were already in the release source list.
- Passed workflow browser scripts `e2e_unified_entry`, `e2e_cloud_login`, `e2e_cloud_target_switch`, `e2e_runtime_sync_language`, `e2e_publications`, `e2e_offline_cache`, `e2e_commercial_ui`, `e2e_history_mutations`, `e2e_generation_commits`, `e2e_device_generation_lock`, `e2e_device_target_switch`, `e2e_remote` and `e2e_sync_selection`. The first generation-commit run saw a source change during the test. It passed the stable-source rerun with 84 cases.
- Passed final packaged Linux route waves, rollback, companion recovery, installed worker upgrade and offline chat. Two paced Cloud account-switch journeys passed on the final package, including mock send, settled history, draft isolation and recovery. No frozen schema changes or external provider traffic.
- Raw safe-metadata traces, scripts, timings and host samples are under `.artifacts/stage2-first-reply/round2/`. Verified baseline, measured and final bundles are in the sibling `round2-base`, `round2-final` and `round2-verified` directories.
- Cleanup confirmed zero Stage 2 Docker containers, volumes, networks and image tags. All eight Penpot containers remained running.

#### Round 3 priorities

1. Serve responsive smaller official portraits on Home and Discover. The three original images still cost about 3.75 MB cold. Measure image paint on a shaped mobile connection with CPU constrained.
2. Start the first Next Runtime download earlier on the common shell and measure JavaScript work through the status start. Even after the route waterfall fix, cold status usually starts several hundred milliseconds after navigation. Check intent warming and Vite's remaining lazy creator and publications fallback delay separately.
3. Trace a larger chat with the settings and memory panel open and quantify which ancillary catalog/list reads can wait for intent. Existing fenced history and context are small enough in this fixture that eliminating the transaction fence or changing the API projection is unwarranted.
4. Break down paged snapshot capture and sequential page reads on larger selected workspaces. Keep the owner and revision checks and frozen sync schemas. Auth refresh and manual export rank lower until a stable run reproduces their tails under realistic delays.

### 2026-12-02 · Backend performance loop · round 3

Baseline `ea2d57c`. The fixture used the round-2 account with 50 chats, 2,004 messages, a 240-message long chat, summaries, memories and creator and publication data. Chromium reached both shells through loopback TLS Caddy, equivalent seeded accounts and the same Cloud cap of 0.5 CPU, 288 MiB and 128 PIDs. Next, Caddy and Relay were present. The eight Penpot containers stayed up. Docker reported 24 logical CPUs and 44.87 GiB. Concurrent checks and Docker load contributed noise to the small timing deltas.

Mobile used a 393 × 852 viewport at DPR 2, CDP latency of 75 ms, 4 Mb/s down, 1 Mb/s up and 4× CPU slowdown. Desktop used 1280 × 900, DPR 1 and no throttling. Cold means a fresh browser context. Warm means a reload in the same context. The browser service worker was blocked for these timings so the warm results expose HTTP caching. Installed-worker checks ran separately. The LCP observer used Chromium's largest-contentful-paint entries. CLS is the largest layout-shift session window excluding recent input. The INP proxy is a neutral tap or click after load to the second animation frame. It measures idle interaction scheduling and cannot stand in for field INP or the cost of a specific application action. Sizes are CDP encoded bytes in decimal kB, including response overhead. A cold page can report text as LCP when an image lands outside the eligible view. Each cell gives baseline → trial. Nearest-rank p95 is the largest sample for n=3.

#### Changes and decisions

1. **Official art.** The three original portraits account for about 3.75 MB on cold Home and Discover. Their last bytes arrived around 9 s on the shaped link. The Vite build generates 128, 384 and 768 px WebP derivatives at quality 80 from the five checked-in PNGs. Home and the detail hero request eager, high-priority art. Discover gives the first card priority, while the other cards, recommendations and avatars use lazy loading. Exact same-origin official paths opt into the sources. The PNG remains the `picture` fallback. Asset names and PNG attribution are unchanged. Next serves the same prebuilt art through Cloud. The packaged Electron renderer keeps its PNG because its build does not produce the derivatives. The three portraits previously precached with the unified and native shells gain integrity entries for their nine WebPs, about 273 kB per worker installation. Their PNGs remain available offline. Cloud gives the approved derivatives the same `public, no-cache`, ETag and Last-Modified handling as the originals. User images keep the existing transport and caching.
2. **Next startup.** Trialed the existing manifest-backed Runtime script list as document-level classic script preloads. In a representative Home trace, the first Runtime request moved from 820 ms to 123 ms and completed at 486 ms instead of 1,124 ms. The two largest shell scripts moved from finishing at 539 ms to 716 ms. Two additional dependencies still began near 1.2 s, and status started at 1,383 → 1,376 ms. The apparent cold Home median win is driven by one slower control visit. Discover, long chat and profile showed no consistent gain. Removed the added preload. The existing guarded character-to-chat warm-up remains. No private request crossed the account gate.
3. **Long chat.** A closed panel made 11 API requests on both shells. Its persona list was fetched along with character and world catalogs, and all three results waited for the slowest request. Personas are now fetched when the settings panel or Studio is visible. The deferred result requires a matching scope and Cloud epoch. All 12 final cold and warm visits across both shells used 10 initial requests and fetched the persona list on opening the panel. History, revision, settings and eligibility still load immediately. Characters and worlds still drive the header and chat rail. This removes one secondary read and lets those catalogs update independently. The latency table also includes the effect of serving the chat avatar as a 128 px WebP.
4. **Paged workspace sync.** Instrumented capture and page reads with monotonic spans inside the Cloud container. A quiet baseline sample gave 141 ms p50 commit/close, 13 ms reading the snapshot, 7 ms encryption and 5 ms fingerprinting at capture. Eight reads spent 91 ms committing expiry refreshes. Capture now writes the existing bounded encrypted pages in one transfer transaction and publishes readiness at commit. The two connections in the profile are initialization and capture. It still validates page sizes, cumulative entitlement limits, asset hashes and the chain. Upload retains its page-by-page validation and replay checks. The download endpoint moves blocking read, expiry refresh and serialization to a worker under the owner lock. It still validates the workspace head under the control-store transaction. Sequential page latency and end-to-end tails remain noisy, and the measured page median rose for the full workspace. No improvement to the page or tail budget is claimed. Neither workspace nor entity-sync schemas changed.

#### Timing runs

The complete-portrait run waited for visible images and all started portrait transfers before the interaction. An initial broad run could stop at Playwright's network-idle event while Chromium's lazy images were still streaming, particularly on Vite. The focused run corrects this before comparing mobile image bytes or LCP. It alternated baseline and verified release across three blocks, with three cold and three warm visits per frontend per screen. The broader run used the same order and sample counts for the other screens and desktop. Its candidate and the subsequent verified release contain identical Vite asset names and worker bytes. Next was rebuilt for a packaging guard and received a separate focused parity check. Rows outside the focused image run keep the original network-idle cutoff. Some Vite chat-list portrait transfers crossed that cutoff, so its cold and warm byte cells do not represent a fully loaded pair.

Next's detail already used the runtime optimizer. At DPR 2 the new static 768 px resource costs about 12 kB more cold and warm LCP rose by 144 ms. It removes the optimizer from the detail path and uses revalidation. Desktop selected the 384 px derivative and transferred fewer bytes. Cold Vite detail LCP improved by about 2.24 s while first usable composer time rose by 239 ms and CLS rose to 0.062. The portrait's earlier paint and the composer are separate measurements. Most warm image routes transferred only cache validation overhead and showed no LCP gain.

The Runtime trial used two alternating blocks, two samples per cache state per screen, with responsive imagery and deferred personas in both arms. The sync comparison used two blocks of eight captures per selection, alternating build order and verifying page counts and decoded message counts. The same Cloud implementation was used for trial and the final release. Full-snapshot and selected-chat results are separate.

#### Shaped mobile imagery, complete portrait transfers

| Frontend | Screen | Cache | n base/final | Portrait kB | Total kB | LCP ms p50/p95 | Useful ms p50 | INP proxy ms | CLS |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| next | home | cold | 3/3 | 3753.3 → 106.2 | 4116.7 → 469.8 | 8996/8996 → 2188/2264 | 1904 → 1983 | 43 → 44 | 0.002 → 0.002 |
| next | home | warm | 3/3 | 0.1 → 0.1 | 53.5 → 53.8 | 852/864 → 920/960 | 767 → 826 | 43 → 42 | 0.000 → 0.000 |
| vite | home | cold | 3/3 | 3753.4 → 106.2 | 4176.5 → 529.9 | 9000/9048 → 2132/2164 | 1917 → 1928 | 43 → 42 | 0.000 → 0.000 |
| vite | home | warm | 3/3 | 0.1 → 0.1 | 51.6 → 51.6 | 736/736 → 752/784 | 636 → 656 | 42 → 41 | 0.000 → 0.000 |
| next | discover | cold | 3/3 | 3753.3 → 68.3 | 4094.6 → 409.7 | 9176/9316 → 2044/2072 | 1892 → 1966 | 42 → 42 | 0.002 → 0.002 |
| next | discover | warm | 3/3 | 0.1 → 0.1 | 30.0 → 30.1 | 852/904 → 920/920 | 755 → 831 | 43 → 44 | 0.000 → 0.000 |
| vite | discover | cold | 3/3 | 3753.4 → 68.3 | 4153.5 → 469.1 | 9248/9256 → 2048/2120 | 1952 → 1992 | 44 → 43 | 0.000 → 0.000 |
| vite | discover | warm | 3/3 | 0.1 → 0.1 | 28.8 → 28.7 | 752/768 → 752/772 | 656 → 657 | 40 → 41 | 0.000 → 0.000 |
| next | character | cold | 3/3 | 53.5 → 65.7 | 311.7 → 317.0 | 600/620 → 648/656 | 1139 → 1123 | 43 → 43 | 0.000 → 0.000 |
| next | character | warm | 3/3 | 0.0 → 0.3 | 8.4 → 8.0 | 136/152 → 280/372 | 533 → 550 | 43 → 44 | 0.000 → 0.000 |
| vite | character | cold | 3/3 | 1314.9 → 70.6 | 1715.0 → 471.3 | 4392/4432 → 2148/2180 | 1897 → 2136 | 43 → 42 | 0.000 → 0.062 |
| vite | character | warm | 3/3 | 0.0 → 0.0 | 28.6 → 28.7 | 708/736 → 716/736 | 627 → 645 | 42 → 42 | 0.000 → 0.000 |

#### Shaped mobile, other main screens

| Frontend | Screen | Cache | n base/final | Portrait kB | Total kB | LCP ms p50/p95 | Useful ms p50 | INP proxy ms | CLS |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| next | chat list | cold | 3/3 | 1314.9 → 4.9 | 1683.0 → 373.2 | 2032/2228 → 1996/2048 | 2024 → 1980 | 42 → 42 | 0.000 → 0.000 |
| next | chat list | warm | 3/3 | 0.0 → 0.0 | 52.4 → 52.4 | 944/1000 → 900/932 | 938 → 900 | 42 → 42 | 0.000 → 0.000 |
| vite | chat list | cold | 3/3 | 0.0 → 4.9 | 421.8 → 427.3 | 1556/1596 → 1436/1452 | 2110 → 1922 | 40 → 41 | 0.000 → 0.000 |
| vite | chat list | warm | 3/3 | 1187.4 → 0.0 | 1237.6 → 50.3 | 364/372 → 364/732 | 768 → 776 | 42 → 42 | 0.000 → 0.000 |
| next | long chat | cold | 3/3 | 1314.9 → 4.9 | 1752.9 → 442.5 | 2556/2864 → 2140/2264 | 2638 → 2414 | 42 → 41 | 0.003 → 0.003 |
| next | long chat | warm | 3/3 | 0.0 → 0.0 | 34.3 → 33.8 | 1036/1056 → 988/1184 | 1068 → 1016 | 40 → 43 | 0.003 → 0.003 |
| vite | long chat | cold | 3/3 | 1314.9 → 4.9 | 1718.2 → 408.2 | 1496/2632 → 1476/1476 | 2639 → 2556 | 40 → 42 | 0.003 → 0.015 |
| vite | long chat | warm | 3/3 | 0.0 → 0.0 | 31.8 → 31.2 | 876/940 → 848/908 | 883 → 857 | 42 → 39 | 0.000 → 0.015 |
| next | profile | cold | 3/3 | 0.0 → 0.0 | 401.0 → 401.1 | 2184/2192 → 2104/2172 | 2052 → 1970 | 40 → 42 | 0.181 → 0.000 |
| next | profile | warm | 3/3 | 0.0 → 0.0 | 52.8 → 52.8 | 936/1084 → 868/1304 | 810 → 745 | 43 → 43 | 0.181 → 0.000 |
| vite | profile | cold | 3/3 | 0.0 → 0.0 | 422.5 → 423.1 | 1540/1612 → 1464/1564 | 2028 → 1868 | 40 → 44 | 0.000 → 0.000 |
| vite | profile | warm | 3/3 | 0.0 → 0.0 | 50.9 → 50.9 | 368/380 → 352/388 | 646 → 645 | 42 → 44 | 0.000 → 0.000 |
| next | credits | cold | 3/3 | 0.0 → 0.0 | 377.0 → 377.1 | 2216/2356 → 2092/2404 | 2210 → 2087 | 41 → 40 | 0.000 → 0.000 |
| next | credits | warm | 3/3 | 0.0 → 0.0 | 28.8 → 28.7 | 880/884 → 884/1008 | 876 → 878 | 40 → 43 | 0.000 → 0.000 |
| vite | credits | cold | 3/3 | 0.0 → 0.0 | 398.3 → 398.9 | 1480/1612 → 1444/1520 | 1928 → 1838 | 39 → 44 | 0.000 → 0.000 |
| vite | credits | warm | 3/3 | 0.0 → 0.0 | 26.8 → 26.8 | 396/396 → 348/368 | 697 → 612 | 44 → 45 | 0.000 → 0.000 |
| next | creator | cold | 3/3 | 0.0 → 0.0 | 428.2 → 428.3 | 1476/1500 → 1480/2492 | 1944 → 1895 | 42 → 43 | 0.000 → 0.000 |
| next | creator | warm | 3/3 | 0.0 → 0.0 | 28.1 → 28.2 | 568/584 → 508/860 | 734 → 656 | 42 → 43 | 0.000 → 0.000 |
| vite | creator | cold | 3/3 | 0.0 → 0.0 | 439.6 → 440.2 | 1532/1608 → 1444/1660 | 2104 → 2012 | 36 → 43 | 0.000 → 0.000 |
| vite | creator | warm | 3/3 | 0.0 → 0.0 | 26.3 → 26.3 | 356/404 → 352/440 | 845 → 812 | 42 → 40 | 0.000 → 0.000 |
| next | personas | cold | 3/3 | 0.0 → 0.0 | 341.4 → 341.5 | 1952/1996 → 1836/1848 | 1948 → 1831 | 44 → 43 | 0.000 → 0.000 |
| next | personas | warm | 3/3 | 0.0 → 0.0 | 26.5 → 26.5 | 860/2856 → 736/808 | 861 → 745 | 43 → 43 | 0.000 → 0.000 |
| vite | personas | cold | 3/3 | 0.0 → 0.0 | 404.3 → 404.9 | 1520/1552 → 1492/1632 | 2146 → 2110 | 40 → 42 | 0.000 → 0.000 |
| vite | personas | warm | 3/3 | 0.0 → 0.0 | 24.6 → 24.6 | 352/364 → 360/372 | 912 → 928 | 44 → 43 | 0.000 → 0.000 |
| next | publication review | cold | 3/3 | 0.0 → 0.0 | 338.8 → 338.6 | 1948/2012 → 1828/1852 | 1947 → 1827 | 41 → 44 | 0.000 → 0.000 |
| next | publication review | warm | 3/3 | 0.0 → 0.0 | 27.1 → 27.1 | 748/868 → 724/728 | 747 → 727 | 44 → 42 | 0.000 → 0.000 |
| vite | publication review | cold | 3/3 | 0.0 → 0.0 | 403.3 → 403.9 | 1504/1584 → 1436/1456 | 2149 → 2047 | 41 → 44 | 0.000 → 0.000 |
| vite | publication review | warm | 3/3 | 0.0 → 0.0 | 25.2 → 25.2 | 352/356 → 348/348 | 910 → 912 | 42 → 44 | 0.000 → 0.000 |
| next | approved works | cold | 3/3 | 0.0 → 0.0 | 339.2 → 339.1 | 272/280 → 268/268 | 1988 → 1793 | 44 → 41 | 0.002 → 0.002 |
| next | approved works | warm | 3/3 | 0.0 → 0.0 | 27.0 → 26.9 | 144/224 → 140/160 | 761 → 713 | 43 → 42 | 0.000 → 0.000 |
| vite | approved works | cold | 3/3 | 0.0 → 0.0 | 401.6 → 402.2 | 1488/1532 → 1436/1440 | 2111 → 2017 | 39 → 44 | 0.000 → 0.000 |
| vite | approved works | warm | 3/3 | 0.0 → 0.0 | 24.8 → 24.8 | 376/412 → 348/352 | 943 → 912 | 43 → 44 | 0.000 → 0.000 |

#### Desktop comparison

| Frontend | Screen | Cache | n base/final | Portrait kB | Total kB | LCP ms p50/p95 | Useful ms p50 | INP proxy ms | CLS |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| next | home | cold | 3/3 | 3753.3 → 106.2 | 4116.6 → 469.7 | 436/436 → 420/440 | 409 → 395 | 31 → 30 | 0.002 → 0.002 |
| next | home | warm | 3/3 | 0.1 → 0.1 | 53.4 → 53.5 | 376/376 → 364/368 | 366 → 362 | 29 → 31 | 0.002 → 0.002 |
| vite | home | cold | 3/3 | 3753.3 → 106.2 | 4176.4 → 529.9 | 212/216 → 204/216 | 184 → 183 | 30 → 30 | 0.000 → 0.000 |
| vite | home | warm | 3/3 | 0.1 → 0.1 | 51.6 → 51.6 | 104/108 → 100/100 | 79 → 84 | 30 → 31 | 0.000 → 0.000 |
| next | discover | cold | 3/3 | 3753.4 → 68.3 | 4094.6 → 409.7 | 448/448 → 404/420 | 406 → 398 | 30 → 31 | 0.001 → 0.001 |
| next | discover | warm | 3/3 | 0.1 → 0.1 | 30.0 → 30.0 | 384/392 → 356/360 | 365 → 362 | 31 → 31 | 0.001 → 0.001 |
| vite | discover | cold | 3/3 | 3753.3 → 68.3 | 4153.5 → 469.0 | 240/252 → 188/204 | 201 → 171 | 30 → 30 | 0.000 → 0.000 |
| vite | discover | warm | 3/3 | 0.1 → 0.1 | 28.7 → 28.7 | 92/116 → 92/108 | 83 → 96 | 30 → 31 | 0.000 → 0.000 |
| next | character | cold | 3/3 | 40.9 → 23.9 | 299.1 → 275.2 | 120/124 → 100/104 | 156 → 134 | 30 → 31 | 0.000 → 0.000 |
| next | character | warm | 3/3 | 0.0 → 0.4 | 8.3 → 8.0 | 60/72 → 60/60 | 95 → 95 | 31 → 29 | 0.000 → 0.000 |
| vite | character | cold | 3/3 | 1314.9 → 70.5 | 1715.0 → 471.3 | 208/240 → 208/224 | 184 → 191 | 31 → 31 | 0.000 → 0.065 |
| vite | character | warm | 3/3 | 0.0 → 0.0 | 28.6 → 28.6 | 100/120 → 100/100 | 95 → 95 | 30 → 30 | 0.000 → 0.000 |
| next | long chat | cold | 3/3 | 1314.9 → 4.9 | 1752.9 → 442.5 | 856/856 → 828/848 | 537 → 530 | 29 → 29 | 0.031 → 0.030 |
| next | long chat | warm | 3/3 | 0.0 → 0.0 | 34.3 → 33.8 | 416/776 → 424/704 | 383 → 382 | 30 → 30 | 0.017 → 0.022 |
| vite | long chat | cold | 3/3 | 1314.9 → 4.9 | 1718.2 → 408.2 | 652/720 → 624/664 | 332 → 324 | 30 → 30 | 0.030 → 0.025 |
| vite | long chat | warm | 3/3 | 0.0 → 0.0 | 31.7 → 31.2 | 404/436 → 440/636 | 115 → 116 | 30 → 29 | 0.029 → 0.026 |

#### Mobile Runtime preload trial

| Screen | Cache | Document to status (ms) | Useful paint (ms) | Long task time (ms) |
|---|---|---:|---:|---:|
| home | cold | 1710 → 1383 | 2349 → 1933 | 989 → 581 |
| home | warm | 488 → 513 | 784 → 797 | 195 → 198 |
| discover | cold | 1379 → 1562 | 1963 → 2199 | 532 → 627 |
| discover | warm | 518 → 642 | 812 → 972 | 204 → 230 |
| long chat | cold | 1420 → 1660 | 2581 → 3141 | 1177 → 1626 |
| long chat | warm | 543 → 525 | 1006 → 996 | 366 → 413 |
| profile | cold | 1419 → 1525 | 1993 → 2086 | 480 → 462 |
| profile | warm | 556 → 604 | 852 → 903 | 211 → 188 |

#### Paged sync, through Caddy

| Selection | n base/trial | Capture ms p50/p95 | Pages ms p50/p95 | Capture + pages ms p50/p95 | Capture SQLite commit/close p50 | Wire kB p50 |
|---|---:|---:|---:|---:|---:|---:|
| Workspace, 8 pages | 16/16 | 339.2/556.4 → 255.8/612.9 | 243.7/376.4 → 313.7/563.7 | 618.8/932.8 → 593.5/1176.5 | 197.8 → 60.0 | 41.9 → 41.9 |
| Long chat, 5 pages | 16/16 | 349.7/606.6 → 175.2/1215.0 | 174.4/318.4 → 149.8/667.9 | 504.8/857.2 → 347.6/1593.8 | 197.9 → 47.3 | 8.8 → 8.9 |

#### What is left

1. **Next first-use JavaScript.** Split out a smaller account/status gate and let route code download while it runs. Keep history and private account reads behind the account check. The mobile trace still shows roughly 1.4 s to the first status request on most cold Next screens. Avoid blanket high-priority preloads.
2. **Large chat render and scroll.** The mobile long chat still took about 2.5–2.7 s to show stored messages. The 240-message route incurred roughly 1.2 s of long-task time in the preload control. Profile Markdown and message layout with a lightweight initial history window and keep the revision fence and full context for generation. The initial persona read is gone. History, settings, models and the chat rail still have first-view consumers.
3. **Sync page expiry writes.** Test less frequent durable expiry renewal and cheaper page framing, with concurrent erasure, retry and retention coverage. Capture has a measured commit reduction, and the eight sequential reads still cost hundreds of milliseconds. Auth refresh and ZIP export tails remain lower priority until they repeat under a realistic upstream delay.
4. **Remaining layout changes and worker install cost.** Track the signed-in profile's occasional layout shift and the Vite detail LCP element change. Check worker installation concurrently with imagery on a constrained link. Explore whether the installed app can keep a small validated fallback for browsers without WebP. Avoid trading offline compatibility for a smaller install.

The largest cold image wins are already captured. Startup and long-chat rendering still leave several hundred milliseconds of user-visible opportunity. On warm image routes, further file compression in isolation is likely to return less.

#### Verification

- Passed `pnpm typecheck`, 1,970 web Vitest tests across 107 files, and the Electron renderer build. The final packaged Vite output has the same hashed assets and worker inventory as the measured paired build. The final Next shell was checked again through Caddy and the exact package and container artifacts were verified.
- Passed targeted official portrait cache validation and paged sync cases. Passed 312 Cloud, account, one-shot, queue, accounting, parity, models, memory, portable-runtime and release tests, including `tests/test_release_sources.py`. Download coverage checks the stored page, nonexistent index and access from a different owner. The existing large paged test exercises revision invalidation. The extended tests were already in the release source allowlist.
- Passed workflow browser scripts `e2e_unified_entry`, `e2e_cloud_login`, `e2e_cloud_target_switch`, `e2e_runtime_sync_language`, `e2e_publications`, `e2e_offline_cache`, `e2e_commercial_ui`, `e2e_history_mutations`, `e2e_device_history_pages`, `e2e_device_generation_lock`, `e2e_device_target_switch`, `e2e_sync_selection` and `e2e_generation_commits` (84 cases).
- The separate legacy `e2e_unified_pwa` driver times out on the quiet app status control on both the baseline and final. An exploratory fixture update reached the offline WebP check and then hit a tutorial overlay in the broader script. The exploratory edits were removed. Final package checks passed the two-shell portrait and per-panel request smoke test, WebP and PNG offline delivery, installed-worker upgrade, offline chat reload, outbox and draft preservation, retained assets and rollback.
- The final Linux rollout first caught a stale `next.config.ts` inherited by the local repack fixture. After copying the exact packaged config into the test image, the rehearsal passed checksum, route waves, SSR, keyboard/draft, proxy rollback and companion recovery checks. Two paced mock journeys passed send, settlement, recovery and account switch on the final verified build.
- Safe request metadata, the harness, sync phase traces and verification outputs are under `.artifacts/stage2-first-reply/round3/`. No staging, production or real provider calls. Docker cleanup removed all Stage 2 containers, networks, volumes and tagged images. All eight Penpot containers remained running.

### 2026-12-02 · Backend performance loop · round 4

Round 4 starts at `42d96bb`. The packaged baseline and retained build ran through loopback Caddy with Cloud at 0.5 CPU and 288 MiB. The fixture has 50 chats and 2,004 messages, including a 240-message conversation, summaries, memory and creator data. Chromium used 393×852 at DPR 2 with 4× CPU throttling, 75 ms added latency, 500 kB/s down and 125 kB/s up. Desktop used 1280×900 at DPR 1 without shaping. Fresh contexts and immediate reloads separate cold and warm HTTP cache. The screen runs used three alternating blocks with service workers disabled. For n=3, the empirical p95 is the maximum. The tap proxy times a neutral tap to the second animation frame. Bytes are encoded network bytes including response overhead. Penpot stayed running. One host sample showed its backend at 2.82 GiB and 0.3% CPU, and PostgreSQL at 129 MiB and 4.4% CPU.

#### Findings and changes

1. **Next account gate.** In a representative baseline mobile Home trace, the shell scripts finished at about 545 ms, the dynamic Runtime loaded in two waves beginning at 778 and 1,177 ms, and status started at 1,336 ms. `ScreenClient` now starts just the same-origin, no-store status request while the Cloud Runtime downloads. `Runtime` passes the one-use response to the existing `RuntimeGate`, which still verifies the owner, applies delivery flags and opens access to private reads. Explicit non-Cloud destinations and opening recovery use their existing checks. Target changes, tab events, auth invalidation, teardown and timeout discard the borrowed response. A two-owner delayed-response test observed one status request normally and two after invalidation. All nine downstream API calls in each case began after the check and carried the verified owner. Cold Next status moved 0.52–0.64 s earlier on the four Runtime screens. Warm useful paint improved by 50–65 ms. Cold useful paint was mixed in the final blocks after the remaining route chunks loaded. The initial screen trial had larger cold gains and the desktop samples also show host variation.
2. **Chat rendering.** The normal Cloud API sends the latest 50 display rows of this 240-message chat. Revision calculation still covers the full history. A diagnostic request for all 240 increased Markdown nodes from 25 to 120. Cold mobile useful paint on the diagnostic control took about 2.95–2.98 s, and warm paint took 1.80–2.10 s. The trial left text in the DOM and used CSS containment for all but the last 20 rows. Chromium find could reach the oldest row. Shaped cold paint did not improve consistently and layout took an extra 104–126 ms at the diagnostic p50. Removed the containment trial. Retained memoization of unchanged assistant message bodies. Draft input and streamed replies can update without rerendering each stored Markdown body. Message order, IDs, search, editing, scroll and generation context continue to use the existing history and DOM.
3. **Sync page expiry.** The pre-optimization worker opened the transfer DB twice and committed encrypted metadata on every GET. A near-expiry trial removed writes but would shorten the documented one-hour retry window. The retained implementation rounds the durable download lease up by at most 60 seconds and renews only when a valid page would otherwise have less than one hour left. It checks expiry, readiness, owner path and source revision inside the existing control-store transaction. One transfer connection reads metadata and payload. Missing or invalid pages never renew the lease. Upload timing and frozen schemas are unchanged. The GET still runs in a worker without an owner lock. The eight-page read median fell by 96 ms, with no expiry writes in 128 measured page reads. Capture time and compressed payload were steady. Tests cover retry before and after renewal, expiry, invalid page, account isolation and erasure.
4. **Character detail and worker.** Chromium attributed the cold Vite CLS of 0.062 to the hero image changing its box from y=150 and height=150 to y=0 and height=300. The hero now anchors the image to the fixed-size frame before image metadata arrives. Next detail uses a separate SSR composer. In one warm control, the 768w WebP started at 123 ms and got a 304 at 238 ms. The document had started responding at 100 ms. The revalidation cost was about 115 ms including the 75 ms link delay, and it transferred only headers. Left public ETag policy in place. For the isolated worker install trial, the same packaged shell and integrity hashes ran with and without the nine WebPs, in alternating fresh browser contexts. The nine entries add 273,848 bytes. The control and full workers reached ready in about 2.1–2.3 s. DevTools shaping applied to the page target. Independent worker fetches may bypass that shaping, so this establishes the byte cost and local activation time. Constrained-link activation cost remains unproven.
5. **Same-account contention.** At the first delta from a mock with 600 ms to the first token and 300 pieces at 25 ms, requests ran concurrently for the same owner. Chat list, history, settings, profile, context, backups, sync head and ready pages completed while generation continued. New legacy snapshot requests waited for the remaining 7.7–7.9 s. The snapshot endpoints now check the tenant pending receipt before queuing on an already-held owner lock and reply with `stop_generation_before_sync`. They still recheck under the lock or inside the read transaction before taking a snapshot. The legacy local client displays a retry-after-reply message and leaves the sync baseline alone. The baseline prepare request in this fixture used an existing ready transfer, so its 409 signaled a duplicate transfer. The fast 409 describes the pending generation. Catching the busy state does not speed up a successful snapshot. Manual ZIP export still waits and produces a consistent archive.

#### Cloud owner-lock audit

| Call sites | What the lock protects and what changed |
| --- | --- |
| Tenant initialization and background backups | DB identity, migration and recovery, and consistent backup assets. Initialized tenants already skip the lock for ordinary reads. |
| Quote, generation admission and provider job | Quote inputs, reservation and reply settlement share the tenant lifecycle. Cancellation uses the generation record and does not queue behind the provider. Releasing the provider lock or admitting additional same-owner writes requires a separate lifecycle audit. |
| Community work publish and comment | Tenant library revision, screening and retry sequencing. These routes use the legacy community mode. Publish and comment replay could use independent transactional replay checks if their usage justifies it. |
| Legacy snapshot GET, transfer begin | Avoided provider-duration waiting when a durable pending receipt is present. Snapshot capture, transfer creation and revision checks still serialize against mutations. |
| Legacy snapshot push/delete, upload page, commit, transfer delete | Protect transfer validation, commit/CAS, erasure and cleanup. Download page instead uses the control-store revision fence. |
| Manual ZIP export and restore | Archive must agree with referenced asset files. Restore replaces DB state and advances the workspace revision. The archive remained the measured read behind the provider. |
| Wrapped core routes | Only non-safe methods acquire the owner lock. They enforce pending-generation rules, screening, storage quota and revision publication. |
| Unified entity transfers, auth | Entity begin/append/commit use a separate owner transfer mutex. Part downloads do not take it. Auth serializes refresh by session key to protect refresh-token rotation. Neither uses the provider job mutex. |


#### Mobile screens

| Shell | Screen | Cache | n | Status start ms | Useful ms p50/p95 | LCP ms p50/p95 | CLS | Tap proxy ms | Wire kB |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| next | character | cold | 3/3 | 966 → 963 | 1123/1131 → 1106/1155 | 648/652 → 644/656 | 0.000 → 0.000 | 42 → 43 | 317.0 → 317.3 |
| next | character | warm | 3/3 | 363 → 383 | 511/626 → 528/560 | 256/416 → 264/304 | 0.000 → 0.000 | 43 → 43 | 8.0 → 8.0 |
| next | discover | cold | 3/3 | 1298 → 775 | 1797/1898 → 1839/1844 | 1900/1960 → 1896/1916 | 0.002 → 0.002 | 42 → 43 | 409.8 → 410.1 |
| next | discover | warm | 3/3 | 451 → 384 | 732/860 → 677/697 | 820/936 → 768/792 | 0.000 → 0.000 | 43 → 44 | 30.0 → 30.6 |
| next | home | cold | 3/3 | 1291 → 770 | 1798/1845 → 1807/1822 | 2060/2108 → 2064/2108 | 0.002 → 0.002 | 42 → 43 | 469.8 → 470.1 |
| next | home | warm | 3/3 | 437 → 374 | 703/748 → 653/686 | 800/832 → 732/768 | 0.000 → 0.000 | 42 → 43 | 53.5 → 53.9 |
| next | long chat | cold | 3/3 | 1372 → 795 | 2445/2764 → 2540/2626 | 2420/2436 → 2180/2276 | 0.003 → 0.003 | 43 → 43 | 442.5 → 442.9 |
| next | long chat | warm | 3/3 | 460 → 374 | 912/1077 → 853/876 | 888/1048 → 612/812 | 0.003 → 0.003 | 41 → 43 | 33.8 → 33.9 |
| next | profile | cold | 3/3 | 1402 → 760 | 1920/1981 → 1870/1914 | 2052/2112 → 2020/2024 | 0.000 → 0.000 | 42 → 44 | 401.1 → 401.6 |
| next | profile | warm | 3/3 | 452 → 374 | 744/812 → 679/1167 | 868/936 → 804/1320 | 0.000 → 0.181 | 44 → 45 | 52.8 → 53.3 |
| vite | character | cold | 3/3 | 1337 → 1380 | 1851/2062 → 1890/1928 | 1904/2076 → 1928/1960 | 0.062 → 0.000 | 43 → 41 | 471.3 → 471.3 |
| vite | character | warm | 3/3 | 342 → 353 | 600/637 → 619/631 | 680/716 → 700/712 | 0.000 → 0.000 | 44 → 44 | 28.6 → 28.6 |
| vite | discover | cold | 3/3 | 1354 → 1372 | 1828/1846 → 1830/1882 | 1908/1936 → 1928/1968 | 0.000 → 0.000 | 42 → 43 | 469.1 → 469.1 |
| vite | discover | warm | 3/3 | 344 → 349 | 613/660 → 619/656 | 704/748 → 720/736 | 0.000 → 0.000 | 44 → 43 | 28.7 → 28.7 |
| vite | home | cold | 3/3 | 1447 → 1515 | 1815/1878 → 1934/1941 | 2088/2128 → 2164/2184 | 0.000 → 0.000 | 42 → 41 | 529.9 → 530.0 |
| vite | home | warm | 3/3 | 358 → 351 | 630/634 → 628/631 | 732/736 → 720/720 | 0.000 → 0.000 | 42 → 44 | 51.6 → 51.6 |
| vite | long chat | cold | 3/3 | 1454 → 1447 | 2498/2514 → 2553/2571 | 2480/2488 → 1444/2540 | 0.003 → 0.003 | 42 → 40 | 408.2 → 408.2 |
| vite | long chat | warm | 3/3 | 350 → 355 | 821/843 → 824/860 | 816/840 → 820/856 | 0.000 → 0.000 | 43 → 40 | 31.2 → 31.2 |
| vite | profile | cold | 3/3 | 1439 → 1447 | 1825/1855 → 1854/2427 | 1436/1448 → 1440/1900 | 0.000 → 0.000 | 44 → 42 | 423.0 → 423.1 |
| vite | profile | warm | 3/3 | 338 → 351 | 611/611 → 628/1099 | 348/352 → 352/552 | 0.000 → 0.000 | 45 → 43 | 50.9 → 50.9 |

#### Desktop screens

| Shell | Screen | Cache | n | Status start ms | Useful ms p50/p95 | LCP ms p50/p95 | CLS | Tap proxy ms | Wire kB |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| next | character | cold | 3/3 | 100 → 99 | 133/143 → 126/190 | 84/108 → 108/112 | 0.000 → 0.000 | 30 → 30 | 275.1 → 275.5 |
| next | character | warm | 3/3 | 51 → 51 | 80/95 → 79/111 | 56/56 → 56/64 | 0.000 → 0.000 | 31 → 30 | 8.0 → 8.0 |
| next | discover | cold | 3/3 | 317 → 83 | 400/408 → 405/432 | 428/440 → 412/460 | 0.001 → 0.001 | 31 → 30 | 409.8 → 410.1 |
| next | discover | warm | 3/3 | 315 → 56 | 363/379 → 362/378 | 372/376 → 356/392 | 0.001 → 0.001 | 30 → 30 | 30.1 → 30.6 |
| next | home | cold | 3/3 | 319 → 88 | 399/399 → 400/861 | 412/416 → 424/956 | 0.002 → 0.002 | 31 → 29 | 469.7 → 470.1 |
| next | home | warm | 3/3 | 308 → 50 | 365/366 → 366/482 | 368/380 → 368/580 | 0.002 → 0.002 | 30 → 31 | 53.4 → 53.9 |
| next | long chat | cold | 3/3 | 319 → 83 | 532/552 → 531/547 | 844/852 → 848/852 | 0.025 → 0.030 | 30 → 30 | 442.5 → 442.9 |
| next | long chat | warm | 3/3 | 307 → 48 | 398/416 → 390/420 | 704/720 → 688/720 | 0.030 → 0.023 | 30 → 30 | 33.7 → 33.9 |
| next | profile | cold | 3/3 | 320 → 77 | 398/421 → 412/447 | 420/444 → 436/444 | 0.001 → 0.001 | 30 → 31 | 401.1 → 401.6 |
| next | profile | warm | 3/3 | 310 → 47 | 378/379 → 362/362 | 372/376 → 356/376 | 0.001 → 0.001 | 32 → 31 | 52.8 → 53.3 |
| vite | character | cold | 3/3 | 103 → 125 | 183/197 → 202/216 | 192/212 → 220/232 | 0.000 → 0.000 | 30 → 30 | 471.2 → 471.3 |
| vite | character | warm | 3/3 | 32 → 32 | 81/97 → 97/111 | 96/100 → 92/112 | 0.000 → 0.000 | 30 → 31 | 28.6 → 28.6 |
| vite | discover | cold | 3/3 | 96 → 102 | 181/214 → 190/296 | 204/224 → 200/316 | 0.000 → 0.000 | 30 → 31 | 469.0 → 469.1 |
| vite | discover | warm | 3/3 | 38 → 31 | 95/180 → 79/100 | 92/176 → 104/112 | 0.000 → 0.000 | 31 → 30 | 28.7 → 28.7 |
| vite | home | cold | 3/3 | 116 → 110 | 176/213 → 169/940 | 200/228 → 188/1140 | 0.000 → 0.000 | 31 → 31 | 529.9 → 529.9 |
| vite | home | warm | 3/3 | 32 → 31 | 81/98 → 80/152 | 84/100 → 84/180 | 0.000 → 0.000 | 30 → 30 | 51.6 → 51.6 |
| vite | long chat | cold | 3/3 | 79 → 99 | 302/330 → 288/366 | 616/640 → 604/672 | 0.030 → 0.025 | 30 → 30 | 408.1 → 408.2 |
| vite | long chat | warm | 3/3 | 34 → 32 | 104/107 → 115/130 | 120/136 → 420/436 | 0.016 → 0.021 | 29 → 30 | 31.2 → 31.2 |
| vite | profile | cold | 3/3 | 113 → 68 | 214/215 → 184/209 | 176/240 → 188/192 | 0.000 → 0.000 | 31 → 31 | 423.0 → 423.1 |
| vite | profile | warm | 3/3 | 30 → 29 | 95/96 → 94/95 | 88/104 → 88/88 | 0.000 → 0.000 | 31 → 31 | 50.9 → 50.9 |

#### Normal 50 displayed messages

| Profile | Shell | Cache | n | Useful ms | Long tasks ms | Script ms | Layout ms | Markdown nodes |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| desktop | next | cold | 3/3 | 532 → 531 | 113 → 113 | 118 → 114 | 126 → 122 | 25 → 25 |
| desktop | next | warm | 3/3 | 398 → 390 | 0 → 0 | 66 → 74 | 10 → 10 | 25 → 25 |
| desktop | vite | cold | 3/3 | 302 → 288 | 101 → 99 | 88 → 87 | 141 → 143 | 25 → 25 |
| desktop | vite | warm | 3/3 | 104 → 115 | 0 → 0 | 50 → 49 | 9 → 11 | 25 → 25 |
| mobile | next | cold | 3/3 | 2445 → 2540 | 1019 → 1121 | 708 → 796 | 658 → 701 | 25 → 25 |
| mobile | next | warm | 3/3 | 912 → 853 | 278 → 248 | 399 → 420 | 53 → 52 | 25 → 25 |
| mobile | vite | cold | 3/3 | 2498 → 2553 | 1181 → 1218 | 530 → 536 | 792 → 801 | 25 → 25 |
| mobile | vite | warm | 3/3 | 821 → 824 | 80 → 66 | 290 → 292 | 54 → 53 | 25 → 25 |

#### Diagnostic 240 displayed messages, CSS trial

| Profile | Shell | Cache | n | Useful ms | Long tasks ms | Script ms | Layout ms | Markdown nodes |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| desktop | next | cold | 2/2 | 609 → 601 | 124 → 112 | 176 → 169 | 152 → 167 | 120 → 120 |
| desktop | next | warm | 2/2 | 588 → 440 | 0 → 0 | 150 → 147 | 30 → 47 | 120 → 120 |
| desktop | vite | cold | 2/2 | 350 → 351 | 133 → 102 | 136 → 136 | 153 → 177 | 120 → 120 |
| desktop | vite | warm | 2/2 | 189 → 231 | 0 → 0 | 82 → 94 | 39 → 52 | 120 → 120 |
| mobile | next | cold | 2/2 | 2976 → 2970 | 1464 → 1352 | 1048 → 1068 | 859 → 985 | 120 → 120 |
| mobile | next | warm | 2/2 | 2099 → 1996 | 532 → 432 | 837 → 830 | 160 → 266 | 120 → 120 |
| mobile | vite | cold | 2/2 | 2949 → 2974 | 1474 → 1491 | 700 → 830 | 975 → 1079 | 120 → 120 |
| mobile | vite | warm | 2/2 | 1796 → 1758 | 345 → 274 | 546 → 567 | 183 → 266 | 120 → 120 |

#### Sync timing

| Selection | n | Capture p50/p95 ms | Pages p50/p95 ms | Total p50/p95 ms | Page commit and close p50 ms | Page expiry writes | Wire kB p50 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Workspace, 8 pages | 16/16 | 132/172 → 132/176 | 185/200 → 89/102 | 321/348 → 222/266 | 90.5 → 0.3 | 128 → 0 | 41.8 → 41.8 |
| Long chat, 5 pages | 16/16 | 103/125 → 104/128 | 109/119 → 45/50 | 214/229 → 149/173 | 59.5 → 0.1 | 80 → 0 | 8.8 → 8.9 |

#### Same-owner requests at first streamed delta

| Request | n | Response p50/max ms | HTTP baseline → final |
| --- | ---: | ---: | ---: |
| backups | 3/3 | 59/109 → 62/75 | 200 → 200 |
| chat list | 3/3 | 119/152 → 120/120 | 200 → 200 |
| context | 3/3 | 141/179 → 136/173 | 200 → 200 |
| export | 3/3 | 7766/7858 → 7789/7907 | 200 → 200 |
| history | 3/3 | 119/152 → 121/153 | 200 → 200 |
| legacy sync | 3/3 | 7742/7876 → 86/89 | 200 → 409 |
| prepare sync | 3/3 | 7739/7871 → 81/85 | 409 → 409 |
| profile | 3/3 | 100/143 → 100/112 | 200 → 200 |
| ready sync page | 3/3 | 82/108 → 81/85 | 200 → 200 |
| settings | 3/3 | 99/134 → 101/104 | 200 → 200 |
| status | 3/3 | 88/90 → 80/94 | 200 → 200 |
| sync head | 3/3 | 60/110 → 67/77 | 200 → 200 |

#### Cold worker installs

| Worker | n | Active ms p50/max | Entries | WebP bytes |
| --- | ---: | ---: | ---: | ---: |
| Control | 5 | 2278/2308 | 200 | 0 |
| Full | 5 | 2147/2301 | 209 | 273848 |

#### Typing in the retained chat

These are cumulative Chromium main-thread measurements across 24 input events in the normal 50-row display. The table shows cold and warm medians from three visits each. The test used the same existing unsent editor and checked all 24 characters arrived.

| Profile | Shell | Cache | Task ms | Script ms |
| --- | --- | --- | ---: | ---: |
| Mobile | Next | Cold | 2109 → 897 | 1527 → 670 |
| Mobile | Next | Warm | 2063 → 853 | 1486 → 618 |
| Mobile | Vite | Cold | 2004 → 846 | 1395 → 598 |
| Mobile | Vite | Warm | 1838 → 802 | 1230 → 544 |
| Desktop | Next | Cold | 388 → 165 | 252 → 102 |
| Desktop | Next | Warm | 335 → 166 | 207 → 100 |
| Desktop | Vite | Cold | 342 → 153 | 210 → 86 |
| Desktop | Vite | Warm | 330 → 146 | 191 → 82 |

#### Verification

- Passed `pnpm typecheck`, 1,970 web Vitest tests in 107 files, and 331 pytest tests including `test_release_sources.py`. The focused expiry, pending-stream and local retry cases passed (6 cases). Tests were added to three existing allowlisted files. The sync oracles were unchanged.
- Passed the workflow browser scripts `e2e_unified_entry`, `e2e_cloud_login`, `e2e_cloud_target_switch`, `e2e_runtime_sync_language`, `e2e_publications`, `e2e_offline_cache`, `e2e_commercial_ui`, `e2e_history_mutations`, `e2e_device_history_pages`, `e2e_device_generation_lock`, `e2e_device_target_switch`, `e2e_sync_selection`, `e2e_generation_commits`, `e2e_runtime_download`, `e2e_device_branches`, `e2e_sync_staging`, `e2e_sync_branch_ack`, `e2e_sync_receive_projection`, `e2e_sync_incoming` and `e2e_outbox_stream`. The last five used their workflow invocation with `--accept-current-source`. The retained build also passed a rerun of Cloud target switching, offline cache, history mutations and all 84 generation-commit cases.
- Verified the source archive and exact Next build against the packaged candidate and recovery images. Passed Linux Caddy rollout, proxy rollback, companion recovery and two paced send/settlement/account-switch journeys. Packaged smoke passed both frontend portrait validators, the deferred persona read and offline WebP and PNG delivery. The installed-worker Linux rehearsal failed initially during its first worker install. Chromium reported `Cache.put()` failing, and all 82 expected recovery payloads matched their hashes through Caddy. With the disposable browser profile moved from the nearly full workspace drive to the system temp volume, the same release pair passed installation, upgrade, offline reload, retained chunk recovery and worker rollback. History, draft and outbox were preserved. This establishes a passing retry on the temp volume. The underlying browser storage failure was not isolated further.
- Evidence is under `.artifacts/stage2-first-reply/round4/`. The retained candidate and recovery packages are in `round4-verified/`. Tests used local stacks, synthetic accounts and mock inference. Docker cleanup confirmed no Stage 2 containers, networks, volumes or tagged images remained. All eight Penpot containers stayed running.

#### Round 5

1. **Mobile long-chat startup.** Measure Markdown parsing and route evaluation independently, including the first real scroll and editing an older message. The normal cold shared route still takes about 2.5 s. A smaller initial row count is worth pursuing only with an accessible way to find and open older history.
2. **Next cold shell and profile stability.** Profile the post-status interval and route-specific JavaScript bytes. The status request already runs in parallel. Resolve the profile menu shift, which can still reach 0.181 when account statistics arrive after the menu. Use the existing same-origin account check before mounting private content.
3. **Export during generation.** If this overlap is common, try a committed SQLite snapshot with an independently pinned asset set. A single paced stream presently delays export by about 7.8 s. This requires demonstrating that asset deletion, workspace erasure and restore still produce a consistent archive.
4. **Warm portrait and PWA costs.** The remaining portrait validation is one shaped round trip. Investigate release-versioned public paths or worker installation only if device measurements show that this delay matters. Retain the offline integrity and fallback behaviour.

Another focused round can still improve mobile chat opening and profile stability. The remaining sync and imagery work has smaller measured gains and does not warrant a broad optimization pass.

## 2026-12-02 · Backend performance loop · round 5

### Method

The control was `ca54dd9`. The fixture used the production web builds behind Caddy and the Round 4 Cloud limit of 0.5 CPU and 288 MiB. Mobile used Chromium at 393×852, DPR 2, 4× CPU slowdown, 75 ms network latency, 500 kB/s download and 125 kB/s upload. Desktop used 1280×900 and DPR 1 without shaping. A fresh browser context supplied the cold visit and a same-context reload supplied the warm visit. Service workers were disabled for the page comparison and exercised separately in the installed-client rehearsal. The control and trial alternated in blocks on the same host. The unrelated local services stayed up. The full server sweep and correctness checks shared the development host, so isolated high observations are reported rather than attributed to a particular code change.

The synthetic account had 50 chats, including 320 turns with formatted replies in the target chat, along with summaries, memories, personas, worlds, community publications and credit history. The server sweep added four generated PNGs and a portable library item. The browser and API runs used synthetic data throughout. Auth and billing calls used local mock transports. The paced provider delivered its first piece after 600 ms, followed by 300 pieces at 25 ms intervals. The API sweep used the instant mock. Recorded fields were durations, byte counts, statuses and layout geometry.

### Long-chat critical path

The cold mobile Next control started status around 0.77 s. In the paired screening run, history started at 2.14 s and completed at 2.25 s. Settings started alongside history. The browser received 21,899 decoded bytes and about 0.69 kB on the wire for the latest 50 messages. Repetitive synthetic text compresses unusually well. At the server the whole-conversation fence took only several milliseconds, even though it included each stored message and the summaries and settings. The unversioned request was approximately 4 ms. The fence, query and response payload explain very little of the 2.45 s perceived open. There was about 0.2 s between completion of the history response and the first visible reply or enabled composer, including list rendering and layout. The browser report measured the plain-text fallback and the formatted Markdown separately.

The direct existing-chat route now starts loading the chat view while the runtime and status are loading. The effect runs only for visible, eligible Cloud visits with data saver off and respects the pending opening handoff. The gate still establishes the account and epoch before the chat mounts or requests any private data. The server still returns the same 50-message window with the full revision. Context, editing, regenerate, recovery and device history retain their existing data paths.

#### Paired startup screen

Milliseconds from navigation. Cells are p50/p95 with three visits per arm and condition. The percentile at this sample size is the maximum.

| Profile | Shell | Phase | First readable message, base → trial | Editable composer, base → trial |
| --- | --- | --- | ---: | ---: |
| Mobile | Next | Cold | 2452/2499 → 2266/2347 | 2452/2640 → 2266/2347 |
| Mobile | Next | Warm | 793/839 → 779/856 | 793/839 → 856/891 |
| Mobile | Vite | Cold | 2502/2575 → 2483/2519 | 2502/2575 → 2519/2538 |
| Mobile | Vite | Warm | 749/822 → 715/807 | 822/880 → 715/807 |
| Desktop | Next | Cold | 602/655 → 508/558 | 602/655 → 508/558 |
| Desktop | Next | Warm | 392/392 → 374/394 | 392/392 → 374/394 |
| Desktop | Vite | Cold | 316/407 → 299/303 | 316/407 → 299/303 |
| Desktop | Vite | Warm | 102/109 → 116/118 | 102/109 → 116/118 |

The prefetch repeatably helped cold Next. Warm and Vite changes varied by visit. The next optimization would need to target the runtime and view startup or demonstrate a greater render cost with representative message lengths. Adding a history cursor at this stage would expand the revision, navigation and recovery surface for a small measured server saving.

In a second paired trace with two visits per condition, cold mobile Next reached readable text at 2559/2614 → 2486/2567 ms and the editable composer at 2560/2614 → 2486/2567 ms. The history request began at 2262/2352 → 2152/2166 ms. The first visible formatted Markdown was 3040/3202 → 3006/3042 ms. The text fallback let the user read and type several hundred milliseconds earlier. A history JSON timing probe includes time waiting for the browser promise and event loop. It ranged from 7–10 ms in the Next control and 37–126 ms in the second Next trial. The same payload and fast server timings suggest browser contention in the latter visits. The server's full revision fence was 4.9 ms p50 and 7.1 ms p95 in the control, and 5.0/6.4 ms in the trial.

### Profile stability

The initial cold-mobile capture observed CLS 0.181 on both shells. The trace attributes the whole shift to the settings menu moving from y≈181 to y≈532 when conversation counts and the two card sections appeared. The heights of the avatar and header were already reserved. Subsequent unconstrained visits sometimes painted the loaded page as a single update, which produced zero shift even on the control. The delayed-response diagnostic separates the two states by 350 ms.

The counts grid now reserves its loaded height and shows dashes until counts are valid. The card sections reserve thumbnail height on phones. The menu, settings links, profile error handling and accessible names remain available while the data loads. These changes apply to both shells.

#### Profile shifts

| Mobile comparison | Next base → trial | Vite base → trial |
| --- | ---: | ---: |
| Cold, two ordinary visits, p50/p95 | 0.181/0.181 → 0/0 | 0.181/0.181 → 0/0 |
| Warm, two ordinary visits, p50/p95 | 0.090/0.181 → 0/0 | 0/0 → 0/0 |
| Cold with 350 ms response delay, one visit | 0.181 → 0 | 0.181 → 0 |
| Warm with 350 ms response delay, one visit | 0.181 → 0 | 0.181 → 0 |

Under the delayed condition the time for verified counts on Next was 2262 → 2285 ms cold and 1976 → 1978 ms warm. The menu can be used before those counts arrive. The profile fix addresses visual stability while keeping the existing reads and identity check.

### Owner-lock contention

A paced reply holds the owner lock across provider I/O. The export work itself took tens of milliseconds when idle. The former export waited for the paced reply, then built the ZIP. Both the ZIP request and the new readiness check now reject a pending generation promptly with `stop_generation_before_sync`. Export capture still uses the owner lock and the snapshot checks pending state inside the read transaction. While another update holds the lock, the export keeps waiting and repeats the pending check every 200 ms, so a reply that takes the lock mid-wait is still rejected promptly. After 20 seconds it returns `export_busy`. The action displays the retry beside the export button in Japanese or English. Native browser download handles archives of any supported size. The preflight also accepts an archive response from an earlier release, cancels that response body, and uses the download manager. A new generation may race between a successful readiness response and the ZIP request. The ZIP request rejects promptly in that case and the user can retry.

Branch, import preview, and backup restore were also queuing behind the same provider call before reaching their existing pending check. They now perform that check before joining an already-held lock and repeat it within the lock. The wrapped library save keeps its replay-first ordering. Ready sync pages continue to be served without the owner lock. Quote and generation admission still use the owner lifecycle lock, as do sync writes which publish or erase workspace revisions.

#### During a paced reply

Wall-clock p50/p95 from request start to completion through Caddy. The two-block contention probe sends these requests together at the first reply delta and deliberately includes invalid branch and restore identifiers to leave the synthetic workspace intact. A successful branch and import are covered in the idle sweep.

| Request | Base wall ms | Trial wall ms | Trial handler ms | Trial outcome |
| --- | ---: | ---: | ---: | --- |
| Manual export | 7844/7875 | 189/207 | 41/63 | Retry after reply |
| Export readiness | 7768/7843 | 181/205 | 28/34 | Retry after reply |
| Import preview | 7706/7720 | 176/186 | 36/52 | Retry after reply |
| Branch | 7734/7736 | 170/191 | 48/55 | Retry after reply |
| Restore | 7711/7726 | 174/181 | 31/51 | Retry after reply |
| Stored-context quote | 7769/7805 | 7846/7922 | 7684/7704 | Quote returned after the prior reply |
| Chat list | 161/173 | 216/221 | 74/80 | 200 while the reply streamed |
| History with revision | 163/172 | 255/279 | 117/144 | 200 while the reply streamed |
| Profile | 115/121 | 127/136 | 2/2 | 200 while the reply streamed |
| Chat settings | 137/147 | 174/188 | 48/57 | 200 while the reply streamed |

In the earlier three-block export screen the wall p50/p95 was 7763/8721 → 121/149 ms. The fuller follow-up launched additional same-owner requests and measures their scheduling and network cost as well. The remaining short read tails under the burst came before reply completion. Their handlers served those reads alongside the paced stream. The quote path still serializes with generation. Legacy snapshot import, sync page upload/commit and workspace erasure also retain the lock to order workspace changes and retry receipts.

### Closing sweep

Server time runs from ASGI request entry through response headers. For streams this is admission time. For ZIPs and other files it excludes body transfer. The full sweep trial included the chat, profile and lock changes plus page JSON reuse. The transfer creation transaction was revised subsequently and measured in a separate paired run below. The table reports the first hit and four repeated requests in each of three alternating blocks together, using empirical p50/p95 and decoded response bytes. Public data uses synthetic general-audience samples. Legacy community, disabled rewards, missing-entity cases and the browser request to the device-token status route are negative-path measurements. A real auth, billing, ads, or other upstream latency is outside this fixture. The software source row is a range request. The account response includes the credits balance and usage ledger. Browser authorization guards, transfer upload resume, immutable page reads and complete ZIP content were independently tested.

| Method | Journey | n base/final | Base p50/p95 ms | Sweep trial p50/p95 ms | Trial B | Trial statuses |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| GET | age status | 15/15 | 2.6/3.0 | 2.5/3.0 | 50 | 200 |
| GET | app status | 15/15 | 1.7/2.7 | 1.7/2.1 | 7422 | 200 |
| GET | app sync device info | 15/15 | 1.9/2.7 | 1.8/3.2 | 74 | 403 |
| GET | app sync entity | 15/15 | 2.3/3.2 | 2.5/3.3 | 464 | 200 |
| GET | app sync entity absent | 15/15 | 1.9/2.7 | 1.9/2.8 | 64 | 404 |
| GET | app sync part absent | 15/15 | 1.7/2.5 | 1.5/2.4 | 58 | 404 |
| GET | asset | 15/15 | 2.0/7.5 | 1.7/5.6 | 49363 | 200 |
| GET | backup list | 15/15 | 1.8/13.1 | 2.0/2.6 | 14 | 200 |
| GET | capabilities | 15/15 | 1.3/3.1 | 1.4/2.1 | 445 | 200 |
| GET | character detail | 15/15 | 1.8/3.0 | 1.6/2.5 | 291 | 200 |
| GET | character opening detail | 15/15 | 1.6/2.2 | 1.6/2.1 | 512 | 200 |
| GET | chat debug | 15/15 | 11.3/38.0 | 10.2/43.7 | 11547 | 200 |
| GET | chat history | 15/15 | 3.9/5.0 | 3.8/5.3 | 21813 | 200 |
| GET | chat history with revision | 15/15 | 8.5/10.7 | 8.4/9.7 | 21899 | 200 |
| GET | chat list | 15/15 | 7.8/10.3 | 7.4/8.9 | 30545 | 200 |
| GET | chat settings | 15/15 | 2.5/3.1 | 2.6/3.6 | 157 | 200 |
| GET | community legacy gate | 15/15 | 1.3/1.7 | 1.3/2.0 | 80 | 503 |
| GET | creator detail | 15/15 | 2.2/3.8 | 2.2/2.7 | 553 | 200 |
| GET | creator export | 15/15 | 2.4/3.1 | 2.2/2.8 | 191 | 200 |
| GET | creator list | 15/15 | 1.7/2.2 | 2.0/2.3 | 1075 | 200 |
| GET | discover/catalog signed-in | 15/15 | 8.8/16.2 | 8.4/11.2 | 6940 | 200 |
| GET | export readiness | 15/15 | 34.8/106.7 | 2.3/3.0 | 0 | 204 |
| GET | generation status | 15/15 | 2.5/3.2 | 2.4/3.1 | 169 | 200 |
| GET | health | 15/15 | 0.2/0.3 | 0.3/0.4 | 56 | 200 |
| GET | library | 15/15 | 2.2/2.5 | 2.1/3.1 | 2760 | 200 |
| GET | library export | 15/15 | 2.3/5.5 | 1.9/4.7 | 104 | 200 |
| GET | library item | 15/15 | 1.9/9.1 | 1.8/2.3 | 486 | 200 |
| GET | manual export | 15/15 | 50.3/67.1 | 33.8/100.1 | 256211 | 200 |
| GET | memory chat settings | 15/15 | 6.1/6.9 | 6.6/7.6 | 81 | 200 |
| GET | memory detail | 15/15 | 3.6/27.3 | 3.8/31.8 | 800 | 200 |
| GET | memory events | 15/15 | 3.2/4.2 | 3.0/17.9 | 8368 | 200 |
| GET | memory list | 15/15 | 3.7/4.6 | 3.8/4.2 | 19340 | 200 |
| GET | memory scopes | 15/15 | 2.6/3.6 | 2.7/3.0 | 113 | 200 |
| GET | mock login callback | 15/15 | 119.8/192.7 | 116.6/347.9 | 0 | 303 |
| GET | models | 15/15 | 1.6/2.2 | 1.7/2.3 | 4666 | 200 |
| GET | old community author | 15/15 | 1.3/1.5 | 1.3/2.0 | 80 | 503 |
| GET | old community comments | 15/15 | 1.3/1.7 | 1.3/2.1 | 80 | 503 |
| GET | old community detail | 15/15 | 1.2/1.9 | 1.1/1.6 | 80 | 503 |
| GET | personas | 15/15 | 2.3/2.7 | 2.3/5.9 | 1380 | 200 |
| GET | preferences | 15/15 | 1.7/2.7 | 1.5/2.8 | 2 | 200 |
| GET | profile | 15/15 | 1.5/2.3 | 1.5/2.3 | 83 | 200 |
| GET | profile and credits | 15/15 | 4.8/6.0 | 5.0/7.2 | 17674 | 200 |
| GET | publication adult consent | 15/15 | 3.8/16.1 | 3.6/4.3 | 17 | 200 |
| GET | publication detail | 15/15 | 3.6/4.5 | 3.8/7.6 | 546 | 200 |
| GET | publication viewer | 15/15 | 1.6/2.2 | 1.6/2.8 | 101 | 200 |
| GET | publications discover | 15/15 | 4.0/4.5 | 3.8/4.2 | 1652 | 200 |
| GET | publications mine | 15/15 | 4.7/5.9 | 4.5/5.9 | 2701 | 200 |
| GET | ready transfer page | 15/15 | 5.5/67.6 | 5.5/6.6 | 278965 | 200 |
| GET | reward status absent | 15/15 | 2.0/2.9 | 1.8/2.7 | 54 | 404 |
| GET | scope preview | 15/15 | 7.4/32.6 | 6.9/26.3 | 19944 | 200 |
| GET | source archive first KB | 15/15 | 0.6/1.7 | 0.6/0.8 | 1024 | 206 |
| GET | status alias | 15/15 | 1.7/2.6 | 1.7/2.0 | 7422 | 200 |
| GET | summary/context | 15/15 | 12.5/44.9 | 13.2/34.7 | 152324 | 200 |
| GET | sync devices | 15/15 | 1.9/2.4 | 1.9/2.2 | 267 | 200 |
| GET | sync pull | 15/15 | 2.6/15.0 | 2.5/14.1 | 1917 | 200 |
| GET | sync runtime consent | 15/15 | 1.9/2.5 | 1.9/2.2 | 45 | 200 |
| GET | sync snapshot export | 15/15 | 21.1/27.2 | 22.5/99.7 | 1776411 | 200 |
| GET | sync status | 15/15 | 1.9/2.3 | 1.8/2.4 | 44 | 200 |
| GET | unified status | 15/15 | 1.7/2.6 | 2.0/3.2 | 609 | 200 |
| GET | worlds | 15/15 | 2.2/2.6 | 2.3/3.1 | 902 | 200 |
| POST | app sync push | 15/15 | 26.4/45.3 | 21.0/88.4 | 170 | 200 |
| POST | app sync token | 15/15 | 21.8/155.4 | 22.9/56.7 | 143 | 200 |
| POST | app transfer begin | 15/15 | 166.4/923.6 | 150.8/477.1 | 85 | 200 |
| POST | app transfer commit | 15/15 | 25.2/144.6 | 22.5/30.8 | 174 | 200 |
| POST | app transfer upload | 15/15 | 21.6/218.7 | 20.4/29.5 | 10 | 200 |
| POST | billing portal mock | 15/15 | 2.2/5.7 | 2.2/3.0 | 44 | 200 |
| POST | branch | 15/15 | 62.9/178.3 | 59.4/71.5 | 56 | 200 |
| POST | checkout mock | 15/15 | 50.3/214.4 | 40.7/148.4 | 45 | 200 |
| POST | completed generation cancel | 15/15 | 3.2/4.4 | 3.0/3.9 | 169 | 200 |
| POST | daily | 15/15 | 2.4/22.4 | 2.4/26.2 | 52 | 200 |
| POST | eligibility | 15/15 | 0.4/0.6 | 0.4/0.7 | 314 | 200 |
| POST | import commit | 15/15 | 44.7/74.6 | 43.2/138.6 | 1156 | 200 |
| POST | import preview | 15/15 | 49.3/82.8 | 44.6/113.2 | 1172 | 200 |
| POST | memory search | 15/15 | 26.7/45.1 | 23.2/34.8 | 16294 | 200 |
| POST | mock login email | 15/15 | 21.0/34.1 | 20.6/59.0 | 13 | 200 |
| POST | multipart import preview | 15/15 | 48.6/84.8 | 42.9/156.1 | 1169 | 200 |
| POST | native sync token | 15/15 | 21.1/49.9 | 19.2/72.8 | 76 | 200 |
| POST | one-shot headers | 15/15 | 75.7/145.4 | 69.5/125.4 | 4610 | 200 |
| POST | prompt compile | 15/15 | 29.0/84.7 | 25.0/44.3 | 10801 | 200 |
| POST | revision-fenced quote | 15/15 | 38.2/52.1 | 34.0/46.8 | 7220 | 200 |
| POST | rewards disabled | 15/15 | 1.9/2.5 | 1.9/2.5 | 84 | 503 |
| POST | transfer full capture | 15/15 | 217.3/443.4 | 218.1/379.2 | 95 | 200 |
| POST | transfer selected capture | 15/15 | 182.8/322.5 | 175.6/921.9 | 94 | 200 |

#### Transfer setup, capture and page reads

The full sweep flagged transfer creation and capture. The transfer database previously committed each schema statement independently and wrote the native upload manifest in an additional transaction. The final build creates the schema and initial receipt in one SQLite transaction, including the upload size and hash when present. Page insertions now use the same UTF-8 JSON for sizing and encryption. Canonical fingerprints, byte limits, retry receipts, erase fences, encrypted staging, revision checks and retention are preserved.

The dedicated comparison used six samples each in three alternating blocks. The first run's fourth stack timed out at health checking. The table uses the completed first pair and the two replacement pairs with a longer startup timeout, including the rebuilt final image. Setup and capture improved in each paired block. Resume returned the same transfer ID. Uploaded parts, commits and ready page reads succeeded in both arms.

| Method | Journey | n base/final | Base p50/p95 ms | Final p50/p95 ms | Final B | Final statuses |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| GET | ready page (full capture) | 18/18 | 17.1/45.5 | 16.7/31.2 | 1050914 | 200 |
| GET | ready page (selected capture) | 18/18 | 5.7/13.2 | 5.9/8.5 | 278965 | 200 |
| POST | app transfer begin | 18/18 | 105.8/243.0 | 33.2/121.3 | 85 | 200 |
| POST | app transfer commit | 18/18 | 15.9/47.7 | 15.9/41.4 | 170 | 200 |
| POST | app transfer resume | 18/18 | 3.6/5.0 | 3.6/5.4 | 85 | 200 |
| POST | app transfer upload | 18/18 | 15.1/32.2 | 15.4/28.1 | 10 | 200 |
| POST | transfer full capture | 18/18 | 151.9/217.6 | 96.4/170.6 | 94 | 200 |
| POST | transfer selected capture | 18/18 | 119.4/329.7 | 55.0/91.1 | 93 | 200 |

#### Additional positive-path probes

A separate run exercised an authorized device token, a roughly 1.6 MB synthetic entity and its immutable ready part. A third fixture exercised mock auth refresh and restoration using a synthetic backup entitlement.

| Method | Journey | n base/final | Base p50/p95 ms | Final p50/p95 ms | Final B | Final statuses |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| GET | authorized sync device identity | 4/4 | 2.6/3.5 | 2.6/2.8 | 122 | 200 |
| GET | large app entity first capture | 4/4 | 233.0/302.0 | 186.0/222.6 | 382 | 200 |
| GET | large app entity warm manifest | 4/4 | 24.5/33.9 | 24.3/34.3 | 382 | 200 |
| GET | ready app entity part | 4/4 | 19.1/21.9 | 17.1/19.4 | 1398191 | 200 |
| POST | large app sync push | 4/4 | 135.4/150.9 | 150.1/167.6 | 172 | 200 |

| Method | Journey | n base/final | Base p50/p95 ms | Final p50/p95 ms | Final B | Final statuses |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| GET | profile with mock auth refresh | 3/3 | 13.8/43.5 | 14.6/17.5 | 83 | 200 |
| POST | backup restore with synthetic entitlement | 3/3 | 97.3/151.4 | 109.1/126.2 | 40 | 200 |

#### Remaining tails

- The mock sign-in callback had a stable median near 0.12 s and isolated 0.19–0.35 s tails. The code commits eligibility, identity and session state before redirecting. This round leaves the durability boundary in place. Live identity-provider time remains outside these measurements.
- Full transfer capture still reached 171 ms in the dedicated comparison. Large app entity preparation took up to 223 ms and emits an encrypted transfer once per revision. The warm manifest and ready-part handlers remained below 35 ms in the large fixture. Moving the larger serialization/encryption work across a worker boundary would require an audit of snapshot and erasure ordering.
- Multipart import preview touched 156 ms at the tail, with a 43 ms median. The route parses and checks a portable document before the write. The evidence supports keeping the existing validation path. The higher isolated token issuance, checkout and branch observations in the control did not repeat at the same size in the trial.
- Reads during a burst of same-owner requests can still hit the Cloud CPU quota. In the contention probe they returned while the provider call was active. Stored-context quotes and new generation admission still serialize with that call. Snapshot import and transfer writes retain their workspace ordering and may also wait.

The largest remaining delay outside provider I/O is cold mobile chat startup. A focused follow-up on JavaScript startup or on the large-device-sync path would still be measurable. Another broad endpoint pass has diminishing returns at this account size. The profile, status, catalog, list, credit and ordinary settings handlers are already a small part of interaction time.

### Verification

- Passed `pnpm typecheck` and the full web Vitest run, 1,973 tests across 107 files. The existing profile assertion now checks that all three placeholders withhold unverified counts. Export tests cover both languages and binary download after a server rollback.
- Passed the broad Cloud and runtime pytest group, 332 tests. After the last server changes, 138 tests passed across Cloud, Cloud sync, unified entity transfers, the runtime bridge and `test_release_sources.py`.
- Passed workflow E2E scripts `e2e_cloud_login`, `e2e_cloud_target_switch`, `e2e_commercial_ui`, `e2e_history_mutations`, `e2e_generation_commits`, `e2e_device_history_pages`, `e2e_offline_cache`, `e2e_sync_selection`, `e2e_runtime_sync_language` and `e2e_runtime_download`. The first generation-commit run failed its source-stability check because the export fallback changed during the run. The final rerun passed all 84 cases with a stable fingerprint.
- The rebuilt Linux candidate and recovery images passed send and settlement, proxy rollback, companion recovery, installed-device offline recovery and the paced account-switch rehearsal. The release verification compared the archives against the worktree. All changes remain uncommitted.

## 2026-12-02 · Backend performance loop · round 6

### Cold mobile Next chat

The control was `20785f7`. Both arms used production builds behind Caddy with Cloud capped at 0.5 CPU and 288 MiB. The synthetic account had 50 chats and 320 turns in the target chat. Chromium used 393×852 at DPR 2, 4× CPU slowdown, 75 ms network latency, 500 kB/s down and 125 kB/s up. Desktop used 1280×900 at DPR 1 without shaping. Cold visits used fresh browser contexts and warm visits reloaded in the same context. The browser comparison blocked service workers. The installed-worker path was exercised separately. Arm order reversed on alternate blocks. Other local services stayed up, and some blocks overlapped correctness checks. A DOM observer used two animation frames to sample a visible message and an enabled textarea. The history JSON timer includes browser scheduling as well as parsing.

The target was 1900 ms p50 for both readable text and the editable composer. The candidate reached **1931 ms p50**, a 31 ms miss. All four cold mobile pairs improved, by 629–1248 ms for readable text. The contemporary control was slower than the approximately 2270 ms from Round 5. An earlier control on this round's harness measured 2327 ms p50 for readable text and 2392 ms for the editor across two visits. Use the paired comparison to estimate the gain under its measured conditions.

| Next profile | Phase | n control/candidate | First readable message p50/p95 ms | Editable composer p50/p95 ms | First visible Markdown p50/p95 ms |
| --- | --- | ---: | ---: | ---: | ---: |
| Mobile | Cold | 4/4 | 2664/3154 → 1931/1999 | 2664/3154 → 1931/1999 | 3303/3619 → 2487/2634 |
| Mobile | Warm | 4/4 | 1098/1166 → 915/1310 | 1099/1167 → 916/1310 | 1480/1576 → 1284/1687 |
| Desktop | Cold | 4/4 | 664/1270 → 431/444 | 664/1270 → 431/444 | 971/1594 → 743/760 |
| Desktop | Warm | 4/4 | 425/501 → 453/498 | 425/501 → 453/498 | 728/810 → 761/809 |

The p95 column is the maximum at this sample size. The candidate improved the cold desktop median too. Warm results varied by block, including a 28 ms higher desktop median.

#### Critical path

Cold mobile elapsed time from navigation, p50 across the four visits in each arm. DOM insertion and readable paint are measured separately.

| Milestone | Control ms | Candidate ms |
| --- | ---: | ---: |
| Document response complete | 108 | 109 |
| Initial stylesheet complete | 248 | 234 |
| Placeholder first contentful paint | 300 | 276 |
| Status request start | 858 | 831 |
| Status response complete | 954 | 916 |
| Last Runtime and chat-view startup chunk complete | 1350 | 1307 |
| First account-authorized request | 1449 | 1420 |
| Chat DOM present | 1555 | 1506 |
| Capabilities effect sends its request | 2327 | 1672 |
| History request start | 2340 | 1420 |
| History response complete | 2433 | 1523 |
| First message DOM present | 2589 | 1862 |
| First readable text and editable composer | 2664 | 1931 |
| First visible formatted Markdown | 3303 | 2487 |

The document discovered about 152 kB of compressed JavaScript. Its two largest scripts were about 67 and 68 kB. Hydration started status and triggered the Runtime and chat-view loading wave, about 147–148 kB on the wire. Status returned while that wave was in progress. The profile request marks the gate's authorization on the control. The trace shows that the empty chat DOM mounted before history and other passive effects sent their requests. The candidate starts history and settings at authorization, overlapping that gap. It also avoids mounting the mobile-hidden sidebar and unopened context and research interfaces. The context sheet retains its state after its first open, including a draft summary correction. The E2E now verifies the saved preview on the chat list on mobile and in the visible rail on desktop.

History returned the same 50 messages and whole-conversation revision. Its body was 21,899 decoded bytes and roughly 0.69 kB compressed on both arms. The repetitive fixture compresses especially well. The history round trip was around 0.1 s. JSON body parsing plus browser scheduling measured 35 ms p50 on the control and 94 ms on the candidate, where it can compete with initial chat work. The candidate still spent roughly 0.4 s from the end of history transfer to a readable paint. That interval includes promise scheduling, React work, layout and the frame probe. The trace did not separate those into exact CPU costs. No web fonts were fetched. The initial stylesheet was ready before the gate started. Markdown loaded after the plain-text fallback and therefore did not block readable text or the editor.

| Startup trial | Cold mobile observation | Decision |
| --- | --- | --- |
| Authorized reads only | Readable p50 2327 → 2238 ms. Editor p50 2392 → 2239 ms. Two paired visits. | Kept and combined with cheaper initial rendering. |
| Runtime and chat code eager in the route entry | Parser-discovered JavaScript rose from 152 to about 300 kB. Status started about 0.4 s later. Readable p50 was 2422 → 2425 ms in two paired visits against authorized reads alone. | Reverted. |
| Initial ten-message render, then prepend | The two trial visits were 2393 and 2333 ms. The corresponding controls were 4056 and 3040 ms, with most of the gap already present before the message list was rendered. | Reverted. The screen did not isolate a rendering gain. |
| Authorized reads plus skipping initially hidden interfaces | Readable text and editor improved in all four final cold pairs with the 50-message window. | Kept. |

`RuntimeGate` still interprets the session status and sets the verified account. It then lets the initial Next chat start two reads through the existing owner-header and epoch checks. A route-scoped, single-use handoff supplies the requests to the usual chat loaders for that session and epoch. Leaving the route aborts outstanding startup reads. A signed-out account does not start the reads. A browser probe held status, tested both guest and authorized paths, and delivered a previous account's held response after switching accounts. The guest made neither private chat request. The authorized visit made one of each. The stale response did not render previous-account messages. Recovery, edit and regeneration continue to use their ordinary revision-fenced requests.

The largest remaining cold cost is the roughly 1.4 s before the authorized history can start. That includes framework download and hydration, the Runtime and view wave, and execution of the identity gate. The next largest slice is the roughly 0.4 s between history transfer and the readable frame. Wiring fewer bytes into a separately measured gate entry or shortening its hydration dependency could move the first bound. A smaller server history window would primarily save bytes and some rendering; this fixture gives little evidence of a material server-query gain from another page split.

### Last reply token to authoritative completion

The existing OpenRouter adapter used a deterministic HTTP transport mock. The mock waited 600 ms before yielding the first of eight visible pieces spaced 25 ms apart. After the last visible piece the mock waited 110 ms for the closing structured state and finish reason, 380 ms more for usage, and 40 ms more for the stream terminator. Two alternating blocks each used six distinct accounts per arm for an opening and, separately, the same number for an append to a 320-turn chat. Requests went through Caddy without competing sends. Server markers came from the adapter, SSE publisher and save/settlement boundaries; client timings used received SSE frames. No live provider calls were made.

| Measured span | Opening p50/p95 ms, control → candidate | Long-chat append p50/p95 ms, control → candidate |
| --- | ---: | ---: |
| Last visible delta → hidden state and finish | 110.2/110.8 → 110.2/110.8 | 109.9/111.2 → 110.2/110.9 |
| Hidden state and finish → usage | 380.4/381.2 → 380.1/381.1 | 380.2/381.0 → 380.4/381.3 |
| Usage → `[DONE]` | 40.6/41.1 → 40.1/41.0 | 40.2/40.9 → 40.5/41.0 |
| `[DONE]` → Cloud `save` progress | 0.6/1.0 → 0.5/0.9 | 0.7/1.0 → 0.7/1.1 |
| Last visible delta → Cloud `save` progress | 531.9/533.3 → 530.9/533.4 | 531.1/533.2 → 531.7/532.8 |
| Summary refresh inside the attached transaction | 0.2/0.3 → 0.2/0.3 | 11.7/16.4 → 2.5/7.2 |
| Attached transaction, including summary refresh | 59.9/139.1 → 48.7/80.5 | 54.7/120.9 → 46.1/52.8 |
| Credit settlement | 19.6/114.9 → 11.8/18.6 | 11.8/28.5 → 11.5/12.4 |
| Cloud `save` progress → SSE `done` | 87.4/230.7 → 63.1/100.8 | 68.3/145.4 → 59.8/66.5 |
| Last visible delta → SSE `done` | 619.4/761.5 → 593.7/631.7 | 599.5/678.0 → 591.0/599.1 |
| POST → first delta received | 766/1348 → 708/741 | 688/741 → 683/703 |
| POST → `done` received | 1560/2187 → 1502/1550 | 1491/1600 → 1468/1493 |

There was no post-stream cost or generation lookup on this provider path. It validates the structured suffix and requires the usage report and accepted stream terminator before finalizing. Every observed backup start was at least 0.5 ms after the origin sent `done`. The delayed mock reproduces the shape of the operator's observation and makes each boundary measurable. Its fixed delays cannot establish which packet accounts for the operator's live-provider delay.

The reply text is already visible as deltas while validation, commit and settlement proceed. The retained server change loads existing summary records in one query and reuses chapter text for unchanged sources. It preserves edited chapters and arcs, regenerates affected extractive summaries in the same finish transaction, and keeps the quote, commit, settlement, cancellation and terminal-event ordering. Long-chat summary refresh improved in both blocks, 10.7 → 2.6 ms and 13.1 → 2.5 ms. The large opening-arm timing swings appeared before or outside summary refresh and should not be credited to this change. The final packaged backend uses the same summary implementation as the measured trial.

The mock tests left the hold in place and found no saved turn while usage and then the terminator were withheld, though the complete visible reply had already streamed. After release, the ledger and tenant database contained one charged operation and one saved turn per send. Idempotent retries returned the same authoritative message IDs and made no extra provider call.

### Verification

- Passed `pnpm typecheck`, all 1973 web Vitest tests across 107 files, and 333 Cloud/runtime pytest cases including `test_cloud_one_shot.py`, `test_conversation_parity.py` and `test_release_sources.py`. The new assertions are in existing allowlisted files.
- Passed `e2e_cloud_login`, `e2e_cloud_target_switch`, `e2e_history_mutations`, `e2e_generation_commits` with 84 cases, `e2e_device_history_pages`, `e2e_offline_cache`, `e2e_unified_entry` and `e2e_memory_language`. The original mobile target-switch selector expected the CSS-hidden conversation rail in the DOM. The updated test checked the mobile user's chat list and retained the desktop rail assertion.
- Candidate and recovery archives were rebuilt and verified against their build inputs. The Linux cohort, proxy rollback and companion recovery rehearsal passed after extending the local TLS probe deadline from 8 to 25 s following a timeout. The installed-device offline recovery and paced send, settlement and account-switch rehearsals passed.
- Removed all Stage 2 containers, networks, volumes and image tags. The unrelated stack stayed running. To free space for the builds, regenerated extracts of older sealed bundles were moved to temporary storage. The sealed archives and timing evidence remain in the worktree. The final source comparison after restoring the rejected eager trial found one line-ending-only difference in an otherwise unchanged source file.
