# Booking and Simulated Transaction API Testing

## 1. Overview

This document describes the booking and simulated transaction functionality implemented for HustleHub+, as well as the integration tests used to verify the API.

The functionality allows clients to book freelance gigs, freelancers to manage booking progress, and both roles to view their related simulated transactions.

All transactions are simulated. No real payment gateway or actual monetary transfer is involved.

## 2. Booking Functionality

The booking functionality supports the following operations:

| API Endpoint | Method | Description |
|---|---|---|
| `/api/bookings` | POST | Creates a booking for a selected gig |
| `/api/bookings/my` | GET | Retrieves bookings associated with the authenticated user |
| `/api/bookings/:id/status` | PATCH | Updates the booking status according to the user's role |

### Booking Lifecycle

The supported booking workflow is:

**Pending → Confirmed → Completed**

A client may also cancel a pending booking:

**Pending → Cancelled**

The booking system uses authentication and role-based authorization to restrict actions to the appropriate users.

## 3. Simulated Transaction Functionality

When a booking is created, a related simulated transaction is recorded.

The transaction system supports:

- Viewing transactions belonging to the authenticated client or freelancer.
- Recording the outcomes of completed bookings.
- Recording simulated refunds for cancelled bookings.
- Calculating freelancer income from non-refunded transactions.
- Restricting freelancer income information to authorized freelancer accounts.

| API Endpoint | Method | Description |
|---|---|---|
| `/api/transactions/my` | GET | Retrieves transactions associated with the authenticated user |
| `/api/transactions/income` | GET | Retrieves the authenticated freelancer's simulated income information |

### Transaction Testing Example

The automated test creates a gig that is subsequently updated to R2,000.

Two bookings are then created:

1. The first booking is confirmed and completed, resulting in a completed simulated transaction of R2,000.
2. The second booking is cancelled, resulting in a simulated refund of R2,000.

The freelancer income endpoint is tested against the expected completed and refunded transaction totals.

## 4. API Integration Testing

Integration testing was performed using Postman and Newman.

The Postman collection contains five folders:

| Folder | Number of Requests |
|---|---:|
| Auth | 2 |
| Gigs | 7 |
| Bookings | 6 |
| Transactions | 4 |
| Cleanup | 1 |
| **Total** | **20** |

The tests verify successful operations and role-based access restrictions.

### Booking Tests

The six booking requests verify:

1. Successful booking creation with pending status.
2. Retrieval of the client's booking history.
3. Confirmation of a booking by a freelancer.
4. Completion of a confirmed booking.
5. Creation of a separate booking for cancellation.
6. Cancellation of a pending booking by the client.

### Transaction Tests

The four transaction requests verify:

1. Retrieval of the client's transaction history.
2. Retrieval of the freelancer's transaction history.
3. Correct simulated freelancer income and refund calculations.
4. HTTP 403 Forbidden when a client attempts to access freelancer income.

## 5. Running the Newman Tests

### Prerequisites

- Node.js and npm.
- Project dependencies installed.
- MongoDB running locally with replica set support.
- HustleHub backend running at `https://localhost:5000`.
- A trusted local HTTPS development certificate.

The Postman collection is located at:

`postman/HustleHub.postman_collection.json`

From the repository root, run:

```bash
NODE_EXTRA_CA_CERTS="$(pwd)/cert/server.crt" npx newman run postman/HustleHub.postman_collection.json
```

This command uses the local development certificate for HTTPS verification.

The collection automatically registers test users and creates the gig, bookings and simulated transactions required by the tests.

**Important:** Run these integration tests against a local development database, not a production database. The tests create and modify database records.

### Generating an HTML Report

If `newman-reporter-htmlextra` is installed, run:

```bash
mkdir -p reports

NODE_EXTRA_CA_CERTS="$(pwd)/cert/server.crt" npx newman run postman/HustleHub.postman_collection.json \
  --reporters cli,htmlextra \
  --reporter-htmlextra-export reports/booking-transactions-newman.html
```

The generated HTML report is intended for local review and should be checked for authentication data before sharing.

## 6. Test Results

The complete Postman/Newman integration test suite was successfully executed against the local HustleHub development API on 12 October 2026.

| Metric | Result |
|---|---:|
| Requests executed | 20 |
| Requests failed | 0 |
| Test scripts executed | 20 |
| Assertions executed | 35 |
| Assertions failed | 0 |

**Overall result: All 35 assertions passed with zero failures.**

The successful run demonstrates that the tested booking and simulated transaction workflows operate correctly in the local development environment.

## 7. Security Considerations

The implementation uses JWT-based authentication and role-based authorization.

The integration tests verify that unauthorized roles cannot access restricted freelancer income information.

The collection uses dynamic variables for authentication tokens rather than storing actual JWT values in the committed collection.

Local HTTPS private keys, authentication tokens, development database credentials and unreviewed reports should not be committed to the repository.

## 8. Conclusion

The booking and simulated transaction functionality has been implemented and tested through a complete API workflow.

The integration tests confirm successful booking creation, booking status management, transaction history retrieval, simulated refund handling, freelancer income calculations and relevant role-based access restrictions.

The final Newman execution completed with 20 successful requests and 35 passing assertions.