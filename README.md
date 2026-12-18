# Assignment 1: Contacts API in pure Node.js

A small REST-style JSON API built with Node.js built-in modules only (`http`, `fs/promises`, `path`, `url`, `crypto`), without Express or any other framework. Data is stored in `data/contacts.json`.

| | |
|---|---|
| Full name | Abylay Opayev |
| Group | SE-2534 |
| Last digit of student ID | 8 |
| Variant | 8: Contacts, `/api/contacts` |

## How to install and run

Requires Node.js 22 or newer.

```bash
npm install      # nothing to download: the project has no dependencies
npm start        # node src/server.js
npm run dev      # node --watch src/server.js, restarts on file changes
```

The server listens on `process.env.PORT`, or on port 3000 if it is not set:

```bash
PORT=4000 npm start
```

## Resource: contact

| Field | Type | Rules |
|---|---|---|
| `name` | string | **required**, not empty |
| `email` | string | **required**, must contain `@` |
| `phone` | string | optional |
| `group` | string | optional, one of `family`, `friends`, `work` |
| `id` | string | set by the server, `crypto.randomUUID()` |
| `createdAt`, `updatedAt` | string | set by the server, ISO 8601 |

Fields not in this list are ignored and not saved. Values for `id`, `createdAt` and `updatedAt` sent by the client are ignored.

## Endpoints

| Method | Path | Action | Success | Errors |
|---|---|---|---|---|
| GET | `/` | API info | 200 | |
| GET | `/api/contacts` | List contacts, optional `?group=<value>` | 200 | |
| GET | `/api/contacts/:id` | Get one contact | 200 | 404 |
| POST | `/api/contacts` | Create a contact | 201 + `Location` | 400 |
| PUT | `/api/contacts/:id` | Replace a contact, all required fields | 200 | 400, 404 |
| PATCH | `/api/contacts/:id` | Update only the fields sent | 200 | 400, 404 |
| DELETE | `/api/contacts/:id` | Delete a contact | 204 | 404 |

An unknown path returns 404. A known path with an unsupported method returns 405 with an `Allow` header. An unexpected error returns 500 with a generic message.

### curl examples

```bash
# API info
curl http://localhost:3000/

# List all contacts / filter by group (case-insensitive exact match)
curl http://localhost:3000/api/contacts
curl "http://localhost:3000/api/contacts?group=work"

# Get one contact
curl http://localhost:3000/api/contacts/2abe2a96-88a5-4175-87e2-d83d4c2fc0da

# Create a contact
curl -i -X POST http://localhost:3000/api/contacts \
  -H "Content-Type: application/json" \
  -d '{"name":"Nurlan Abenov","email":"nurlan@mail.kz","phone":"+7 708 111 2233","group":"friends"}'

# Replace a contact
curl -X PUT http://localhost:3000/api/contacts/2abe2a96-88a5-4175-87e2-d83d4c2fc0da \
  -H "Content-Type: application/json" \
  -d '{"name":"Aigerim Nurlanovna","email":"aigerim@mail.kz","group":"family"}'

# Update only the phone
curl -X PATCH http://localhost:3000/api/contacts/2abe2a96-88a5-4175-87e2-d83d4c2fc0da \
  -H "Content-Type: application/json" \
  -d '{"phone":"+7 701 999 8877"}'

# Delete a contact
curl -i -X DELETE http://localhost:3000/api/contacts/2abe2a96-88a5-4175-87e2-d83d4c2fc0da
```

## Response format

Every response has the header `Content-Type: application/json; charset=utf-8`, except `204`, which has an empty body.

```json
{ "data": { "id": "...", "name": "...", "email": "...", "createdAt": "...", "updatedAt": "..." } }
{ "count": 2, "data": [ ... ] }
{ "error": { "status": 400, "message": "Validation failed", "details": ["name is required"] } }
```

`details` appears only for validation errors and lists every problem found.

## Project structure

```
assignment1-opayev/
├── src/
│   ├── server.js     # creates the server, request logger, top-level error handling
│   ├── router.js     # parses the URL, matches method + path (with :id) to a handler, 404/405
│   ├── handlers.js   # one function per endpoint
│   ├── storage.js    # readAll() / writeAll() / update() with fs/promises
│   ├── validate.js   # validation rules for contacts
│   └── utils.js      # sendJson(), sendError(), parseBody(), HttpError
├── data/contacts.json
├── postman/assignment1.postman_collection.json
├── package.json
└── README.md
```

## Postman

Import `postman/assignment1.postman_collection.json` (Collection v2.1). The `baseUrl` variable is `http://localhost:3000`. Run "Create contact" first: it saves the new id into the `contactId` variable for the other requests. The collection has a request for each of the 7 endpoints and 4 error cases: invalid JSON, validation error, record not found and unsupported method.
