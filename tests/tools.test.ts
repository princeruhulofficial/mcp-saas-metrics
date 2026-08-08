import { describe, it, expect } from "vitest";
import {
  calculateLtv,
  calculateCac,
  calculateLtvCacRatio,
  calculateRunway,
  saasHealthScore,
  calculateMagicNumber,
  calculateBreakEven
} from "../src/tools.js";

describe("calculateLtv", () => {
  it("calculates standard LTV", () => {
    const result = calculateLtv({ arpu: 50, churnRate: 0.05, grossMargin: 0.8 });
    expect(result.ltv).toBe(800);
  });
  it("throws on invalid churn", () => {
    expect(() => calculateLtv({ arpu: 50, churnRate: 0 })).toThrow();
  });
});

describe("calculateCac", () => {
  it("calculates CAC", () => {
    const result = calculateCac({ marketingSpend: 1000, salesSpend: 500, newCustomers: 30 });
    expect(result.cac).toBe(50);
  });
});

describe("calculateLtvCacRatio", () => {
  it("marks healthy", () => {
    const result = calculateLtvCacRatio({ ltv: 900, cac: 200 });
    expect(result.status).toBe("healthy");
  });
});

describe("calculateRunway", () => {
  it("calculates simple runway", () => {
    const result = calculateRunway({ cash: 120000, monthlyBurn: 10000 });
    expect(result.runwayMonths).toBe(12);
  });
});

describe("saasHealthScore", () => {
  it("returns score and grade", () => {
    const result = saasHealthScore({
      ltvCacRatio: 4,
      monthlyChurn: 0.03,
      growthRate: 0.1,
      runwayMonths: 14
    });
    expect(result.score).toBeGreaterThan(50);
    expect(result.grade).toBeTruthy();
  });
});

describe("calculateMagicNumber", () => {
  it("calculates magic number", () => {
    const result = calculateMagicNumber({ netNewArr: 100000, previousQuarterSalesMarketing: 80000 });
    expect(result.magicNumber).toBe(1.25);
  });
});

describe("calculateBreakEven", () => {
  it("calculates break-even", () => {
    const result = calculateBreakEven({ fixedCosts: 10000, variableCostPerUnit: 20, pricePerUnit: 50 });
    expect(result.units).toBe(334); // ceil(10000/30)
  });
});
