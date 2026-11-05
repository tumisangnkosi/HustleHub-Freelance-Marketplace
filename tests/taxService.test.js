const {
    TAX_YEAR,
    calculateIncomeTax,
    estimateTax
} = require("../utils/taxService");

describe("Tax estimation service (SARS 2026/27)", () => {

    describe("calculateIncomeTax", () => {

        it("returns R0 tax for R0 income", () => {
            const result = calculateIncomeTax(0);

            expect(result.taxBeforeRebate).toBe(0);
            expect(result.taxPayable).toBe(0);
        });

        it("returns R0 tax at the tax-free threshold of R99,000", () => {
            const result = calculateIncomeTax(TAX_YEAR.taxFreeThreshold);

            // 18% of R99,000 = R17,820, which is cancelled by the rebate.
            expect(result.taxBeforeRebate).toBe(17820);
            expect(result.taxPayable).toBe(0);
        });

        it("never returns a negative tax amount", () => {
            const result = calculateIncomeTax(5000);

            expect(result.taxBeforeRebate).toBe(900);
            expect(result.rebateApplied).toBe(900);
            expect(result.taxPayable).toBe(0);
        });

        it("taxes income just above the threshold", () => {
            // 18% of R100,000 = R18,000 - R17,820 rebate = R180
            expect(calculateIncomeTax(100000).taxPayable).toBe(180);
        });

        it("calculates tax at the top of the first bracket", () => {
            // 18% of R245,100 = R44,118 - R17,820 = R26,298
            expect(calculateIncomeTax(245100).taxPayable).toBe(26298);
        });

        it("calculates tax in the second bracket", () => {
            // R44,118 + 26% of R114,900 = R73,992 - R17,820 = R56,172
            const result = calculateIncomeTax(360000);

            expect(result.taxBeforeRebate).toBe(73992);
            expect(result.taxPayable).toBe(56172);
            expect(result.marginalRate).toBe(0.26);
        });

        it("calculates tax in the third bracket", () => {
            // R79,998 + 31% of R116,900 = R116,237 - R17,820 = R98,417
            expect(calculateIncomeTax(500000).taxPayable).toBe(98417);
        });

        it("calculates tax in the sixth bracket", () => {
            // R259,783 + 41% of R113,000 = R306,113 - R17,820 = R288,293
            expect(calculateIncomeTax(1000000).taxPayable).toBe(288293);
        });

        it("calculates tax in the top bracket (45%)", () => {
            // R666,339 + 45% of R121,400 = R720,969 - R17,820 = R703,149
            const result = calculateIncomeTax(2000000);

            expect(result.taxPayable).toBe(703149);
            expect(result.marginalRate).toBe(0.45);
            expect(result.bracket.to).toBeNull();
        });

        it("has continuous brackets (no jumps between brackets)", () => {
            const { brackets } = TAX_YEAR;

            for (let i = 1; i < brackets.length; i++) {
                const previous = brackets[i - 1];
                const taxAtBoundary =
                    previous.baseTax +
                    previous.rate * (previous.max - previous.min);

                expect(Math.round(taxAtBoundary)).toBe(brackets[i].baseTax);
            }
        });

        it.each([-1, NaN, Infinity, "1000", null, undefined])(
            "rejects invalid taxable income: %p",
            (value) => {
                expect(() => calculateIncomeTax(value)).toThrow(TypeError);
            }
        );
    });

    describe("estimateTax", () => {

        it("returns gross, tax, net and rates for a freelancer", () => {
            const estimate = estimateTax(300000);

            expect(estimate.grossIncome).toBe(300000);
            expect(estimate.estimatedTax).toBe(40572);
            expect(estimate.netIncome).toBe(259428);
            expect(estimate.effectiveTaxRate).toBe(13.52);
            expect(estimate.marginalTaxRate).toBe(26);
        });

        it("keeps net income equal to gross minus tax", () => {
            const estimate = estimateTax(654321.55);

            expect(estimate.netIncome).toBeCloseTo(
                estimate.grossIncome - estimate.estimatedTax,
                2
            );
        });

        it("handles zero income without dividing by zero", () => {
            const estimate = estimateTax(0);

            expect(estimate.grossIncome).toBe(0);
            expect(estimate.estimatedTax).toBe(0);
            expect(estimate.netIncome).toBe(0);
            expect(estimate.effectiveTaxRate).toBe(0);
        });
    });
});