describe("CI/CD failure detection demonstration", () => {
  test("intentionally fails to verify GitHub Actions", () => {
    expect(true).toBe(false);
  });
});
