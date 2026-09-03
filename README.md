<img width="2891" height="4475" alt="Architecture diagram" src="https://github.com/user-attachments/assets/f87e7f50-41e2-4cb6-86b7-f9bd8b57856b" />



# 1. Architecture Explanation

The system follows a classic **MERN** (MongoDB, Express.js, React, Node.js) architecture pattern, adapted for the foundational part of this project.

### 1.1 Client (Browser/React.js)

* This is the frontend application (to be built in Part 2). In this part, it is represented by API testing tools like Postman or cURL.
* It sends HTTP requests (e.g., `POST /api/auth/register`, `POST /api/auth/login`) to the backend server.

### 1.2 Reverse Proxy (Nginx - Optional but Recommended)

* In a production-like setup, a reverse proxy like Nginx sits between the client and the backend.
* Its primary role here is to **terminate SSL/TLS**, handling the HTTPS encryption/decryption.
* This offloads the computationally expensive encryption work from the Node.js application server and provides a single point for SSL management and load balancing.
* For local development, we can run the Node.js server with HTTPS directly, but the diagram illustrates the best practice.

### 1.3 Backend API (Node.js + Express)

This is the core of the system. It is a stateless REST API responsible for handling all business logic and data processing.

### 1.4 Services

The logic is separated into distinct services for modularity and maintainability.

* **Auth Service:** Handles user registration (hashing passwords) and login (verifying credentials and generating JWTs).
* **User Service:** Manages user data retrieval and updates (basic CRUD operations).
* **JWT Service:** Responsible for the creation, signing, and verification of JSON Web Tokens. This is used by middleware to protect routes.

### 1.5 Middleware Stack

This is a pipeline of functions that process requests before they reach the route handlers. It is crucial for security and reliability.

* **Helmet.js:** Automatically sets a variety of HTTP headers to protect against well-known web vulnerabilities (e.g., XSS, clickjacking, MIME-sniffing).
* **CORS (Cross-Origin Resource Sharing):** Configured to allow only specific, trusted frontend origins to access the API, preventing unauthorized cross-site requests.
* **Rate Limiter:** Prevents brute-force attacks on endpoints like login and registration by limiting the number of requests from a single IP address over a defined period (e.g., 100 requests per 15 minutes).
* **Input Validator:** Uses a schema-based validation library (like `Joi` or `express-validator`) to parse and validate all incoming request bodies (e.g., email format, password strength, required fields). Invalid requests are rejected early.
* **Error Handling Middleware:** A centralized error handler that catches all errors thrown during request processing. It ensures that the client receives a standardized, safe error response without revealing sensitive internal details like stack traces or file paths.

### 1.6 Data Layer

An abstraction for data access. For Part 1, this interacts directly with an in-memory data structure or a JSON file, simulating a database.

### 1.7 Data Storage (In-Memory/File-based)

For this foundational stage, a full database is not implemented. User data is stored in a simple JavaScript `Map` object (in-memory) or a `users.json` file on the disk. This is a temporary solution to demonstrate the system's functionality before a persistent database (like MongoDB) is integrated in later parts.

# 2. Request Flow & Token Usage

A typical request flow for logging in and accessing a protected route is detailed below.

### 2.1 User Registration

**Public Endpoint: `POST /api/auth/register`**

* **Client:** Sends a `POST` request with `username`, `email`, and `password` in the body.
* **API:** The request passes through the global middleware (Helmet, CORS, Rate Limiter).
* **Validation:** The `Input Validator` checks the payload against a strict schema. If invalid, a `400 Bad Request` is returned immediately.
* **Processing:**

  * The **Auth Service** checks if a user with the same username or email already exists.
  * Using `bcrypt`, it generates a unique salt (e.g., 10 rounds) and hashes the password.
  * The new user object `{ username, email, hashedPassword }` is saved to the in-memory store/file.
* **Response:** A `201 Created` status is returned. *No sensitive data is sent back.*

### 2.2 User Login

**Public Endpoint: `POST /api/auth/login`**

* **Client:** Sends a `POST` request with `username` and `password`.
* **Validation:** Input is validated again.
* **Processing:**

  * The **Auth Service** retrieves the user by username.
  * It uses `bcrypt.compare()` to verify the provided password against the stored hash.
  * If successful, the **JWT Service** creates a token. The token's payload includes a user identifier (e.g., `userId`) and an expiration time (e.g., `expiresIn: '1h'`). The token is signed with a secret key (stored securely in environment variables).
* **Response:** The server sends a successful `200 OK` response with a JSON object containing the JWT.

```json
{
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

### 2.3 Accessing a Protected Route

**Example Endpoint: `GET /api/profile`**

* **Client:** The frontend application (or Postman) must include the JWT in the `Authorization` header of the request:

```http
Authorization: Bearer <JWT>
```

* **API:**

  * The request passes through the standard global middleware.
  * It then reaches the custom **`authenticateJWT` Middleware**. This middleware:

    * Extracts the token from the `Authorization` header.
    * Verifies the token's signature using the secret key.
    * Checks the token's expiration (`exp` claim).
    * If valid, it decodes the payload and attaches the user information (e.g., `req.user = {userId: ...}`) to the request object, allowing the route handler to know *who* is making the request.
  * If the token is missing, invalid, or expired, the middleware returns a `401 Unauthorized` error, and the request is terminated.
* **Processing:** The route handler (e.g., for `/api/profile`) uses `req.user` to look up and return the profile data for the authenticated user.
* **Response:** A `200 OK` with the requested data is sent.

# 3. Validation Approach

All user input is treated as untrusted and must be validated before any business logic is executed. We implement a **"fail-fast"** approach.

### 3.1 Library

* We will use `Joi` or `express-validator` to define schemas.
* `Joi` is preferred for its declarative and powerful syntax.

### 3.2 Implementation

* A validation middleware is created for each route.
* Before the main route handler executes, the validation middleware runs.

### 3.3 Example `Joi` Schema for Registration

```javascript
const userSchema = Joi.object({
    username: Joi.string().alphanum().min(3).max(30).required(),
    email: Joi.string().email({
        minDomainSegments: 2,
        tlds: { allow: ['com', 'net'] }
    }).required(),
    password: Joi.string()
        .pattern(new RegExp('^[a-zA-Z0-9]{3,30}$'))
        .min(8)
        .required()
});
```

* The **password** schema above ensures a minimum strength (e.g., at least 8 characters).
* While optional, we can implement a more robust rule (e.g., requiring a number and special character) to enforce better security.

### 3.4 Handling Invalid Input

* If the request body fails the validation, the middleware immediately throws a validation error.
* This is caught by the global error handler, which sends a `400 Bad Request` response with a specific message detailing which fields failed validation.

Example:

```json
{
  "error": "Validation failed",
  "details": [
    "password must be at least 8 characters long"
  ]
}
```

# 4. Security Rationale: Why Each Decision Was Made

Security is the cornerstone of this system. Each design decision is made with a specific security goal in mind.

| Security Feature              | Implementation                                                                                  | Rationale                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Password Security**         | `bcrypt` hashing with a strong salt factor (rounds = 10).                                       | Passwords must never be stored in plain text. `bcrypt` is a computationally expensive, adaptive hash function that includes a salt to protect against rainbow table and brute-force attacks. The cost factor (rounds) slows down the hashing process, making it resistant to GPU-based cracking attempts.                                                                                         |
| **Session Management**        | **Stateless Authentication using JWT**.                                                         | JWTs are ideal for scaling and stateless architectures. The server does not need to store session data, which simplifies the system and makes it horizontally scalable. The token is cryptographically signed, ensuring the server can trust the information it contains (e.g., user ID).                                                                                                         |
| **Protecting Routes & JWTs**  | `Bearer` token validation on all protected routes, with a short token expiration (`exp` claim). | Protects sensitive endpoints from unauthorized access. The short expiration time limits the window of opportunity for an attacker who might have stolen a token to use it (reducing the risk of session hijacking).                                                                                                                                                                               |
| **Transport Security**        | **HTTPS/TLS** via locally configured SSL certificate (and a Reverse Proxy in production).       | Encrypts all traffic between the client and the server. This is non-negotiable and prevents "Man-in-the-Middle" (MITM) attacks, ensuring that sensitive data like passwords and JWTs are not transmitted in clear text over the network.                                                                                                                                                          |
| **Input Validation**          | **Strict, schema-based validation** using `Joi`/`express-validator`.                            | This is the first line of defense against many injection attacks (SQL injection, NoSQL injection, etc.). By defining a strict schema, we reject any malformed data before it can be processed by the application logic. This also prevents denial-of-service (DoS) attacks caused by processing oversized or malformed payloads.                                                                  |
| **Controlled Error Handling** | **Centralized Error Handler** that sanitizes all error responses.                               | Exposing internal server details (stack traces, file paths, database structure) in error responses is a massive security risk. It provides attackers with valuable reconnaissance information. By controlling the error output, we give the client only the information they need to correct their request, while all internal errors are logged to a secure server log for the development team. |
| **Security Headers**          | **Helmet.js** middleware.                                                                       | This is a "security blanket" that helps protect against several well-known web vulnerabilities by setting standard HTTP headers. For example, it sets `X-Frame-Options` to prevent clickjacking and `X-XSS-Protection` to mitigate cross-site scripting (XSS) attacks.                                                                                                                            |
| **Brute-Force Protection**    | **Rate Limiting** on authentication endpoints.                                                  | Login and registration endpoints are prime targets for brute-force password guessing attacks. Rate limiting restricts the number of attempts an attacker can make from a single IP address, significantly reducing the viability of such an attack.                                                                                                                                               |
