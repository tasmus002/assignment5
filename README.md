# Assignment #5 - Dockerize a Recipe Sharing Application

A full-stack recipe sharing application with React frontend and Node.js backend.

## Your Assignment
Your task is to containerize this application using Docker and Docker Compose. You'll need to create:
1. `frontend/Dockerfile` - To containerize the React app
2. `backend/Dockerfile` - To containerize the Node.js API
3. `docker-compose.yml` - To orchestrate both services

Once completed, users should be able to run the entire application with a single command: `docker-compose up`.

### Running with Docker Compose

From the project root, build and start both services:

```bash
docker compose up --build
```

Open the frontend at `http://localhost:3000`. The API is available at
`http://localhost:5000/api/recipes`. Recipe data is stored in a named volume and
is retained when the containers are stopped. Stop the services with `Ctrl+C`,
then run `docker compose down` to remove the containers.

Good luck! 🚀

## Local Development Setup

### Prerequisites
- Node.js 16 or higher
- npm

### Running the Application Locally

1. **Start the Backend:**
```bash
cd backend
npm install
npm start
```
Backend will run on `http://localhost:8080`. You can preview all recipes at `http://localhost:8080/api/recipes`.

2. **Start the Frontend (in a new terminal)**:
```bash
cd frontend
npm install
npm run dev
```
Frontend will run on `http://localhost:3000` (or the next available port).

3. **Test the Application**:
    - Visit the URL shown in your terminal (Usually `http://localhost:3000`)
    - You should see sample recipes loaded
    - Try adding a new recipe using the form
    - Refresh the page to verify data persistence
    - You can also see that it has been added in the backed by visiting or refreshing `http://localhost:8080/api/recipes`

## API Endpoints
- `GET /api/recipes` - Get all recipes
- `GET /api/recipes/:id` - Get single recipe
- `POST /api/recipes` - Create new recipe
- `DELETE /api/recipes/:id` - Delete recipe
- `GET /api/health` - Health check

## Cloud Run Backend Persistence

Cloud Run's local filesystem is temporary, so the deployed backend uses Cloud
SQL for persistent recipe storage. Before deploying, create a PostgreSQL
instance named `recipe-db` in `us-central1`, a database named `recipes`, and a
database user named `recipe_app`. Store that user's password in Secret Manager
as `recipe-db-password`. The deploy config runs the service as
`recipe-backend@<PROJECT_ID>.iam.gserviceaccount.com`; that Cloud Run runtime
account needs the Cloud SQL Client role and Secret Manager Secret Accessor
permission for the password secret.

The Cloud Build execution account also needs permission to deploy Cloud Run,
act as the runtime account, and update the service IAM policy for
`--allow-unauthenticated`. If the API should be public, the service must allow
`allUsers` the Cloud Run Invoker role. Enable the Cloud SQL Admin and Secret
Manager APIs for the project.

Deploy with:

```bash
gcloud builds submit --config cloudbuild-backend.yaml
```

The instance, database, user, and secret names can be changed in the
`substitutions` section of `cloudbuild-backend.yaml`. The backend still uses
SQLite for local development and Docker Compose. Recipes previously written to
a Cloud Run SQLite file are not recoverable from that temporary filesystem.

## Project Structure
```bash
recipe-app/
├── frontend/       # React application (Vite)
├── backend/        # Node.js/Express API
└── README.md       # This file
```