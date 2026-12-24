# Realista

Realista is a real estate web application that connects property owners
directly with potential buyers and tenants.

Users can search for properties, explore listings on a map, publish
advertisements with photos, save favourites and communicate through
real-time chat.

Originally developed as a final project at Nuclio Digital School,
this repository continues the project with a focus on security,
maintainability, performance and a publicly accessible demo.

## Live Demo

Public deployment: pending (ALL-117).

The following demo account is intended exclusively for demonstration
and testing purposes:

- Email: `demo@realista.example`
- Password: `Demo1234`

Do not use personal information or real credentials in the demo.

## Features

- Property search and filtering.
- Property listings and detail pages.
- User registration and authentication.
- Property publishing with images.
- Favourites and personal listings.
- Real-time chat with Socket.IO.
- Interactive maps with Leaflet and OpenStreetMap.
- Address geocoding with Nominatim.

## Screenshots

The following screenshots show the original 2024 application.
Updated screenshots will be added after the demo improvements
have been integrated and deployed.

### Home page

![Realista home page](https://github.com/nds-fsd/idealista/assets/70909932/6716b6f7-148e-489c-b329-16688083b779)

### Login

![Realista login](https://github.com/nds-fsd/idealista/assets/70909932/26379e23-0078-4365-b548-442b6ae43ae3)

### Property listings

![Realista property listings](https://github.com/nds-fsd/idealista/assets/70909932/3c5fd82d-244c-43ec-95dc-2b5c046f9f33)

[Watch the original demonstration video](https://youtu.be/ZoCQC8MAHoA).

## Technology Stack

### Frontend

- React
- Vite
- React Router
- React Hook Form
- Axios
- Leaflet and OpenStreetMap
- Cloudinary
- Socket.IO Client

### Backend

- Node.js
- Express
- MongoDB and Mongoose
- JSON Web Tokens (JWT)
- Bcrypt
- Socket.IO
- Nominatim
- Mailgun (optional)

### Development Tools

- npm workspaces
- Turborepo
- Git and GitHub
- Docker
- Node.js test runner

## Local Development

These instructions target the integrated demo after the
ALL-111 to ALL-116 changes have been merged.

### Prerequisites

- Git
- Node.js 22
- npm
- A local MongoDB instance or an authorised MongoDB Atlas database

### 1. Clone the repository

```bash
git clone https://github.com/fgaletic/realista.git
cd realista
```

### 2. Install dependencies

```bash
npm ci
```

Once the dependency optimisation changes (ALL-115) have been merged,
the committed `package-lock.json` provides reproducible installations.

If working on an earlier revision without a lock file, use
`npm install` instead.

### 3. Configure environment variables

Create a local `.env` file using `.env.example` as a template.

On Windows PowerShell, for a fresh installation:

```powershell
Copy-Item .env.example .env
```

Do not overwrite an existing environment file.

Generate a private JWT secret locally:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Set the generated value in `JWT_SECRET` without sharing or committing it.

Separate templates are also available:

- `backend/.env.example`
- `frontend/.env.example`

### 4. Seed the demo database

Ensure MongoDB is running and `MONGO_URL` points to a dedicated
demo database. Stop the application before running the seed.

```bash
npx dotenv -e .env -- npm run seed --workspace=backend
```

This creates the demo user and 20 Barcelona property listings
in a fresh demo database.

Existing seed-managed listings are updated instead of deliberately
creating duplicates. Do not execute the seed against a production
database or a live application.

### 5. Start the application

From the repository root:

```bash
npm run dev
```

Alternatively, start each workspace in a separate terminal:

Backend:

```bash
npx dotenv -e .env -- npm run dev --workspace=backend
```

Frontend:

```bash
npx dotenv -e .env -- npm run dev --workspace=frontend
```

Local addresses:

- Frontend: http://localhost:3000
- Backend: http://localhost:3001

## Environment Variables

### Backend

| Variable | Description |
| --- | --- |
| PORT | Server port, 3001 for local development. |
| MONGO_URL | MongoDB connection string. |
| JWT_SECRET | Private token-signing secret. |
| JWT_EXPIRES_IN | Token expiration, default 1h. |
| MAILGUN_API_KEY | Optional email service credential. |
| MAILGUN_DOMAIN | Optional email service domain. |
| GEOCODING_ENABLED | Enables geocoding for property creation and relevant updates. |
| GEOCODING_ALLOW_EXACT_ADDRESS | Controls exact-address geocoding with a local provider. |
| NOMINATIM_URL | Nominatim service URL. |
| NOMINATIM_USER_AGENT | Application identification for geocoding requests. |

Geocoding is disabled by default in the environment templates.
Enable it explicitly when the geocoding service is configured
and property publishing needs to be tested.

Keep exact-address geocoding disabled for external providers.

### Frontend

| Variable | Description |
| --- | --- |
| REACT_APP_BACKEND_URL | Backend HTTP address. |
| WS_URL | Socket.IO server address. |
| REACT_APP_CLOUDINARY_CLOUD_NAME | Cloudinary cloud name. |
| REACT_APP_CLOUDINARY_UPLOAD_PRESET | Cloudinary upload preset. |

Frontend configuration is visible to the browser.
Never expose MongoDB credentials, JWT secrets, Mailgun credentials
or Cloudinary API secrets through frontend variables.

Google Maps configuration is legacy and is removed by ALL-114.

## Build and Tests

Build the frontend:

```bash
npm run build --workspace=frontend
```

Run the geocoding regression tests:

```bash
node --test backend/tests/geocoding-checks.cjs
```

Run the concurrency regression test with local MongoDB running
on port 27017:

```bash
node --test backend/tests/concurrency-checks.cjs
```

The concurrency test uses simulated geocoding and an isolated
temporary database.

## Database Model

![Original Realista data model](https://github.com/nds-fsd/idealista/assets/146576217/57cea54e-6a4f-4edb-bc03-dfb33f0eb314)

## Security

- Never commit `.env` files or private credentials.
- Use `.env.example` files to document configuration.
- Store production secrets in the hosting provider's environment settings.
- Revoke or rotate any previously exposed credentials.
- Use a dedicated demo database containing fictional data.

The revocation of previously exposed MongoDB and Google credentials
must be confirmed with the respective account owner.

## Project Credits

Realista was originally developed as a final project at
Nuclio Digital School.

Original repository:
[nds-fsd/idealista](https://github.com/nds-fsd/idealista).

**Filip Galetic** is an original project contributor, the owner
of this repository and the maintainer reviewing the demo improvements.

Credits and acknowledgements:

- [Xavi López (@xlopezmin)](https://github.com/xlopezmin)
- [Filip Galetic (@fgaletic)](https://github.com/fgaletic)
- [Harold Pozo (@haroldtpozo)](https://github.com/haroldtpozo)
- [Carla León (@clmirabent)](https://github.com/clmirabent)
- [@jmcano94](https://github.com/jmcano94)
- [@angelbt91](https://github.com/angelbt91)

## Deployment

The public demo deployment and final smoke tests are tracked
under ALL-117.

The live URL and updated screenshots will be added once
deployment has been verified.
