# Pingwatch

Lightweight website and API uptime monitoring for developers and small teams.

Pingwatch checks endpoint availability, tracks response times, and surfaces downtime without the overhead of heavy observability suites.

## Features

- **Website & API Monitoring:** Check HTTP/HTTPS endpoints on a schedule to verify availability.
- **Response Time Tracking:** Measure latency across monitored URLs and APIs.
- **Downtime Detection:** Flag unreachable services and failing status codes quickly.
- **Simple Architecture:** Separate `client/` and `server/` directories for straightforward local development and deployment.

## Project Structure

```text
pingwatch/
├── client/      # Frontend web application
├── server/      # Backend monitoring API
├── .gitignore
└── README.md
```
Getting Started
Prerequisites

Node.js (v18+ recommended)
npm

1. Start the server
Bash

cd server
npm install
npm run dev

2. Start the client
In a second terminal:

Bash

cd client
npm install
npm run dev



Why Pingwatch
Most monitoring tools are built for large SRE teams and require complex setup just to watch a handful of endpoints. Pingwatch focuses on the essentials: knowing whether a service is up and how fast it responds.

Status
Actively under development. Additional monitoring checks, alerting options, and reporting features are planned.

Contributing
Issues and pull requests are welcome. If you spot a bug or want to propose a feature, open an issue describing what you'd like to change.

License
License will be added to the repository soon.

