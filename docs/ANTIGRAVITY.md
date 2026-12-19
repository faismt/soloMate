# Open and continue SoloMate in Antigravity

1. Extract the ZIP, open the SoloMate folder in Google Antigravity, and start with README.md.
2. Run npm ci, npm test, npm run build, npm run dev. Check http://localhost:4200.
3. Use the project itself, not an instruction to regenerate the entire app. Keep tests passing and retain the API contract.
4. Work on one module at a time. Use a new Git repository, commit the working baseline, and never commit environment secrets or real customer data.

## Copy/paste this prompt into Antigravity

You are a senior MEAN-stack development and travel-platform engineer. Inspect this existing SoloMate repository completely before editing. Read README.md, docs/ARCHITECTURE.md, docs/API.md and docs/BUSINESS-LAUNCH.md. Preserve the working Angular 20 UI, Node/Express modules, Mongoose models, local demo mode and automated tests. Run all tests and the frontend build first. Identify any issues with the current implementation and create a prioritized incremental implementation plan rather than rebuilding.

The business is a Kerala-based, community-driven travel startup with Instagram customer acquisition, a physical local office, travel buddy matching, independent user trips, travel communities, connected messaging, official tours, booking requests and office management. Keep community and independently organized traveler plans separate from official company-operated tours. Protect personal data and ensure explicit consent. Do not expose exact user locations.

Next milestones: real MongoDB integration verification, real account verification and password reset, robust production sessions and abuse prevention, scalable indexed queries, customer account deletion/privacy workflow, secure storage for image uploads, notification provider integration, professional admin operations and tests. Add Razorpay only in sandbox mode using environment secrets; implement verified webhook signatures, unique idempotent orders, atomic reservation expiry, payment and refund state transitions. No live payment until approved.

For every module: create a clear design, validate request bodies, enforce server-side permissions and status transitions, add tests for success/failure and race conditions, document APIs, update the existing UI, run tests and build again, and summarize exactly what changed. Do not claim a test passed unless you ran it. Ask before publishing publicly or connecting real third-party credentials. Do not delete working features or recreate the app from scratch.

Start by reporting the current repository architecture, passing/failing tests, and most important next production-readiness task.
