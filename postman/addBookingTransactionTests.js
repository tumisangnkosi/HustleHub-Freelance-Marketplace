
const fs = require("fs");
const path = require("path");

const collectionPath = path.join(
    __dirname,
    "HustleHub.postman_collection.json"
);

const collection = JSON.parse(
    fs.readFileSync(collectionPath, "utf8")
);

// Create a Postman request using the existing collection format.
const createRequest = (name, method, endpoint, token, body, tests) => {
    const request = {
        method,
        header: token
            ? [{ key: "Authorization", value: `Bearer {{${token}}}` }]
            : [],
        url: {
            raw: `{{baseUrl}}${endpoint}`,
            host: ["{{baseUrl}}"],
            path: endpoint.split("/").filter(Boolean)
        }
    };

    if (body) {
        request.header.push({
            key: "Content-Type",
            value: "application/json"
        });

        request.body = {
            mode: "raw",
            raw: JSON.stringify(body)
        };
    }

    return {
        name,
        request,
        event: [
            {
                listen: "test",
                script: {
                    exec: tests.trim().split("\n")
                }
            }
        ]
    };
};

// Add a collection variable only if it doesn't exist.
const addVariable = (key) => {
    collection.variable = collection.variable || [];

    if (!collection.variable.some((variable) => variable.key === key)) {
        collection.variable.push({
            key,
            value: ""
        });
    }
};
addVariable("bookingId");
addVariable("cancellationBookingId");

const bookingRequests = [

    createRequest(
        "Create Booking",
        "POST",
        "/api/bookings",
        "clientToken",
        { gigId: "{{gigId}}" },
        `
pm.test("Booking created successfully", () => {
    pm.response.to.have.status(201);
});

if (pm.response.code === 201) {
    const response = pm.response.json();

    pm.test("Booking starts pending", () => {
        pm.expect(response.data.booking.status).to.eql("pending");
    });

    pm.collectionVariables.set(
        "bookingId",
        response.data.booking._id
    );
}
`
    ),

    createRequest(
        "Get My Bookings",
        "GET",
        "/api/bookings/my",
        "clientToken",
        null,
        `
pm.test("Booking history retrieved", () => {
    pm.response.to.have.status(200);
});

if (pm.response.code === 200) {
    const bookings = pm.response.json().data.bookings;

    pm.test("Response contains bookings", () => {
        pm.expect(bookings).to.be.an("array");
    });

    pm.test("Created booking appears in history", () => {
        const bookingId = pm.collectionVariables.get("bookingId");

        pm.expect(
            bookings.some(booking => booking._id === bookingId)
        ).to.eql(true);
    });
}
`
    ),

    createRequest(
        "Confirm Booking",
        "PATCH",
        "/api/bookings/{{bookingId}}/status",
        "freelancerToken",
        { status: "confirmed" },
        `
pm.test("Freelancer confirms booking", () => {
    pm.response.to.have.status(200);
});

if (pm.response.code === 200) {
    const booking = pm.response.json().data.booking;

    pm.test("Status is confirmed", () => {
        pm.expect(booking.status).to.eql("confirmed");
    });
}
`
    ),

    createRequest(
        "Complete Booking",
        "PATCH",
        "/api/bookings/{{bookingId}}/status",
        "freelancerToken",
        { status: "completed" },
        `
pm.test("Freelancer completes booking", () => {
    pm.response.to.have.status(200);
});

if (pm.response.code === 200) {
    const booking = pm.response.json().data.booking;

    pm.test("Status is completed", () => {
        pm.expect(booking.status).to.eql("completed");
    });
}
`
    ),

    createRequest(
        "Create Booking for Cancellation",
        "POST",
        "/api/bookings",
        "clientToken",
        { gigId: "{{gigId}}" },
        `
pm.test("Cancellation booking created", () => {
    pm.response.to.have.status(201);
});

if (pm.response.code === 201) {
    const booking = pm.response.json().data.booking;

    pm.test("Cancellation booking starts pending", () => {
        pm.expect(booking.status).to.eql("pending");
    });

    pm.collectionVariables.set(
        "cancellationBookingId",
        booking._id
    );
}
`
    ),

    createRequest(
        "Cancel Booking",
        "PATCH",
        "/api/bookings/{{cancellationBookingId}}/status",
        "clientToken",
        { status: "cancelled" },
        `
pm.test("Client cancels booking", () => {
    pm.response.to.have.status(200);
});

if (pm.response.code === 200) {
    const booking = pm.response.json().data.booking;

    pm.test("Status is cancelled", () => {
        pm.expect(booking.status).to.eql("cancelled");
    });
}
`
    )

];

const transactionRequests = [

    createRequest(
        "Get My Transactions - Client",
        "GET",
        "/api/transactions/my",
        "clientToken",
        null,
        `
pm.test("Client transaction history retrieved", () => {
    pm.response.to.have.status(200);
});

if (pm.response.code === 200) {
    const transactions = pm.response.json().data.transactions;

    pm.test("Response contains transactions", () => {
        pm.expect(transactions).to.be.an("array");
    });

    pm.test("Completed and refunded transactions exist", () => {
        const statuses = transactions.map(
            transaction => transaction.status
        );

        pm.expect(statuses).to.include("completed");
        pm.expect(statuses).to.include("refunded");
    });

    pm.test("Transactions belong to the test bookings", () => {
        const bookingIds = transactions.map(
            transaction => transaction.booking?._id
                || transaction.booking
        );

        pm.expect(bookingIds).to.include(
            pm.collectionVariables.get("bookingId")
        );

        pm.expect(bookingIds).to.include(
            pm.collectionVariables.get("cancellationBookingId")
        );
    });
}
`
    ),

    createRequest(
        "Get My Transactions - Freelancer",
        "GET",
        "/api/transactions/my",
        "freelancerToken",
        null,
        `
pm.test("Freelancer transaction history retrieved", () => {
    pm.response.to.have.status(200);
});

if (pm.response.code === 200) {
    const transactions = pm.response.json().data.transactions;

    pm.test("Freelancer sees completed and refunded transactions", () => {
        const statuses = transactions.map(
            transaction => transaction.status
        );

        pm.expect(statuses).to.include("completed");
        pm.expect(statuses).to.include("refunded");
    });
}
`
    ),

    createRequest(
        "Get Freelancer Income",
        "GET",
        "/api/transactions/income",
        "freelancerToken",
        null,
        `
pm.test("Freelancer income retrieved", () => {
    pm.response.to.have.status(200);
});

if (pm.response.code === 200) {
    const income = pm.response.json().data.income;

    pm.test("Non-refunded simulated revenue is correct", () => {
        pm.expect(income.totalIncome).to.eql(2000);
    });

    pm.test("Completed transaction count is correct", () => {
        pm.expect(income.completedTransactions).to.eql(1);
    });

    pm.test("Refunded transaction count is correct", () => {
        pm.expect(income.refundedTransactions).to.eql(1);
    });

    pm.test("Refunded amount is correct", () => {
        pm.expect(income.refundedAmount).to.eql(2000);
    });
}
`
    ),

    createRequest(
        "Client Cannot Access Freelancer Income",
        "GET",
        "/api/transactions/income",
        "clientToken",
        null,
        `
pm.test("Client cannot access freelancer income", () => {
    pm.response.to.have.status(403);
});
`
    )

];

/*
 * Add booking and transaction tests to HustleHub.
 * Preserve the team's existing authentication and gig tests.
 */

// Find the existing Gigs folder.
const gigsFolder = collection.item.find(
    (folder) => folder.name === "Gigs"
);

if (!gigsFolder) {
    throw new Error("Gigs folder not found.");
}

// Find the existing Delete Gig request.

const deleteGigRequest =
    gigsFolder.item.find(
        (request) => request.name === "Delete Gig (owner)"
    ) ||
    collection.item
        .find((folder) => folder.name === "Cleanup")
        ?.item.find(
            (request) => request.name === "Delete Gig (owner)"
        );

if (!deleteGigRequest) {
    throw new Error(
        "Delete Gig (owner) request not found. Collection was not updated."
    );
}


// Remove Delete Gig from Gigs so it runs after bookings.
if (deleteGigRequest) {
    gigsFolder.item = gigsFolder.item.filter(
        (request) => request.name !== "Delete Gig (owner)"
    );
}

// Remove generated folders if this script is run again.
collection.item = collection.item.filter(
    (folder) => ![
        "Bookings",
        "Transactions",
        "Cleanup"
    ].includes(folder.name)
);

// Add the booking requests.
collection.item.push({
    name: "Bookings",
    item: bookingRequests
});

// Add the transaction requests.
collection.item.push({
    name: "Transactions",
    item: transactionRequests
});

// Keep the original Delete Gig request and its tests.
if (deleteGigRequest) {
    collection.item.push({
        name: "Cleanup",
        item: [deleteGigRequest]
    });
}

// Write the updated collection.
fs.writeFileSync(
    collectionPath,
    JSON.stringify(collection, null, 2) + "\n",
    "utf8"
);

console.log("HustleHub Postman collection updated successfully.");

for (const folder of collection.item) {
    console.log(
        `${folder.name}: ${folder.item.length} requests`
    );
}
