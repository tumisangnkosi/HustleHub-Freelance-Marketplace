const { MongoMemoryServer } = require("mongodb-memory-server");
const mongoose = require("mongoose");

// Increase hook timeout so first-run binary download doesn't kill the suite.
// 120s is generous; after the binary is cached, setup takes ~1-2s.
jest.setTimeout(120000);

let mongoServer;

beforeAll(async () => {
    // Start in-memory Mongo (downloads binary on first run, uses cache after)
    mongoServer = await MongoMemoryServer.create({
        instance: {
            // Suppress noisy logs after first successful run
            // (helpful for CI, less needed locally)
        }
    });

    const uri = mongoServer.getUri();

    // Set JWT env vars for token generation/verification in tests
    process.env.JWT_SECRET = "test-secret-key";
    process.env.JWT_ISSUER = "hustlehub-api";
    process.env.JWT_AUDIENCE = "hustlehub-users";

    await mongoose.connect(uri);
});

afterEach(async () => {
    const collections = mongoose.connection.collections;
    for (const key of Object.keys(collections)) {
        await collections[key].deleteMany({});
    }
});

afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
    if (mongoServer) {
        await mongoServer.stop();
    }
});