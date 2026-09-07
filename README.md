# HustleHub+ - System Architecture & Security Documentation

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


Screenshots of API validation responses 

Register
 
Missing fields
 
Invalid email address
 

Invalid/short password
 





Duplicate email address






Testing Login


 


Wrong password
 

Missing password
 






Testing protected route(without token):

 

With invalid token:
 

With valid token:
 

















Postman Collection Screenshots
Collection Variables pre https setup
 

Registration success

 

Login success
 

Login success test scripts

 

Login Success pass
 

Login Password Wrong

 

 

Profile No Token
 




Profile Token Invalid
 

Register Missing Email

 

Register Invalid Email
 

Register Missing Pasword

 




Register Weak Password
 


Register Missing Full Name
 



Register Duplicate Email

 

Login - Non-existent User

 



Login - Missing Email

 

Login - Missing Password
 



Profile – Success

 

HTTPS/SSL Setup
 
 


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
