# 1. Architecture Explanation
The system follows a classic MERN (MongoDB, Express.js, React, Node.js) architecture pattern, adapted for the foundational part of this project.

Client (Browser/React.js): This is the frontend application (to be built in Part 2). In this part, it is represented by API testing tools like Postman or cURL. It sends HTTP requests (e.g., POST /api/auth/register, POST /api/auth/login) to the backend server.

Reverse Proxy (Nginx - Optional but Recommended): In a production-like setup, a reverse proxy like Nginx sits between the client and the backend. Its primary role here is to terminate SSL/TLS, handling the HTTPS encryption/decryption. This offloads the computationally expensive encryption work from the Node.js application server and provides a single point for SSL management and load balancing. For local development, we can run the Node.js server with HTTPS directly, but the diagram illustrates the best practice.

Backend API (Node.js + Express):
This is the core of the system. It is a stateless REST API responsible for handling all business logic and data processing.

Services: The logic is separated into distinct services for modularity and maintainability.

Auth Service: Handles user registration (hashing passwords) and login (verifying credentials and generating JWTs).

User Service: Manages user data retrieval and updates (basic CRUD operations).

JWT Service: Responsible for the creation, signing, and verification of JSON Web Tokens. This is used by middleware to protect routes.
