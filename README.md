# Task Management System Backend

This project implements the backend system for a robust Task Management application, designed to support 100,000 users and 1,000,000 tasks efficiently. It allows users to create, manage, and track tasks, facilitating individual productivity and team collaboration, while also providing analytics for user activity.

## Table of Contents

- [Features](#features)
- [System Architecture](#system-architecture)
  - [Architectural Diagram](#architectural-diagram)
  - [Key Components & Reasoning](#key-components--reasoning)
  - [Why MongoDB?](#why-mongodb)
- [Requirements Addressed](#requirements-addressed)
- [API Endpoints (cURL Examples)](#api-endpoints-curl-examples)
- [Folder Structure](#folder-structure)
- [Setup & Running the Project](#setup--running-the-project)
- [Technologies Used](#technologies-used)
- [Future Enhancements](#future-enhancements)

## Features

The backend provides the following core functionalities:

-   **User Management:**
    -   User registration and login (JWT authentication).
    -   Retrieve user profiles, including teams they belong to.
-   **Team Management:**
    -   Create and manage teams (name, description).
    -   Add, remove, and update roles (owner, admin, member) for team members.
    -   Retrieve teams a user belongs to.
    -   Role-based access control for team operations.
-   **Task Management:**
    -   Create, retrieve (single & multiple), update, and delete tasks.
    -   **Flexible Task Assignment:** Tasks can be personal (assigned to self) or team-based (assigned to any member within a specified team).
    -   Filtering tasks by status, priority, due date, and associated team.
    -   Pagination for large task lists.
    -   Optimistic locking for concurrent task updates to prevent data conflicts.
-   **Comments:**
    -   Add comments to tasks.
    -   Retrieve all comments for a specific task.
    -   Update and delete own comments.
-   **Analytics:**
    -   Retrieve a summary of tasks for a specific user (total, pending, in-progress, completed, overdue).
    -   Leaderboard showing top users by completed tasks (cached for performance).

## System Architecture

The system is designed with a microservices-oriented approach to ensure scalability, resilience, and maintainability for the specified scale of users and tasks.

### Architectural Diagram
https://www.imghippo.com/i/vgQZ7496Dhk.png

### Key Components & Reasoning:

*   **API Gateway (Nginx/Kong):**
    *   **Purpose:** A single entry point for all client requests, routing to respective microservices. Handles load balancing, authentication, rate limiting, and SSL termination.
    *   **Reasoning:** Essential for security, managing traffic, and enabling seamless scaling of backend services.
*   **Node.js Microservices (User, Task, Analytics, Team, Comment):**
    *   **Purpose:** Decoupled services handling specific domains (User authentication/profile, Task CRUD, Analytics calculations, Team management, Comment handling).
    *   **Reasoning:** Node.js's non-blocking I/O is ideal for high-throughput network applications. Microservices allow independent development, deployment, and scaling, preventing bottlenecks in one service from impacting others.
*   **MongoDB Cluster (Replica Set + Sharding):**
    *   **Purpose:** Primary data store for user, task, team, and comment data.
    *   **Reasoning:** Chosen for its horizontal scalability via sharding (critical for 1M tasks/100k users), flexible document schema (adapts to evolving requirements), and support for ACID transactions.
*   **Redis Caching Layer:**
    *   **Purpose:** In-memory data store for caching frequently accessed data like leaderboard results and potentially other user-specific analytics.
    *   **Reasoning:** Provides extremely fast read operations, significantly reducing database load and improving API response times for common queries.
*   **Kafka Message Broker (Optional/Future):**
    *   **Purpose:** For asynchronous communication between services, especially for event streaming (e.g., task updates triggering analytics, notifications).
    *   **Reasoning:** Decouples services, ensures reliable data delivery, and enables real-time analytics by feeding events to other systems like Elasticsearch.
*   **Elasticsearch Cluster (Optional/Future):**
    *   **Purpose:** Specialized search and analytics engine for full-text search and complex, ad-hoc analytical queries across large datasets.
    *   **Reasoning:** Offloads heavy analytical processing from the primary database, providing faster and more flexible querying capabilities for deeper insights.

### Why MongoDB?

MongoDB was chosen as the primary database for this project due to its inherent strengths that align perfectly with the specified requirements:

1.  **Horizontal Scalability (Sharding):**
    *   **Critical for 100k users and 1M tasks.** MongoDB's native sharding automatically distributes data across multiple servers. This allows the system to scale out indefinitely, handling increasing data volumes and read/write throughput by simply adding more hardware. This is significantly simpler and more cost-effective to implement and manage at scale compared to sharding traditional SQL databases.
2.  **Flexible Schema (Document Model):**
    *   The document-oriented nature of MongoDB allows for a flexible schema. Users, tasks, teams, and comments fit naturally into JSON-like documents. This flexibility facilitates faster development and easier adaptation to evolving business requirements or future feature additions without the rigid schema migrations often required in relational databases.
3.  **Performance with Node.js:**
    *   Node.js (JavaScript) and MongoDB (BSON documents) share a natural data structure, minimizing "impedance mismatch" and simplifying data mapping, which accelerates development and improves developer experience.
    *   With appropriate indexing, MongoDB provides excellent read performance for fetching tasks based on `assigned_user_id`, `status`, `due_date`, and `team`.
4.  **ACID Transactions:**
    *   Modern MongoDB versions (4.0+) fully support multi-document ACID transactions within a replica set. This ensures data integrity and atomicity for operations that involve multiple documents, directly addressing the requirement for transaction integrity in task updates and creations.
5.  **Powerful Aggregation Framework:**
    *   MongoDB's aggregation pipeline is highly efficient for performing complex data processing and analytical queries, such as calculating user task summaries and generating the leaderboard.

While SQL databases offer strong schema enforcement and complex join capabilities, their primary challenge at the specified scale is horizontal scaling, which is a core strength of MongoDB. For this task management system, MongoDB's scalability, flexibility, and performance characteristics make it the superior choice.

## Requirements Addressed

The backend system addresses all the stated requirements:

*   **User Management:** Register, login, user profiles with `user_id`, `name`, `email`, `registration_date`. Users can also be part of multiple teams.
*   **Task Management:** Create, manage, track tasks with `task_id`, `title`, `description`, `assigned_user_id`, `status`, `priority`, `due_date`, `created_at`. Tasks can be personal or team-assigned. Filtering by status, priority, due date, and team.
*   **System Constraints:**
    *   Handles 100k users and 1M tasks efficiently through architectural design (microservices, MongoDB sharding, Redis).
    *   Fast leaderboard/analytics queries via Redis caching and MongoDB aggregation.
    *   Transaction integrity ensured by MongoDB's native transaction support and optimistic locking in the task update logic.
*   **Performance Considerations:** Implemented indexing, pagination, caching, and optimistic locking for concurrent updates.

## API Endpoints (cURL Examples)

For detailed cURL examples of all API endpoints and their expected responses (both success and error), demonstrating User, Team, Task (Personal & Team-based), and Comment functionalities, please refer to the [API Endpoints Documentation](API_ENDPOINTS.md).

## Folder Structure
src/
├── cache/ # Redis caching logic
│ └── leaderboardCache.js
├── config/ # Database and JWT configurations
│ ├── database.js
│ ├── jwt.js
│ └── redis.js
├── controllers/ # Handles incoming requests, interacts with services
│ ├── analyticsController.js
│ ├── commentController.js # NEW
│ ├── taskController.js
│ ├── teamController.js # NEW
│ └── userController.js
├── middleware/ # Authentication and authorization middleware
│ ├── auth.js
│ └── errorHandler.js
├── models/ # Mongoose schemas for data models
│ ├── Comment.js # NEW
│ ├── Task.js
│ ├── Team.js # NEW
│ └── User.js
├── routes/ # Defines API endpoints
│ ├── analyticsRoutes.js
│ ├── commentRoutes.js # NEW
│ ├── taskRoutes.js
│ ├── teamRoutes.js # NEW
│ └── userRoutes.js
├── services/ # Business logic, interacts with models
│ ├── analyticsService.js
│ ├── commentService.js # NEW
│ ├── taskService.js
│ ├── teamService.js # NEW
│ └── userService.js
├── utils/ # Utility functions (response, pagination)
│ ├── pagination.js
│ └── response.js
├── validators/ # Joi schemas for input validation
│ ├── commentValidator.js # NEW
│ ├── taskValidator.js
│ ├── teamValidator.js # NEW
│ └── userValidator.js
└── index.js # Main application entry point

## Setup & Running the Project

### Prerequisites

*   Node.js (v14 or higher recommended)
*   npm or yarn
*   MongoDB instance (local or cloud like Atlas)
*   Redis instance (local or cloud)

### Steps

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/JSimiPrincy/task_management_yayati.git
    cd task_management_yayati
    ```
2.  **Install dependencies:**
    ```bash
    npm install
    # or
    yarn install
    ```
3.  **Create `.env` file:**
    Create a `.env` file in the root directory and populate it with your environment variables.
    ```
    PORT=3000
    MONGO_URI=mongodb://localhost:27017/task_management_db
    JWT_SECRET=your_super_secret_jwt_key_here # **CHANGE THIS TO A STRONG, RANDOM STRING**
    JWT_EXPIRES_IN=1d
    REDIS_HOST=localhost
    REDIS_PORT=6379
    ```
    *Make sure to replace `your_super_secret_jwt_key_here` with a complex, random string.*
4.  **Run MongoDB and Redis:**
    Ensure your MongoDB and Redis instances are running and accessible at the URIs specified in your `.env` file. If using `docker-compose.yml`, you can simply run:
    ```bash
    docker-compose up -d
    ```
5.  **Start the server:**
    ```bash
    npm start
    # For development with hot-reloading (requires nodemon)
    # npm install -g nodemon # if you don't have it
    # npm run dev
    ```
    The server will start on the port specified in your `.env` file (default: 3000).

## Technologies Used

*   **Backend:** Node.js, Express.js
*   **Database:** MongoDB (via Mongoose ODM)
*   **Caching:** Redis (via ioredis)
*   **Authentication:** JSON Web Tokens (JWT), Bcrypt for password hashing
*   **Validation:** Joi
*   **Environment Management:** dotenv
*   **Development Utilities:** nodemon (for `npm run dev`)
*   **Containerization (Optional):** Docker, Docker Compose

## Future Enhancements

The project is designed to be extensible. Potential future enhancements include:

*   **Subtasks & Dependencies:** Implement hierarchical tasks and define relationships between tasks.
*   **Notifications:** Real-time (WebSockets) or email notifications for task updates, assignments, and due dates.
*   **File Attachments:** Integrate with cloud storage solutions (e.g., AWS S3) for attaching files to tasks.
*   **Advanced Search:** Utilize Elasticsearch for powerful full-text search capabilities across tasks.
*   **More Granular RBAC:** Implement a more flexible and granular role-based access control system beyond the current owner/admin/member for teams.
*   **Comprehensive Monitoring & Logging:** Integration with tools like Prometheus, Grafana, ELK stack.
*   **CI/CD Pipeline:** Automate testing and deployment workflows.
*   **API Rate Limiting & Throttling:** Implement robust protection against abuse at the API Gateway level.
*   **Audit Trails:** Keep a detailed log of all changes made to tasks and other entities.