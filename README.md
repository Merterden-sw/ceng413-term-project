# CENG413 Term Project – ReqTrack

ReqTrack is a web-based requirements and test management application developed as part of the CENG413 Software Quality Standards course.

The project aims to help teams manage software requirements, organize development work, and track test execution results through a centralized platform.

## Technology Stack

### Frontend

- React
- Vite
- Tailwind CSS

### Backend

- Node.js
- Express.js
- PostgreSQL

### Testing and DevOps

- Jest
- Supertest
- Docker
- Docker Compose
- GitHub Actions
- Gitleaks
- Trivy

## Project Structure

```text
ceng413-term-project/
├── backend/
│   ├── src/
│   ├── migrations/
│   ├── Dockerfile
│   └── .dockerignore
├── frontend/
│   ├── src/
│   ├── Dockerfile
│   ├── nginx.conf
│   └── .dockerignore
├── docs/
├── .github/
│   └── workflows/
│       └── ci.yml
├── docker-compose.yml
└── README.md
```

## Prerequisites

To run the project locally, install:

- Docker Desktop
- Git

For development outside Docker:

- Node.js 22 or later
- npm

## Environment Configuration

Create a `.env` file in the project root directory.

Generate a secure PostgreSQL password:

```bash
openssl rand -hex 24
```

Add the generated password to `.env`:

```env
POSTGRES_PASSWORD=your_generated_password
```

Do not commit the `.env` file or expose database credentials.

## Running with Docker Compose

Build and start the application:

```bash
docker compose up --build -d
```

Check the running containers:

```bash
docker compose ps
```

The application services are:

| Service    | Description                       | Port            |
| ---------- | --------------------------------- | --------------- |
| Frontend   | React application served by Nginx | 8081            |
| Backend    | Express REST API                  | 8080 (internal) |
| PostgreSQL | Database service                  | 5432 (internal) |

Open the frontend:

```text
http://localhost:8081
```

## API and Health Checks

Check the projects API through the frontend Nginx reverse proxy:

```bash
curl -i http://localhost:8081/api/projects
```

Backend health endpoints:

- `/health/live` – Application liveness check.
- `/health` – Application and database health check.

The backend health endpoints are available inside the Docker network.

## Running Tests

### Backend

Install dependencies:

```bash
cd backend
npm ci
```

Run backend tests:

```bash
npm test
```

### Frontend

Install dependencies:

```bash
cd frontend
npm ci
```

Run lint:

```bash
npm run lint
```

Build the frontend:

```bash
npm run build
```

## Security

The project includes security-focused container and CI configurations.

### Non-root Containers

- The backend runs using the non-root `node` user.
- The frontend uses the `nginxinc/nginx-unprivileged` image and runs as a non-root user.
- Environment variables are used for database configuration.
- `.dockerignore` files exclude unnecessary files from Docker build contexts.

### Secret Scanning

Gitleaks is integrated into the GitHub Actions workflow to detect accidentally committed secrets.

### Container Vulnerability Scanning

Trivy is used to scan container images for vulnerabilities.

Example commands:

```bash
trivy image --scanners vuln --severity HIGH,CRITICAL ceng413-term-project-backend
```

```bash
trivy image --scanners vuln --severity HIGH,CRITICAL ceng413-term-project-frontend
```

## Docker Management

Stop the application:

```bash
docker compose down
```

Stop the application and remove the database volume:

```bash
docker compose down -v
```

**Warning:** The second command permanently removes the PostgreSQL data stored in the Compose volume.

View service logs:

```bash
docker compose logs -f
```

View backend logs only:

```bash
docker compose logs -f backend
```

## CI/CD

GitHub Actions is configured to run:

- Gitleaks secret scanning.
- Backend automated tests.
- Frontend linting.
- Frontend production build.

Workflow configuration:

```text
.github/workflows/ci.yml
```

## Contributors

This project is developed collaboratively by the CENG413 term project team.

## Deployment

ReqTrack is deployed on VibeHub using separate frontend and backend services.

- **Frontend:** React application served by Nginx.
- **Backend:** Node.js and Express REST API.
- **Database:** PostgreSQL managed through the VibeHub environment.
- **Reverse Proxy:** Nginx forwards `/api/*` requests to the backend service.
- **Health Checks:** The frontend and backend services use configured health-check endpoints.

## Live Demo

The application is available at:

https://ceng413-220218033-reqtrack.okan-uni.atptech.services

## Contributors

Developed collaboratively by the CENG413 Software Quality Standards project team:

- **Sueda Yaşar:** Frontend development.
- **Mert Erden:** Backend development and database.
- **Rubina:** Backend business logic and testing.
- **Zeynep:** Frontend test management and UI.
- **Sudenur Yanık:** DevOps, security, CI/CD and quality assurance.

## License

This project was developed for academic purposes as part of the CENG413 Software Quality Standards course.
