
const { MongoMemoryReplSet } = require("mongodb-memory-server");
const mongoose = require("mongoose");

// Allow time for MongoDB startup and first-run downloads.
jest.setTimeout(120000);

let mongoServer;

beforeAll(async () => {
    // Start an in-memory MongoDB replica set.
    // Replica sets support MongoDB transactions.
    mongoServer = await MongoMemoryReplSet.create({
        replSet: {
            count: 1,
            storageEngine: "wiredTiger"
        }
    });

    const uri = mongoServer.getUri();

    // Configure JWT for automated tests.
    process.env.JWT_SECRET = "test-secret-key";
    process.env.JWT_ISSUER = "hustlehub-api";
    process.env.JWT_AUDIENCE = "hustlehub-users";

    // Connect Mongoose to the test database.
    await mongoose.connect(uri);
});

// Clean database records after each test.
afterEach(async () => {
    const collections = mongoose.connection.collections;

    for (const key of Object.keys(collections)) {
        await collections[key].deleteMany({});
    }
});

// Close the database connection after testing.
afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();

    if (mongoServer) {
        await mongoServer.stop();
    }
});
