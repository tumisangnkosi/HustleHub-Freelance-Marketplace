/**
 * Simplified South African income-tax estimation service.
 *
 * Source: SARS "Rates of Tax for Individuals", 2027 tax year
 * (1 March 2026 - 28 February 2027).
 * https://www.sars.gov.za/tax-rates/income-tax/rates-of-tax-for-individuals/
 *
 * The service is a pure module (no database, no Express) so that it can be
 * unit-tested on its own. To support a new tax year, only the TAX_YEAR
 * object below needs to change.
 */

const TAX_YEAR = {
    label: "2026/27",
    startsOn: "2026-03-01",
    endsOn: "2027-02-28",

    // Fixed amount subtracted from the calculated tax (individuals under 65).
    primaryRebate: 17820,

    // Income below this amount results in R0 tax (under 65).
    taxFreeThreshold: 99000,

    // Each bracket: tax = baseTax + rate * (income - min)
    brackets: [
        { min: 0,       max: 245100,   baseTax: 0,      rate: 0.18 },
        { min: 245100,  max: 383100,   baseTax: 44118,  rate: 0.26 },
        { min: 383100,  max: 530200,   baseTax: 79998,  rate: 0.31 },
        { min: 530200,  max: 695800,   baseTax: 125599, rate: 0.36 },
        { min: 695800,  max: 887000,   baseTax: 185215, rate: 0.39 },
        { min: 887000,  max: 1878600,  baseTax: 259783, rate: 0.41 },
        { min: 1878600, max: Infinity, baseTax: 666339, rate: 0.45 }
    ]
};

// Plain-English assumptions. They are returned by the API and shown to
// the freelancer, so the estimate is never mistaken for a tax assessment.
const ASSUMPTIONS = [
    "Gross income is the total of all completed (non-refunded) simulated transactions.",
    "All income is treated as taxable income earned in a single tax year.",
    "No business expenses, retirement contributions, medical credits or other deductions are applied.",
    "The taxpayer is a South African resident under 65, so only the primary rebate is applied.",
    "This is an estimate for planning purposes only and is not a SARS assessment."
];

// Rounds to 2 decimal places (cents).
const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

// Finds the bracket that a taxable income falls into.
const findBracket = (income) => {
    return TAX_YEAR.brackets.find((bracket) => income <= bracket.max);
};

/**
 * Calculates income tax for a given taxable income.
 * Steps: find bracket -> baseTax + rate * (income - min) -> subtract rebate.
 */
const calculateIncomeTax = (taxableIncome) => {
    if (typeof taxableIncome !== "number" || !Number.isFinite(taxableIncome) || taxableIncome < 0) {
        throw new TypeError("Taxable income must be a non-negative number.");
    }

    const bracket = findBracket(taxableIncome);

    const taxBeforeRebate = round2(
        bracket.baseTax + bracket.rate * (taxableIncome - bracket.min)
    );

    // A rebate can reduce tax to R0 but can never create a refund.
    const rebateApplied = round2(
        Math.min(TAX_YEAR.primaryRebate, taxBeforeRebate)
    );

    const taxPayable = round2(Math.max(0, taxBeforeRebate - TAX_YEAR.primaryRebate));

    return {
        taxBeforeRebate,
        rebateApplied,
        taxPayable,
        marginalRate: bracket.rate,
        bracket: {
            from: bracket.min,
            to: bracket.max === Infinity ? null : bracket.max,
            rate: bracket.rate
        }
    };
};

/**
 * Builds the complete estimate shown to the freelancer.
 * Rates are returned as percentages (e.g. 13.52 means 13.52%).
 */
const estimateTax = (grossIncome) => {
    const result = calculateIncomeTax(grossIncome);

    const estimatedTax = result.taxPayable;
    const netIncome = round2(grossIncome - estimatedTax);

    const effectiveTaxRate =
        grossIncome > 0 ? round2((estimatedTax / grossIncome) * 100) : 0;

    return {
        grossIncome: round2(grossIncome),
        taxBeforeRebate: result.taxBeforeRebate,
        rebateApplied: result.rebateApplied,
        estimatedTax,
        netIncome,
        effectiveTaxRate,
        marginalTaxRate: round2(result.marginalRate * 100),
        bracket: result.bracket
    };
};

module.exports = {
    TAX_YEAR,
    ASSUMPTIONS,
    round2,
    calculateIncomeTax,
    estimateTax
};