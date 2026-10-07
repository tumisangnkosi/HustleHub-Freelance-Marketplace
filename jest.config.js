module.exports = {
    testEnvironment: "node",
    setupFilesAfterEnv: ["<rootDir>/tests/setup.js"],
    testMatch: ["**/tests/**/*.test.js"],
    testPathIgnorePatterns: ["/node_modules/"],
    verbose: true
};