# SoloMate architecture

## Why modular monolith

One Angular app and one Node/Express API are easier to operate in an initial Kerala pilot. Business operations remain on the server: the frontend only submits preferences or requests, while APIs enforce ownership, role permissions, price totals and capacity.

Browser (Angular 20) -> Express API v1 -> travel/social/business/auth modules -> data adapter -> Mongoose/MongoDB (or local file demo). Socket.IO broadcasts committed messages to authenticated user rooms. The same Mongo and file repository contract is used in modules.

## Data model

| Collections | Purpose |
|---|---|
| users, sessions | Account, profile, bcrypt password hash, hashed rotating refresh token |
| plans, planMembers | Independent plans and join requests |
| connections, blocks | Unique unordered connection pair, per-user block |
| communities, memberships, posts | Interest communities, membership permission, moderated posts |
| conversations, messages | Private accepted connections and approved travel-plan group chats |
| tours, departures | Reusable itinerary and individually priced departures |
| bookings | Customer contact, seat count, server-calculated INR total, lifecycle |
| notifications | Personal activity updates |
| reports, audit | Moderation records and important staff actions |
| leads | Customer requests for office follow-up |

IDs are UUID strings; all documents store ISO createdAt and updatedAt. Unique indexes enforce duplicate emails, sessions, connections, community membership, plan membership, conversation pair and blocks. Session expiration uses a Mongo TTL index. File mode is single-process only and is not suitable for any real customer information. File writes are serialized and committed via atomic rename; Mongo writes use replica-set transactions. The Mongo adapter currently reads bounded-pilot collections into memory for many filtering workflows; implement indexed queries and keyset pagination before significant traffic.

## Matching

Eligibility: open plans, same normalized destination, overlapping day range, discoverable active owner, not self, no blocks. Score 0–100: destination 30; overlap fraction of longer date span up to 25; intersecting budget ranges 15; Jaccard overlap of interests up to 15; same travel style 10; common language 5. Shared interests and weighted parts returned. This score indicates preference compatibility, not a safety or identity rating.

## Booking lifecycle

User chooses a listed departure and enters seat quantity/contact details -> backend validates available capacity, creates **pending** request, computes INR total from the server's price. It neither charges money nor guarantees a reservation. Office confirms request in atomic transaction only if available capacity remains. Concurrent confirmations update departure inventory in the same Mongo transaction; local demo uses serial file transactions. Rejection and pending cancellation do not change confirmed capacity. Office cancellation of confirmed reservation returns confirmed seats. Dashboard's confirmed booking value is not collected revenue.

## Auth and authorization

- Access JWT: 15 minutes, stored in Angular service memory; signed with secret, issuer and audience; backed by active-user check on every authenticated HTTP route.
- Refresh token: random 48-byte bearer token, hash stored in database, rotation and expiry of seven days; HTTP-only, SameSite Strict cookie. Secure cookies require HTTPS in production.
- Mutation requests with an Origin header must come from configured application origin or same origin. CORS only allows FRONTEND_ORIGIN.
- bcryptjs cost 12; Zod input schemas; Helmet and rate limiting. Frontend does not decide roles. Staff API is limited to admins and tour managers; moderation/user suspension is restricted to admins.
- Lobby discovery hides blocked or opted-out users. Connection requests are recipient-approved. Group conversation membership is created only after trip owner approves a join request. One blocked member makes the affected conversation unavailable to the blocker/blocked participant.
- No live locations, identity docs, payment credentials or public phone/email fields in traveler results.
- Account logout revokes the refresh token; already issued short-lived JWT can remain usable until expiry. Complete session-level immediate revocation, forgotten-password and verification workflows are launch requirements.
- Chat uses authorized HTTP POST with persisted messages and Socket.IO push; no delivery guarantee while offline, but the UI reloads history/polls every 15 seconds.
- Audit trail is intentionally minimal; production requires comprehensive immutable logs and privacy-safe monitoring.

## Scaling boundaries

Move toward targeted aggregation queries and indexes, queues for email/notifications, Redis-backed Socket.IO scaling, managed object storage for image uploads, centralized rate limits, event idempotency and observability as usage grows. Multi-instance socket broadcasting and shared in-memory rate limits are not implemented. No reason to split into microservices before measuring demand.
