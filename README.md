# HustleHub+ - System Architecture & Security Documentation

## POE Part 3 : Youtube Demo Video Link: https://youtu.be/-grNBbAp61o?si=ioWkxXEVQXM7jKsK

## Architecture Diagram

<img width="2891" height="4475" alt="Architecture diagram" src="https://github.com/user-attachments/assets/f87e7f50-41e2-4cb6-86b7-f9bd8b57856b" />

---

## 1. Architecture Explanation

The system follows a classic **MERN** (MongoDB, Express.js, React, Node.js) architecture pattern, adapted for the foundational part of this project. This architecture provides a scalable and maintainable foundation for modern web applications (Mozilla Developer Network, 2024).

### Client (Browser/React.js)

This is the frontend application (to be built in Part 2). In this part, it is represented by API testing tools like Postman or cURL. It sends HTTP requests (e.g., `POST /api/auth/register`, `POST /api/auth/login`) to the backend server. The client-side architecture follows the principles of single-page application (SPA) design, enabling efficient user interactions (React, 2024).

### Reverse Proxy (Nginx - Optional but Recommended)

In a production-like setup, a reverse proxy sits between the client and the backend (Nginx, 2024). Its primary role here is to **terminate SSL/TLS**, handling the HTTPS encryption/decryption. This offloads the computationally expensive encryption work from the Node.js application server and provides a single point for SSL management and load balancing (Nginx, 2024; Internet Engineering Task Force, 2024).

For local development, we can run the Node.js server with HTTPS directly, but the diagram illustrates the best practice.

### Backend API (Node.js + Express)

This is the core of the system. It is a **stateless REST API** responsible for handling all business logic and data processing (Node.js, 2024; Microsoft, 2023). The stateless design ensures scalability and simplifies horizontal scaling across multiple server instances (GeeksforGeeks, 2024).

#### Services

The logic is separated into distinct services for modularity and maintainability (IBM, 2023).

* **Auth Service:** Handles user registration (hashing passwords) and login (verifying credentials and generating JWTs) (OWASP, 2023).
* **User Service:** Manages user data retrieval and updates (basic CRUD operations) (Microsoft, 2023).
* **JWT Service:** Responsible for the creation, signing, and verification of JSON Web Tokens. This is used by middleware to protect routes (Auth0, 2024).

#### Middleware Stack

This is a pipeline of functions that process requests before they reach the route handlers. It is crucial for security and reliability (Node.js, 2024).

* **Helmet.js:** Automatically sets a variety of HTTP headers to protect against well-known web vulnerabilities (e.g., XSS, clickjacking, MIME-sniffing) (Helmet.js, 2024; OWASP, 2023).
* **CORS (Cross-Origin Resource Sharing):** Configured to allow only specific, trusted frontend origins to access the API, preventing unauthorized cross-site requests (Mozilla Developer Network, 2024).
* **Rate Limiter:** Prevents brute-force attacks on endpoints like login and registration by limiting the number of requests from a single IP address over a defined period (e.g., 100 requests per 15 minutes) (OWASP, 2023; Cloudflare, 2024).
* **Input Validator:** Uses a schema-based validation library to parse and validate all incoming request bodies (e.g., email format, password strength, required fields). Invalid requests are rejected early (NPM, 2024).
* **Error Handling Middleware:** A centralized error handler that catches all errors thrown during request processing. It ensures that the client receives a standardized, safe error response without revealing sensitive internal details like stack traces or file paths (OWASP, 2023).
* **Data Layer:** An abstraction for data access. For Part 1, this interacts directly with an in-memory data structure or a JSON file, simulating a database (Oracle, 2024).

### Data Storage (In-Memory/File-based)

For this foundational stage, a full database is not implemented. User data is stored in a simple JavaScript `Map` object (in-memory) or a `users.json` file on the disk (Node.js, 2024).

This is a temporary solution to demonstrate the system's functionality before a persistent database is integrated in later parts (MongoDB, 2024; Oracle, 2024).

---

## 2. Request Flow & Token Usage

A typical request flow for logging in and accessing a protected route is detailed below.

### 2.1 User Registration (Public Endpoint - `/api/auth/register`)

| Step           | Description                                                                                                                                                                                                                                                                                                                    |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Client**     | Sends a `POST` request with `username`, `email`, and `password` in the body (Mozilla Developer Network, 2024).                                                                                                                                                                                                                 |
| **API**        | The request passes through the global middleware (Helmet, CORS, Rate Limiter) (Helmet.js, 2024).                                                                                                                                                                                                                               |
| **Validation** | The Input Validator checks the payload against a strict schema. If invalid, a `400 Bad Request` is returned immediately (NPM, 2024).                                                                                                                                                                                           |
| **Processing** | 1. The Auth Service checks if a user with the same username or email already exists (OWASP, 2023).<br>2. Using a strong hashing algorithm, it generates a unique salt and hashes the password (NIST, 2024).<br>3. The new user object `{username, email, hashedPassword}` is saved to the in-memory store/file (Oracle, 2024). |
| **Response**   | A `201 Created` status is returned. **No sensitive data is sent back** (Mozilla Developer Network, 2024; OWASP, 2023).                                                                                                                                                                                                         |

### 2.2 User Login (Public Endpoint - `/api/auth/login`)

| Step           | Description                                                                                                                                                                                                                                                                                                                                                     |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Client**     | Sends a `POST` request with `username` and `password` (Mozilla Developer Network, 2024).                                                                                                                                                                                                                                                                        |
| **Validation** | Input is validated again (NPM, 2024).                                                                                                                                                                                                                                                                                                                           |
| **Processing** | 1. The Auth Service retrieves the user by username (OWASP, 2023).<br>2. It verifies the provided password against the stored hash.<br>3. If successful, the JWT Service creates a token. The token's payload includes a user identifier and an expiration time. The token is signed with a secret key (stored securely in environment variables) (Auth0, 2024). |
| **Response**   | The server sends a successful `200 OK` response with a JSON object containing the JWT (Mozilla Developer Network, 2024).                                                                                                                                                                                                                                        |

### 2.3 Accessing a Protected Route (e.g., `/api/profile`)

| Step               | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Client**         | The frontend application must include the JWT in the `Authorization` header of the request: `Authorization: Bearer <JWT>` (Postman, 2024).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **API Middleware** | 1. The request passes through the standard global middleware (Node.js, 2024).<br>2. It then reaches the custom **`authenticateJWT` Middleware**. This middleware (Auth0, 2024):<br><br>- Extracts the token from the `Authorization` header.<br>- Verifies the token's signature using the secret key.<br>- Checks the token's expiration (`exp` claim).<br>- If valid, it decodes the payload and attaches the user information to the request object, allowing the route handler to know *who* is making the request.<br>- If the token is missing, invalid, or expired, the middleware returns a `401 Unauthorized` error, and the request is terminated. |
| **Processing**     | The route handler uses `req.user` to look up and return the profile data for the authenticated user (OWASP, 2023).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| **Response**       | A `200 OK` with the requested data is sent (Mozilla Developer Network, 2024).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

---

## 3. Validation Approach

All user input is treated as **untrusted** and must be validated before any business logic is executed (OWASP, 2023; NIST, 2024). We implement a **"fail-fast"** approach (Oracle, 2024).

### Library

We will use a schema-based validation library to define schemas (NPM, 2024). This approach is preferred for its declarative and powerful syntax.

### Implementation

* A validation middleware is created for each route (Node.js, 2024).
* Before the main route handler executes, the validation middleware runs (OWASP, 2023).

### Example Validation Schema for Registration

```javascript
const userSchema = {
    username: {
        type: 'string',
        alphanum: true,
        min: 3,
        max: 30,
        required: true
    },
    email: {
        type: 'string',
        email: true,
        required: true
    },
    password: {
        type: 'string',
        min: 8,
        required: true
    }
};
```

The password schema above ensures a minimum strength (e.g., at least 8 characters), aligning with NIST guidelines (NIST, 2024).

While optional, we can implement a more robust rule (e.g., requiring a number and special character) to enforce better security.

### Handling Invalid Input

If the request body fails the validation, the middleware immediately throws a validation error.

This is caught by the global error handler, which sends a `400 Bad Request` response with a specific message detailing which fields failed validation (Node.js, 2024).

### Example Error Response

```json
{
    "error": "Validation failed",
    "details": [
        "password must be at least 8 characters long"
    ]
}
```

---

## 4. Security Rationale: Why Each Decision Was Made

Security is the cornerstone of this system (OWASP, 2023; NIST, 2024). Each design decision is made with a specific security goal in mind.

| Security Feature              | Implementation                                                                                                                             | Rationale                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Password Security**         | Strong hashing with a unique salt (NIST, 2024).                                                                                            | Passwords must never be stored in plain text. Hashing with a salt protects against rainbow table and brute-force attacks. The NIST Digital Identity Guidelines provide specific password strength requirements (NIST, 2024).                                                                                                                                                                        |
| **Session Management**        | Stateless Authentication using JWT (Auth0, 2024).                                                                                          | JWTs are ideal for scaling and stateless architectures (GeeksforGeeks, 2024). The server does not need to store session data, which simplifies the system and makes it horizontally scalable. The token is cryptographically signed, ensuring the server can trust the information it contains.                                                                                                     |
| **Protecting Routes & JWTs**  | Bearer token validation on all protected routes, with a short token expiration (`exp` claim) (Auth0, 2024; OWASP, 2023).                   | Protects sensitive endpoints from unauthorized access (OWASP, 2023). The short expiration time limits the window of opportunity for an attacker who might have stolen a token (reducing the risk of session hijacking) (NIST, 2024).                                                                                                                                                                |
| **Transport Security**        | HTTPS/TLS via locally configured SSL certificate (and a Reverse Proxy in production) (Internet Engineering Task Force, 2024; Nginx, 2024). | Encrypts all traffic between the client and the server (Internet Engineering Task Force, 2024). This is non-negotiable and prevents "Man-in-the-Middle" (MITM) attacks, ensuring that sensitive data like passwords and JWTs are not transmitted in clear text over the network (NIST, 2024; OWASP, 2023).                                                                                          |
| **Input Validation**          | Strict, schema-based validation (NPM, 2024; OWASP, 2023).                                                                                  | This is the first line of defense against many injection attacks. By defining a strict schema, we reject any malformed data before it can be processed by the application logic. This also prevents denial-of-service (DoS) attacks caused by processing oversized or malformed payloads (OWASP, 2023).                                                                                             |
| **Controlled Error Handling** | Centralized Error Handler that sanitizes all error responses (Node.js, 2024; OWASP, 2023).                                                 | Exposing internal server details (stack traces, file paths, database structure) in error responses is a massive security risk (OWASP, 2023). It provides attackers with valuable reconnaissance information. By controlling the error output, we give the client only the information they need to correct their request, while all internal errors are logged to a secure server log (NIST, 2024). |
| **Security Headers**          | Helmet.js middleware (Helmet.js, 2024; OWASP, 2023).                                                                                       | This is a "security blanket" that helps protect against several well-known web vulnerabilities by setting standard HTTP headers (Helmet.js, 2024). For example, it sets `X-Frame-Options` to prevent clickjacking and `X-XSS-Protection` to mitigate cross-site scripting (XSS) attacks (OWASP, 2023; Mozilla Developer Network, 2024).                                                             |
| **Brute-Force Protection**    | Rate Limiting on authentication endpoints (Cloudflare, 2024; OWASP, 2023).                                                                 | Login and registration endpoints are prime targets for brute-force password guessing attacks (OWASP, 2023; NIST, 2024). Rate limiting restricts the number of attempts an attacker can make from a single IP address, significantly reducing the viability of such an attack (Cloudflare, 2024; OWASP, 2023).
|

---

## Screenshots of API validation responses

Register
<img width="975" height="522" alt="image" src="https://github.com/user-attachments/assets/551d0aca-63fd-44da-9148-b676a00f4e90" />

Missing fields
<img width="975" height="383" alt="image" src="https://github.com/user-attachments/assets/87df77ad-b1d4-45e7-9ece-3d734ce42a7d" />

Invalid email address
<img width="975" height="516" alt="image" src="https://github.com/user-attachments/assets/d784b775-ef7f-4bc8-8873-31fc7c140978" />

Invalid/short password
<img width="942" height="507" alt="image" src="https://github.com/user-attachments/assets/55141a41-ccc7-440b-8041-c0d584197a7b" />

Duplicate email address
<img width="863" height="515" alt="image" src="https://github.com/user-attachments/assets/df534459-3083-4271-9ab2-f309dbb6ee57" />

Testing Login
<img width="975" height="517" alt="image" src="https://github.com/user-attachments/assets/144cd6ac-04f0-4a4c-b9cc-432ef0ca36f6" />

Wrong password
<img width="975" height="519" alt="image" src="https://github.com/user-attachments/assets/7dd6e2c6-1047-4543-bf67-107db35f6217" />

Missing password
<img width="975" height="514" alt="image" src="https://github.com/user-attachments/assets/3fbd8c78-d036-46f2-a7f5-85cb322380ef" />

Testing protected route(without token):
<img width="975" height="511" alt="image" src="https://github.com/user-attachments/assets/343359c8-5a65-4ccb-984c-e798f9170220" />

With invalid token:
<img width="975" height="517" alt="image" src="https://github.com/user-attachments/assets/9e0357b8-beb1-43eb-a25b-b1f83bfb04ed" />

With valid token:
<img width="975" height="513" alt="image" src="https://github.com/user-attachments/assets/09342610-c11b-4adc-9242-835b120e32f5" />

## Postman Collection Screenshots

Collection Variables pre https setup
<img width="940" height="573" alt="image" src="https://github.com/user-attachments/assets/76a49542-409a-48f5-815d-886b7377fe76" />

Registration success
<img width="940" height="567" alt="image" src="https://github.com/user-attachments/assets/a19358d8-5a82-4982-b16c-2f49e09089ee" />

Login success
<img width="940" height="575" alt="image" src="https://github.com/user-attachments/assets/bb68bda3-057f-4a85-ac77-d64a393d96f2" />


Login success test scripts
<img width="940" height="548" alt="image" src="https://github.com/user-attachments/assets/73693c92-ed05-43f3-824f-d4f7159bccbc" />


Login Success pass
<img width="940" height="543" alt="image" src="https://github.com/user-attachments/assets/aa50301c-37ec-45e6-8e56-09d7bcb74cd9" />

Login Password Wrong
<img width="940" height="544" alt="image" src="https://github.com/user-attachments/assets/c360f096-a38f-42ac-8795-e659c66bc33d" />
<img width="940" height="540" alt="image" src="https://github.com/user-attachments/assets/5692ff24-de3d-4268-bfe3-374d0d96e00e" />

Profile No Token
<img width="940" height="527" alt="image" src="https://github.com/user-attachments/assets/9cb0ee3f-c181-4525-8c78-c0c0e51d3a70" />

Profile Token Invalid
<img width="940" height="504" alt="image" src="https://github.com/user-attachments/assets/6484f1f8-0cbe-41f2-8567-03005ae981e0" />

Register Missing Email
<img width="940" height="535" alt="image" src="https://github.com/user-attachments/assets/5fe307fc-94b3-40dc-9dc9-938086363137" />

Register Invalid Email
<img width="940" height="537" alt="image" src="https://github.com/user-attachments/assets/92fc73e4-9a6e-43c9-9d1e-607e51e68934" />

Register Missing Pasword
<img width="940" height="516" alt="image" src="https://github.com/user-attachments/assets/e388bc59-b3f2-4a7e-a456-84e2cd0c67d9" />

Register Weak Password
<img width="940" height="521" alt="image" src="https://github.com/user-attachments/assets/7f08c928-af63-4ded-89ca-8775c0bbb043" />

Register Missing Full Name
<img width="940" height="539" alt="image" src="https://github.com/user-attachments/assets/344d16a8-003d-437e-ae57-9f12b577ab9b" />

Register Duplicate Email
<img width="940" height="488" alt="image" src="https://github.com/user-attachments/assets/eed38f1c-184f-467a-a1d2-9a2dba785505" />

Login - Non-existent User
<img width="940" height="479" alt="image" src="https://github.com/user-attachments/assets/9e33cb9d-7627-4790-ae08-cabafbb11b4d" />

Login - Missing Email
<img width="940" height="525" alt="image" src="https://github.com/user-attachments/assets/d6f12d15-a313-4edb-9007-cd30c4f8697d" />

Login - Missing Password
<img width="940" height="510" alt="image" src="https://github.com/user-attachments/assets/70d2f8a8-7fa5-4898-adb2-e8a74356cc01" />

Profile – Success
<img width="940" height="512" alt="image" src="https://github.com/user-attachments/assets/72af4dd7-ce3f-4b69-a27a-179d1f0350d0" />

HTTPS/SSL Setup
<img width="940" height="412" alt="image" src="https://github.com/user-attachments/assets/6c6786c8-6553-4263-a507-6be4647d7ba5" />

<img width="803" height="641" alt="image" src="https://github.com/user-attachments/assets/73887ff7-ea59-4997-a1ec-223945f763af" />


## Part 2 - Authentication & Security Implementation

The Part 2 implementation extends the original HustleHub authentication system with additional authorization, security controls, and automated security testing.

### Authentication

HustleHub uses JSON Web Tokens (JWT) for stateless authentication. After successful registration or login, the API generates a signed JWT containing the user's ID and role.

Protected routes require the token to be supplied using the Bearer authentication scheme:

`Authorization: Bearer <token>`

The authentication middleware verifies the token signature, expiration, issuer, and audience before allowing access to protected resources. Missing, malformed, invalid, and expired tokens return `401 Unauthorized`.

### Role-Based Access Control

Role-Based Access Control (RBAC) is implemented using authorization middleware.

The supported user roles are:

- `client`
- `freelancer`

After JWT authentication, the authorization middleware checks the authenticated user's role before allowing access to role-restricted resources. Authenticated users without the required role receive `403 Forbidden`.

### Password Security

Passwords are hashed using bcrypt before being stored in MongoDB. Plaintext passwords are never stored in the database.

During login, the submitted password is compared with the stored bcrypt hash. Invalid credentials return a generic `401 Unauthorized` response without revealing whether the email address or password was incorrect.

### Input Validation and Sanitization

Authentication requests are validated using `express-validator`.

Registration validation includes:

- Required full name
- Valid email address
- Minimum password length of 8 characters
- At least one uppercase letter
- At least one number
- Valid client or freelancer role

Invalid requests return `422 Unprocessable Entity`.

Additional sanitization removes MongoDB operator keys and dotted keys from user-controlled input to reduce the risk of NoSQL injection attacks.

### Brute-Force and Request Protection

Authentication endpoints use a dedicated rate limiter allowing a maximum of 10 failed authentication attempts within a 15-minute window. Successful requests are excluded from the failed-attempt count.

A separate global rate limiter protects the API from excessive requests.

Additional API protections include:

- Helmet security headers
- CORS configuration
- HTTP Parameter Pollution protection using HPP
- HTTPS/TLS
- 10 KB JSON request-body limit
- Centralized error handling

### Automated Security Testing

Jest and Supertest are used for automated API and middleware testing.

The automated test suite verifies:

- API health endpoint
- Missing JWT rejection
- Malformed authorization header rejection
- Invalid JWT rejection
- Expired JWT rejection
- Valid JWT authentication
- JWT issuer and audience verification
- Freelancer role authorization
- Client role rejection
- Unauthenticated role-restricted access
- Registration input validation
- Password-strength validation
- Email validation
- Role validation
- Authentication rate limiting

Run the automated tests with:

```bash
npm test
```

---

## Part 2 - Booking and Simulated Transaction Implementation (Member 3)

The Part 2 application extends HustleHub+ with booking management and simulated transactions. Clients can request freelance services, while freelancers can manage the bookings they receive. Transactions are **simulated**; the application does not process real payments.

### Booking Features

- Clients can create bookings for available gigs.
- Authenticated clients and freelancers can view their own bookings.
- Freelancers can confirm pending bookings and mark confirmed bookings as completed.
- Clients can cancel pending bookings, which triggers the corresponding simulated refund.
- Booking actions are protected using JWT authentication and role-based authorization.

**Booking lifecycle:** `pending` → `confirmed` → `completed`, or `pending` → `cancelled`.

### Booking API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/bookings` | Create a booking for a gig |
| `GET` | `/api/bookings/my` | Retrieve bookings associated with the logged-in user |
| `PATCH` | `/api/bookings/:id/status` | Confirm, complete, or cancel a booking as permitted by the user's role |

### Simulated Transaction Features

- A simulated transaction is recorded when a booking is created.
- Clients and freelancers can view transactions associated with their bookings.
- Cancelling a pending booking records a simulated refund.
- Freelancers can view a summary of non-refunded income and refunded transaction totals.
- Client accounts cannot access the freelancer income endpoint (`403 Forbidden`).

### Transaction API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/transactions/my` | Retrieve the logged-in user's transactions |
| `GET` | `/api/transactions/income` | Retrieve simulated income figures for a freelancer |

### Frontend Integration

The React frontend includes booking actions on gig details, a **My Bookings** page, a **My Transactions** page, and a **Freelancer Income** view. The interface displays available actions according to the authenticated user's role and the booking status.

### Automated Testing and Results

The booking and transaction implementation was checked using automated backend and frontend tests, manual full-stack testing, and a Postman collection executed with Newman. The successful local Newman run on **12 October 2026** recorded:

| Test metric | Result |
| --- | ---: |
| API requests | 20 passed, 0 failed |
| Test assertions | 35 passed, 0 failed |
| Total run time | Approximately 2.6 seconds |

The Postman collection includes **Auth (2)**, **Gigs (7)**, **Bookings (6)**, **Transactions (4)**, and **Cleanup (1)** requests. It tests successful booking creation, confirmation, completion and cancellation, transaction history, income/refund totals, and a client's forbidden access to freelancer income.

**Run Newman** from the repository root, with the local backend running over HTTPS and MongoDB configured for transactions:

```bash
NODE_EXTRA_CA_CERTS="$(pwd)/cert/server.crt" npx newman run postman/HustleHub.postman_collection.json
```

Use a **local development database** because these tests create and modify records. Provide a valid local HTTPS certificate; do not commit private keys or authentication tokens.

**Testing resources:**

- [Booking and transaction testing documentation](docs/booking-transactions-testing.md)
- [Postman collection](postman/HustleHub.postman_collection.json)
- [Collection update script](postman/addBookingTransactionTests.js)

---


## POE: DevSecOps, Monitoring and Finalisation
## MEMBER 2 (CI/CD Pipeline & Static Analysis):

## CI/CD Pipeline
### Overview:

The HustleHub application uses GitHub Actions to automate testing, production builds, static security analysis, and dependency vulnerability checks.

The workflow is configured in `.github/workflows/ci.yml` and executes automatically on:

- Pushes to `main` and `feature/ci-cd-static-analysis`
- Pull requests targeting `main`
- Manual execution using GitHub Actions

The existing GitHub Classroom `autograde.yaml` workflow is retained separately.


### Automated CI/CD Jobs

| Job                                | Purpose                                                                                                    | Tools                         |
|------------------------------------|------------------------------------------------------------------------------------------------------------|-------------------------------|
| Backend Tests                      | Install dependencies, validate JavaScript syntax, and execute backend tests                                | Node.js 22, Jest              |
| Frontend Tests and Build           | Execute frontend tests and generate a production build                                                     | React, Vitest, Vite           |
| Semgrep Static Security Analysis   | Identify potentially insecure coding patterns and CI configuration issues                                  | Semgrep, OWASP security rules |
| Backend Dependency Security Audit  | Check production backend packages for known vulnerabilities                                                | npm audit                     |
| Frontend Dependency Security Audit | Check production frontend packages for known vulnerabilities                                               | npm audit                     |

Both dependency security jobs execute `npm audit --omit=dev --audit-level=low`, causing the job to fail if vulnerabilities of low severity or higher are detected in production dependencies.

The workflow uploads the frontend production build and Semgrep JSON results as artifacts.


### Automated Testing Results

The project successfully executed:

- **Backend:** 109 Jest tests across 12 test suites.
- **Frontend:** 21 Vitest tests across 7 test files.
- **Total:** 130 automated tests passed.
- **Production build:** React frontend built successfully using Vite.

The initial CI/CD implementation successfully executed both the backend and frontend jobs.

<img width="1032" height="622" alt="image" src="https://github.com/user-attachments/assets/d5be6ebb-9b27-4e75-bce2-2a83fa6d3f6f" />

Figure 1: GitHub Actions Run #1 showing successful backend and frontend test and build jobs.


## Complete CI/CD Pipeline Execution
After integrating Semgrep and production dependency security audits, the expanded pipeline successfully completed all five automated jobs.

<img width="926" height="588" alt="image" src="https://github.com/user-attachments/assets/a31c71a3-3692-41d4-a1a8-18824fa34371" />

Figure 2: GitHub Actions Run #4 showing all five automated jobs passing successfully.


### CI/CD Failure Detection
A controlled failure demonstration was performed to verify that the pipeline correctly rejects failing tests.

A temporary Jest test was added at `tests/ci-failure-demo.test.js`, containing an intentionally failing assertion: 
expect(true).toBe(false);

**GitHub Actions Run #5:**
- 109 backend tests passed.
- 1 intentionally failing test was detected.
- Jest returned exit code 1.
- The backend job and overall workflow were marked as failed.
- The remaining four jobs passed.

<img width="490" height="707" alt="image" src="https://github.com/user-attachments/assets/b54f65a0-a31b-4830-9665-22e11fd19655" />

Figure 3: GitHub Actions Run #5 showing the backend test job failing while the other four jobs passed.

The backend test logs confirmed that the deliberately failing assertion was correctly detected.

<img width="1000" height="802" alt="image" src="https://github.com/user-attachments/assets/4470dd05-28e3-4163-806c-03a79d68df4d" />

Figure 4: Jest logs showing 109 passing tests, one intentionally failing test, and exit code 1.


## Pipeline Recovery
After capturing the failure evidence, the temporary test was removed and the changes were pushed again, triggering another GitHub Actions workflow.

**GitHub Actions Run #6:**
- All five jobs passed successfully.
- The application returned to its expected passing state, after the issue was corrected.

<img width="990" height="625" alt="image" src="https://github.com/user-attachments/assets/a9148463-7e3d-4b44-a056-f0e56f976303" />

Figure 5: GitHub Actions Run #6 showing all five jobs passing following removal of the temporary failing test.

  
This demonstrates that the CI/CD pipeline correctly detects failures and verifies the successful restoration of the project.


### GitHub Actions Evidence

| Workflow run | Description                                               | Result             |
|--------------|-----------------------------------------------------------|--------------------|
| #1           | Initial backend and frontend CI/CD implementation         | Passed             |
| #2           | Initial Semgrep scan detected seven security findings     | Failed             |
| #3           | GitHub Actions security fixes verified                    | Passed             |
| #4           | Production dependency security audits integrated          | Passed             |
| #5           | Deliberately failing Jest test                            | Failed as intended |
| #6           | Temporary failing test removed and full workflow restored | Passed             |

The successful and failed workflow runs demonstrate automated testing, build verification, security scanning, failure detection, and recovery.


## Static Analysis Results

### Security Analysis Tools

HustleHub integrates Semgrep and npm audit to improve code quality and identify security risks.

**Semgrep** analyses the repository using the `p/security-audit` and `p/owasp-top-ten` rule configurations.

**npm audit** checks installed dependencies against known vulnerability advisories. The automated GitHub Actions dependency audit jobs focus on production dependencies.

### Initial Semgrep Findings

The initial Semgrep scan reported:

| Metric                  | Result |
|-------------------------|--------|
| Security rules executed | 121    |
| Files scanned           | 82     |
| Security findings       | 7      |
| Blocking findings       | 7      |
| Scan job status         | Failed |

All seven findings concerned mutable GitHub Actions references in `.github/workflows/ci.yml`.

The workflow initially used references such as `actions/checkout@v4`, `actions/setup-node@v4`, and `actions/upload-artifact@v4`.

These version tags can potentially be reassigned, creating a software supply-chain integrity risk.


<img width="1825" height="798" alt="image" src="https://github.com/user-attachments/assets/47b1a457-a129-4f46-82ed-58233300ed57" />

Figure 6: Initial Semgrep security analysis detecting seven blocking findings and causing GitHub Actions Run #2 to fail.


### Security Fixes Applied

The seven affected GitHub Actions references were replaced with full 40-character commit SHAs.

The following action revisions were used:

- `actions/checkout`: `11d5960a326750d5838078e36cf38b85af677262`
- `actions/setup-node`: `49933ea5288caeca8642d1e84afbd3f7d6820020`
- `actions/upload-artifact`: `ea165f8d65b6e75b540449e92b4886f43607fa02`

Using full commit hashes ensures that the workflow references specific action revisions rather than mutable version tags.


### Semgrep Verification Results

After applying the fixes, Semgrep was executed again.

| Metric            | Initial scan | Verification scan |
|-------------------|--------------|-------------------|
| Rules executed    | 121          | 121               |
| Files scanned     | 82           | 82                |
| Findings          | 7            | 0                 |
| Blocking findings | 7            | 0                 |
| Job status        | Failed       | Passed            |


<img width="908" height="675" alt="image" src="https://github.com/user-attachments/assets/5d8ccd1b-4a4d-41cf-987b-2199fd808473" />

Figure 7: GitHub Actions Run #3 showing the Semgrep verification scan reporting zero findings across 121 security rules and 82 files.


**Outcome:** All seven originally identified Semgrep findings were resolved. The verification scan completed successfully with zero reported findings under the configured rules.

This result does not guarantee the absence of every possible security vulnerability.


### Dependency Vulnerability Remediation

Initial production dependency audits identified:

| Component                        | Initial findings  | After remediation |
|----------------------------------|-------------------|-------------------|
| Backend production dependencies  | 7 vulnerabilities | 0 vulnerabilities |
| Frontend production dependencies | 1 vulnerability   | 0 vulnerabilities |

The findings involved packages including `body-parser`, `proxy-addr`, `qs`, `ip-address`, `sanitize-html`, `source-map-js`, and `follow-redirects`.

Compatible dependency security updates were applied using `npm audit fix`, without the `--force` option.

Both dependency lockfiles were updated:

- `package-lock.json`
- `client/package-lock.json`

After updating dependencies, backend tests, frontend tests, and the frontend production build were rerun successfully.

The expanded GitHub Actions workflow subsequently passed both production dependency audit jobs.
These results are visible in the successful five-job pipeline screenshot in Figure 2.


### Remaining Security Considerations

The automated npm audit jobs currently exclude development dependencies.
Earlier full dependency audits identified additional issues involving development and testing tools, including Jest, Newman, and related packages.

These findings require separate assessment and should not be considered resolved solely because production audits pass.

The Semgrep container currently uses a mutable image tag, `semgrep/semgrep:latest`. Pinning this image to a verified digest is a possible further supply-chain hardening measure.

### Conclusion

HustleHub's CI/CD pipeline successfully automates application testing, production builds, static security analysis, and production dependency vulnerability scanning.

The initial seven Semgrep findings were resolved, and production dependency audits subsequently reported zero vulnerabilities. 
The pipeline also demonstrated correct failure detection through an intentionally failing Jest test and successful recovery after removing that test.

These measures improve the project's code quality, security verification, and development reliability.
## POE Part 3 – Financial Dashboard, Docker and Advanced Security

### 1. Financial Dashboard

The financial dashboard provides freelancers with an overview of their simulated earnings and transaction activity.

The implementation includes:

- Monthly income summaries.
- Completed and refunded transaction totals.
- Estimated tax calculations.
- Estimated net income after tax.
- Secure access restricted to authenticated freelancers.

The backend uses MongoDB aggregation to calculate financial information. The logged-in freelancer's ID is obtained from the verified JWT rather than accepting a user ID from the request.

The financial dashboard is implemented using React and communicates with the backend through the finance API.

**Finance API endpoint:**

| Method | Endpoint               | Purpose                                               |
| ------ | ---------------------- | ----------------------------------------------------- |
| GET    | `/api/finance/summary` | Retrieve the logged-in freelancer's financial summary |

The endpoint uses authentication middleware and freelancer role authorization. Client accounts cannot access this information.

**Tax calculation note:** Tax figures are estimates for financial planning purposes and are not official SARS tax assessments. They depend on the assumptions used by the application.

### 2. Docker Containerisation

Docker was implemented to simplify application deployment and provide a consistent environment for running the HustleHub application.

The Docker configuration includes three main services:

| Service  | Technology            | Purpose                                    |
| -------- | --------------------- | ------------------------------------------ |
| Frontend | React, Vite and Nginx | Builds and serves the frontend application |
| Backend  | Node.js and Express   | Runs the REST API                          |
| Database | MongoDB 7             | Stores application data                    |

The application uses Docker Compose to build and start the services together.

**Docker files created:**

- `Dockerfile` – Builds the backend container.
- `docker-compose.yml` – Defines and connects the application services.
- `.dockerignore` – Excludes unnecessary and sensitive files from the backend build context.
- `client/Dockerfile` – Builds the React frontend and serves the production files using Nginx.
- `client/nginx.conf` – Configures Nginx to serve the frontend and support client-side routing.
- `client/.dockerignore` – Excludes unnecessary frontend files from the build context.

**Running the application with Docker:**

From the project root directory, execute:

```bash
docker compose up -d --build
```

To check the running containers:

```bash
docker compose ps
```

To stop the containers:

```bash
docker compose down
```

**Local application addresses:**

- Frontend: `http://localhost:3000`
- Backend API: `https://localhost:5000`
- MongoDB: Internal Docker network on port `27017`.

The MongoDB service uses a persistent Docker volume so that database records are retained when containers are stopped and restarted.

Environment variables and SSL certificates are supplied separately rather than copied into the application images. Sensitive configuration files, including `.env` and private SSL keys, must not be committed to the repository.

### 3. Account Lockout Protection

An account lockout mechanism was implemented to reduce the risk of brute-force password attacks.

The authentication system tracks failed login attempts for each user.

The security rules are:

- A maximum of five consecutive failed login attempts is permitted.
- After the fifth failed attempt, the account is temporarily locked.
- The lockout period is 15 minutes.
- Successful authentication resets the failed login counter.
- Expired lockouts are handled so that users can attempt to log in again.

The implementation stores the failed login count and lockout expiration time in the MongoDB User model.

This provides an additional layer of protection alongside the authentication rate limiter.

### 4. JWT Refresh Token Implementation

JWT refresh tokens were introduced to improve authentication session management.

The application uses two types of tokens:

- **Access token:** Used to authenticate requests to protected API endpoints.
- **Refresh token:** Used to obtain a new access token when the existing access token expires.

Refresh tokens have a seven-day expiration period and are signed using a separate secret key.

For additional security:

- Refresh tokens are verified using their dedicated signing secret.
- The token's issuer, audience and token type are checked.
- Only a hash of the refresh token is stored in MongoDB.
- Refresh tokens are rotated when used.
- Previously issued refresh tokens are rejected after rotation.
- Logout revokes the stored refresh token.

**Authentication endpoints:**

| Method | Endpoint            | Purpose                                |
| ------ | ------------------- | -------------------------------------- |
| POST   | `/api/auth/refresh` | Obtain a new access and refresh token  |
| POST   | `/api/auth/logout`  | Revoke the user's stored refresh token |

The refresh-token implementation was manually tested to verify successful registration, token refresh, logout, rejection of an old refresh token and rejection of a revoked refresh token.

### 5. Access Control and Security Review

An access-control review was conducted across the booking, transaction and gig functionality.

The review focused on authentication, role-based authorization and resource ownership.

**Booking security:**

- Only authenticated clients can create bookings.
- Clients can view bookings they created.
- Freelancers can view bookings associated with their gigs.
- Only the relevant client or freelancer can modify a booking.
- Freelancers can confirm pending bookings and complete confirmed bookings.
- Clients can cancel pending bookings.
- Invalid booking status transitions are rejected.

**Transaction security:**

- Users can retrieve transactions associated with their own accounts.
- Client transaction queries are filtered by the authenticated client ID.
- Freelancer transaction queries are filtered by the authenticated freelancer ID.
- The income endpoint is restricted to freelancers.
- Financial records are logged to support auditing.

**Gig security:**

- Only authenticated freelancers can create, update and delete gigs.
- Gig ownership is assigned using the authenticated user's ID.
- Freelancers cannot update or delete gigs belonging to other freelancers.
- Only approved fields can be updated, preventing unauthorized changes to ownership information.
- Public users can browse available gigs, while the `mine=true` filter requires an authenticated freelancer.

**Additional protections:**

- Authentication middleware protects restricted endpoints.
- Role-based authorization prevents users from accessing features outside their roles.
- Input validation is applied to booking and gig operations.
- Rate limiting protects sensitive write operations.
- Unauthorized actions are logged.

### 6. Testing and Verification

The Member 3 implementation was verified through automated tests, manual API testing and Docker container checks.

The following results were recorded during development:

| Test area                               | Result                           |
| --------------------------------------- | -------------------------------- |
| Backend automated tests                 | 109 passed across 12 test suites |
| Frontend automated tests                | 21 passed across 7 test files    |
| Frontend production build               | Successful                       |
| Refresh token registration and rotation | Passed                           |
| Refresh token revocation after logout   | Passed                           |
| Old refresh token replay rejection      | Passed                           |
| Docker backend container                | Running                          |
| Docker frontend container               | Running                          |
| Docker MongoDB container                | Running                          |
| Backend health endpoint                 | Successful                       |
| Frontend HTTP response                  | HTTP 200 OK                      |

<img width="493" height="343" alt="image" src="https://github.com/user-attachments/assets/f6abd197-3eec-4194-9bbb-1d0b47ec8cd1" />


The automated tests were executed using:

```bash
npm test -- --runInBand
```

The frontend production build was verified using:

```bash
cd client
npm run build
```

Docker services were verified using:

```bash
docker compose ps
```

The backend health endpoint was checked using:

```powershell
curl.exe -k https://localhost:5000/api/health
```

These tests demonstrate the successful implementation and verification of the financial dashboard, containerisation, authentication enhancements and access-control measures.




## 5. References

Auth0 (2024). *JSON Web Tokens (JWT) - The Complete Guide*. Available at: https://auth0.com/learn/json-web-tokens/ (Accessed: 2 September 2026).


Cloudflare (2024). *What is Rate Limiting?* Available at: https://www.cloudflare.com/learning/bots/what-is-rate-limiting/ (Accessed: 2 September 2026).

GeeksforGeeks (2024). *Stateful vs. Stateless Architecture*. Available at: https://www.geeksforgeeks.org/system-design/stateful-vs-stateless-architecture/ (Accessed: 2 September 2026).

Google Cloud (2024). *Microservices Architecture*. Available at: https://cloud.google.com/learn/what-is-microservices-architecture (Accessed: 2 September 2026).

Helmet.js (2024). *Helmet.js Security Headers Documentation*. Available at: https://helmetjs.github.io/ (Accessed: 2 September 2026).

IBM (2023). *What are Microservices?* Available at: https://www.ibm.com/topics/microservices (Accessed: 2 September 2026).

Internet Engineering Task Force (2024). *TLS 1.3 Implementation Guide*. Available at: https://datatracker.ietf.org/doc/html/rfc8446 (Accessed: 3 September 2026).

Microsoft (2023). *REST API Design Best Practices*. Available at: https://learn.microsoft.com/en-us/azure/architecture/best-practices/api-design (Accessed: 3 September 2026).

MongoDB (2024). *MongoDB Documentation - The Database for Modern Applications*. Available at: https://www.mongodb.com/docs/ (Accessed: 3 September 2026).

Mozilla Developer Network (2024). *HTTP Overview*. Available at: https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview (Accessed: 3 September 2026).

Mozilla Developer Network (2024). *Cross-Origin Resource Sharing (CORS)*. Available at: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS (Accessed: 3 September 2026).

Nginx (2024). *NGINX Reverse Proxy Documentation*. Available at: https://nginx.org/en/docs/http/ngx_http_proxy_module.html (Accessed: 3 September 2026).

NIST (2024). *NIST Special Publication 800-63B-4: Digital Identity Guidelines - Authentication and Authenticator Management*. National Institute of Standards and Technology. Available at: https://pages.nist.gov/800-63-4/sp800-63b.html (Accessed: 3 September 2026).

Node.js (2024). *Node.js Security Best Practices*. Available at: https://nodejs.org/en/docs/guides/security/ (Accessed: 3 September 2026).

NPM (2024). *Schema Validation Libraries for Node.js*. Available at: https://www.npmjs.com/ (Accessed: 3 September 2026).

Oracle (2024). *Java Data Access Layer Design Patterns*. Available at: https://www.oracle.com/java/technologies/data-access-layer.html (Accessed: 3 September 2026).

OWASP (2023). *OWASP API Security Top 10 2023*. Available at: https://owasp.org/www-project-api-security/ (Accessed: 3 September 2026).

OWASP (2023). *OWASP Top 10 API Security Risks – 2023*. Available at: https://owasp.org/API-Security/editions/2023/fr/0x11-t10/ (Accessed: 7 September 2026).

Postman (2024). *Postman API Development Platform Documentation*. Available at: https://www.postman.com/ (Accessed: 3 September 2026).

React (2024). *React - A JavaScript Library for Building User Interfaces*. Available at: https://legacy.reactjs.org/ (Accessed: 3 September 2026).
