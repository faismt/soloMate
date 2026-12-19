# SoloMate REST API v1

Base URL: http://localhost:4000/api/v1. OpenAPI document: /api/v1/openapi.json. In Angular development, same relative API path is proxied. Every successful JSON response is `{"success":true,"data":...}`; validation or authorization errors return `{"success":false,"message":"..."}`. Use bearer JWT for authenticated endpoints and cookies for refresh/logout.

Many list endpoints accept `?limit=30&offset=0`; these return data.items, data.total, data.limit and data.offset. Some small lists return arrays directly. All IDs are strings. Dates are YYYY-MM-DD. Prices are integer INR in this MVP, not paise; a future payment integration must convert exactly once and verify currency/amount.

## Authentication
| Method | Path | Access | Description |
|---|---|---|---|
| GET | /health | Public | API status, storage mode, demo mode |
| GET | /openapi.json | Public | Machine-readable OpenAPI |
| POST | /auth/register | Public | name,email,password,city,adult=true |
| POST | /auth/login | Public | email,password; returns access token and user |
| POST | /auth/refresh | Cookie | Rotates refresh token |
| POST | /auth/logout | Cookie | Revokes refresh session |
| GET | /auth/me | Auth | Own profile |
| PATCH | /profile | Auth | name,city,bio,interests[],languages[],travelStyle,discoverable |

## Travelers and plans
| Method | Path | Description |
|---|---|---|
| GET | /travelers?q= | Discover public profiles |
| GET | /plans?destination= | Open plans (own included) |
| POST | /plans | Create independent plan |
| PUT | /plans/:id | Owner updates plan |
| DELETE | /plans/:id | Owner closes plan |
| GET | /plans/:id/matches | Owner's compatible traveler candidates |
| POST | /plans/:id/join | Request membership |
| GET | /plans/:id/requests | Owner views join requests |
| PATCH | /plan-requests/:id | Owner accepts/rejects, capacity enforced |
| GET | /connections | Connection requests/accepted |
| POST | /connections | userId |
| PATCH | /connections/:id | Recipient accepts/rejects |
| POST | /block/:id | Block traveler |
| DELETE | /block/:id | Unblock |
| GET | /blocked | Own blocked IDs |
| POST | /reports | targetType=user/post/plan,targetId,reason |

Plan body example:
```json
{"title":"Munnar weekend","destination":"Munnar","startDate":"2030-01-15","endDate":"2030-01-17","budgetMin":2500,"budgetMax":4000,"interests":["trekking","nature"],"languages":["malayalam","english"],"style":"backpacking","description":"Small group outing","capacity":5}
```

## Communities and chat
| Method | Path | Description |
|---|---|---|
| GET | /communities | List active communities |
| POST | /communities | name,description,category |
| POST | /communities/:id/join | Join |
| DELETE | /communities/:id/join | Leave (owner cannot leave) |
| GET | /communities/:id/posts | Member-only posts |
| POST | /communities/:id/posts | body |
| DELETE | /posts/:id | Author, owner or admin hides post |
| GET | /conversations | Member's conversations |
| GET | /conversations/:id/messages | Member-only message history |
| POST | /conversations/:id/messages | text (max 2000 characters) |
| GET | /notifications | Personal notices |
| PATCH | /notifications/:id | Mark owned notice read |

Socket.IO: connect with auth={token:accessToken}; server verifies JWT/active account and joins user-scoped room. Listen to the message event. Send through authorized HTTP API. Reconnect with a current token; messages persist even if a client is offline.

## Tour company
| Method | Path | Access | Description |
|---|---|---|---|
| GET | /tours?q= | Public | Published packages and future open departures |
| POST | /leads | Public | name,email,message |
| POST | /bookings | Auth | departureId,seats,contactName,contactPhone,note |
| GET | /bookings | Auth | Own requests |
| PATCH | /bookings/:id/cancel | Auth | Own pending request cancellation |
| GET | /admin/dashboard | Staff | Counts and confirmed booking value |
| GET | /admin/bookings | Staff | Booking management |
| PATCH | /admin/bookings/:id | Staff | confirmed/rejected/cancelled |
| GET | /admin/tours | Staff | All tours/departures |
| POST | /admin/tours | Staff | Create tour |
| PUT | /admin/tours/:id | Staff | Update tour |
| POST | /admin/departures | Staff | tourId,startDate,endDate,price,capacity |
| PATCH | /admin/departures/:id | Staff | status: open/closed |
| GET | /admin/leads | Staff | Customer inquiries |
| PATCH | /admin/leads/:id | Staff | status: new/contacted/closed |
| GET | /admin/users | Admin | User records |
| PATCH | /admin/users/:id | Admin | active boolean; traveler only |
| GET | /admin/reports | Admin | Moderation queue |
| PATCH | /admin/reports/:id | Admin | status: resolved/dismissed; hidePost optional |

Tour body includes title, destination, description, duration, image (munnar/wayanad/gokarna/manali), itinerary[], included[], excluded[], active. Booking total and status are controlled by the server. No payment or refund is performed.

## Example cURL
```bash
curl http://localhost:4000/api/v1/health
curl -H "Content-Type: application/json" -d '{"email":"fais@solomate.demo","password":"SoloMateDemo123!"}' http://localhost:4000/api/v1/auth/login
curl -H "Authorization: Bearer YOUR_TOKEN" http://localhost:4000/api/v1/plans
```
