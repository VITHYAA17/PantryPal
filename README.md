# PantryPal

PantryPal is a small MERN pantry tracker that helps people see what they have and use food before it expires. Add an item with its category, quantity, best-by date, and an optional note; search and filter the list; and update or remove items as your pantry changes.

## Features

- Create, edit, and delete pantry items.
- Search by item name and filter by category.
- Filter by all items, items expiring within seven days, or expired items.
- See current pantry, expiring, and expired counts.
- Server-side validation, JSON API errors, and MongoDB persistence.
- Responsive interface with empty, loading, and error states.

## Technology and architecture

- **MongoDB + Mongoose:** persistent pantry-item documents and schema constraints.
- **Express 5 + Node.js:** REST API, validation, routing, and centralized error handling.
- **React 18 + Vite:** responsive single-page client.

The client (`client/`) calls the Express API (`server/`), which validates requests before reading or writing MongoDB. Item expiry classification is shared conceptually between the server filter and client display; both use a seven-day “expiring soon” window.

## Requirements

- Node.js 20.19 or newer and npm.
- MongoDB Community Server running locally, or a MongoDB connection URI.

## Setup and run

1. Install dependencies from the project root:

   ```sh
   npm install
   ```

2. Create `server/.env` from `server/.env.example` and set `MONGODB_URI` to your MongoDB connection string. The example uses a local database at `mongodb://127.0.0.1:27017/pantrypal`.

3. Start the API and Vite development server together:

   ```sh
   npm run dev
   ```

4. Open [http://localhost:5173](http://localhost:5173). The API runs at [http://localhost:5000](http://localhost:5000); its health endpoint is `/api/health`.

For a separately hosted API, set `VITE_API_URL` to its base URL (including `/api`) when building the client, and set `CLIENT_ORIGIN` on the server to the deployed client origin.

## API

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/health` | Service health |
| `GET` | `/api/items?search=&category=&status=` | List and filter items |
| `POST` | `/api/items` | Create an item |
| `PATCH` | `/api/items/:id` | Replace editable item fields |
| `DELETE` | `/api/items/:id` | Remove an item |

Item fields: `name`, `category`, `quantity`, `unit`, `expiryDate` (`YYYY-MM-DD`), and optional `notes`. Invalid inputs receive a `400` response with field-level details.

## Tests and build

```sh
npm test
npm run build
```

The server tests exercise validation, normalization, and expiry-date boundaries without requiring a live MongoDB instance. A live database is required to exercise the complete CRUD API and UI workflow.

## Demo

After starting the app, add an item such as “Oat milk” with a best-by date within the next week. Confirm that it appears in the list and “Expiring soon” filter, update its details, search by name, and remove it. The app’s illustrated dashboard and item cards serve as the visual walkthrough; no externally hosted demo or screenshot is included in this source-only workspace.

## AI development experience — CodeZero

CodeZero was used to explain the application's React form → Express API → MongoDB → UI data flow. Its explanation correctly identified the form submission handlers, API wrapper, Express routes, Mongoose model, and refresh after successful writes.

**Independent verification and correction:** I checked the explanation against `client/src/App.jsx`, `client/src/api.js`, `server/src/app.js`, `server/src/routes/items.js`, and `server/src/models/PantryItem.js`. The React form calls the API wrapper for create, update, and delete; successful writes reload the list. The API routes validate item data and call the Mongoose model for persistence. One distinction: although the server's `GET /api/items` route supports search/category/status query filters, the current React UI calls `api.listItems({})` and applies search, category, and status filtering to the fetched list in the browser. CodeZero described the server's available capability but did not distinguish it from the UI's current filtering path.

CodeZero was also asked to review item validation and expiry-date handling, identify concrete edge cases, and suggest focused tests without changing code.

**Independent verification and findings:** I checked its claims against the client form, API wrapper, Zod schema, Mongoose model, server status helper, and route handlers, then reran `npm test` (4 tests passed). The API validates real `YYYY-MM-DD` dates, while the Mongoose schema itself has no date validator; malformed dates written outside the API could therefore be stored and later misclassified. The client and server both calculate expiry boundaries using UTC date keys, and the server's `expiring` filter corresponds to the client's combined today/soon items. The client currently filters its already-fetched items locally, so the server filter and search-length limit are not used by that screen. Existing tests cover representative invalid input and the inclusive seven-day boundary; quantity/name/unit/notes boundaries, leap dates, regex escaping, and database-backed CRUD remain possible focused test cases.

**Correction to CodeZero's recommendation:** `formatDate` constructs a local-midnight date from the date-only value, which displays that same calendar day in the user's locale. Simply changing it to `T00:00:00Z` can instead display the previous day in time zones west of UTC. Any UTC-based display change must also explicitly format in UTC; a focused timezone test should protect the intended calendar date. No application code was changed as part of this review.

CodeZero was then asked to suggest focused API tests for validation/error paths that do not need a database. The test suite was expanded in `server/test/api.test.js` to cover malformed JSON, an empty item body with field-level errors, an unknown category, an overlong search query, and validation occurring before a database lookup.

**Independent verification and scope:** I reviewed the test file and ran `npm test`; all 9 tests passed. These cases exercise real HTTP requests against an ephemeral Express server and return before database operations. The PATCH test deliberately sends invalid item data with a syntactically valid ObjectId; it verifies validation ordering, **not** the 404 behavior for a valid item payload and a nonexistent database record. That not-found path still needs a MongoDB-backed test. No production application code was changed for this test activity.

CodeZero was also asked to review keyboard accessibility and small-screen usability, identify concrete issues first, and suggest focused fixes. Its review called out missing skip navigation and focus styles, unlabeled mobile filter buttons, small touch targets, decorative emoji announcements, reduced-motion support, narrow-screen layout, and incomplete modal keyboard handling.

**Independent verification and outcome:** I reviewed the actual changes in `client/src/App.jsx` and `client/src/styles.css`, ran `npm test` (9 passed) and `npm run build` (passed), and used the browser at 320px width to check there was no horizontal overflow and the mobile filter buttons retained accessible names. I opened the add-item dialog using the keyboard and verified focus moves into the form, Tab returns focus to the dialog if it is moved outside, Shift+Tab wraps within the dialog, Escape closes it, and focus returns to the invoking button.

That browser check exposed two issues not caught by the build: the JSX development server threw `React is not defined`, and the modal focus effect saved/restored focus incorrectly and initially focused the Close button instead of the form. I fixed the React import, made the dialog focus its first form input, capture the invoking element before opening, restore it on every close path (including successful submit), and pull outside focus back into the dialog. I also removed a CSS rule that suppressed the focus indicator on the skip link's main-content target. The API was not running during the browser smoke check, so its expected connection error appeared; database-backed flows were not part of this accessibility check.

CodeZero was then asked to re-audit the remaining small-screen accessibility issues and recommend focused fixes. The follow-up covered the skip-link focus ring, clear-search focus loss, modal background scrolling, mobile control sizes, badge positioning, and narrow-screen layout.

**Independent verification and outcome:** I checked the updated source, ran `npm test` (9 passed) and `npm run build` (passed), and used the browser at a 320px viewport. The navigation buttons, primary actions, search row, and category filter measured at least 44px high, and the document did not overflow horizontally. Clearing a non-empty search left the search input focused. Opening the dialog set body overflow to `hidden`; closing it with a dispatched Escape keydown removed the dialog and restored the prior overflow value. The browser's simulated physical Escape key press did not trigger consistently, so physical-keyboard Escape behavior still deserves a manual browser check. No item records were available in the running browser because the API/MongoDB service was offline, so item-card action dimensions and database-backed flows were not verified in this pass.

Five CodeZero activities are now documented. Any further activities and results will be added only if actually performed and independently checked.

## Known limitations

- Authentication, household sharing, and barcode scanning are out of scope.
- Expiry is date-based and does not account for time zones, opened-item shelf life, or food-specific safety guidance.
- CRUD API/database integration should also be exercised with a configured MongoDB instance before production use.
