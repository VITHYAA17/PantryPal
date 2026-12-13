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

## AI development experience — Code0

Code0 is installed in the local VS Code environment, but its chat/assist commands were not accessible to this development session. No Code0-assisted actions are claimed here. To complete this part of the assessment, use Code0 locally for 3–5 of the activities below, then replace this note with the actual prompts, assistance received, independent checks, and outcomes:

1. Ask Code0 to explain the client → API → MongoDB data flow; independently verify its explanation against `client/src/api.js`, `server/src/routes/items.js`, and `server/src/models/PantryItem.js`.
2. Ask Code0 to review item validation and expiry-date boundary behavior; run `npm test` and verify the seven-day boundary and invalid-date cases.
3. Ask Code0 to help implement or review the pantry item form and CRUD flows; manually create, edit, search, filter, and delete an item in the running app.
4. Ask Code0 to inspect API error handling; verify malformed JSON, invalid fields, unknown IDs, and a disconnected API produce useful responses.
5. Ask Code0 to suggest a refactor or accessibility improvement; inspect the diff, run `npm run build`, and verify the affected interaction using keyboard navigation and a browser.

## Known limitations

- Authentication, household sharing, and barcode scanning are out of scope.
- Expiry is date-based and does not account for time zones, opened-item shelf life, or food-specific safety guidance.
- CRUD API/database integration should also be exercised with a configured MongoDB instance before production use.
