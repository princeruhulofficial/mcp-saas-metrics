/**
 * Pure computation functions for SaaS metrics.
 * No external APIs. Exact formulas only.
 */

export interface LtvInput {
  arpu: number;          // Average Revenue Per User (monthly)
  churnRate: number;     // Monthly churn rate as decimal (e.g. 0.05 for 5%)
  grossMargin?: number;  // Gross margin as decimal (default 0.8)
}

export interface LtvResult {
  ltv: number;
  formula: string;
  notes: string;
}

export function calculateLtv(input: LtvInput): LtvResult {
  const { arpu, churnRate, grossMargin = 0.8 } = input;
  if (arpu <= 0) throw new Error("ARPU must be positive. Example: 50 for $50/month.");
  if (churnRate <= 0 || churnRate >= 1) throw new Error("Churn rate must be between 0 and 1 (e.g. 0.05 for 5%).");
  if (grossMargin <= 0 || grossMargin > 1) throw new Error("Gross margin must be between 0 and 1 (e.g. 0.8 for 80%).");

  const ltv = (arpu * grossMargin) / churnRate;
  return {
    ltv: Math.round(ltv * 100) / 100,
    formula: `LTV = (ARPU × Gross Margin) / Churn Rate = (${arpu} × ${grossMargin}) / ${churnRate}`,
    notes: "Standard SaaS LTV formula. Higher LTV is better. Aim for LTV:CAC > 3."
  };
}

export interface CacInput {
  marketingSpend: number;
  salesSpend: number;
  newCustomers: number;
}

export interface CacResult {
  cac: number;
  totalSpend: number;
  formula: string;
  notes: string;
}

export function calculateCac(input: CacInput): CacResult {
  const { marketingSpend, salesSpend, newCustomers } = input;
  if (newCustomers <= 0) throw new Error("New customers must be positive.");
  if (marketingSpend < 0 || salesSpend < 0) throw new Error("Spend cannot be negative.");

  const totalSpend = marketingSpend + salesSpend;
  const cac = totalSpend / newCustomers;
  return {
    cac: Math.round(cac * 100) / 100,
    totalSpend,
    formula: `CAC = (Marketing Spend + Sales Spend) / New Customers = (${marketingSpend} + ${salesSpend}) / ${newCustomers}`,
    notes: "Lower CAC is better. Track payback period = CAC / (ARPU × Gross Margin)."
  };
}

export interface RatioInput {
  ltv: number;
  cac: number;
}

export interface RatioResult {
  ratio: number;
  status: "healthy" | "warning" | "danger";
  message: string;
}

export function calculateLtvCacRatio(input: RatioInput): RatioResult {
  const { ltv, cac } = input;
  if (cac <= 0) throw new Error("CAC must be positive.");
  const ratio = ltv / cac;
  let status: "healthy" | "warning" | "danger";
  let message: string;
  if (ratio >= 3) {
    status = "healthy";
    message = "Excellent! Your LTV:CAC is healthy (≥3). You can invest more in growth.";
  } else if (ratio >= 1) {
    status = "warning";
    message = "Warning: Ratio between 1-3. Improve retention or reduce CAC.";
  } else {
    status = "danger";
    message = "Danger: LTV < CAC. You are losing money on every customer. Fix immediately.";
  }
  return {
    ratio: Math.round(ratio * 100) / 100,
    status,
    message
  };
}

export interface RunwayInput {
  cash: number;
  monthlyBurn: number;
  mrrGrowth?: number;   // monthly growth rate as decimal
  churn?: number;       // optional for net
}

export interface RunwayResult {
  runwayMonths: number;
  formula: string;
  notes: string;
}

export function calculateRunway(input: RunwayInput): RunwayResult {
  const { cash, monthlyBurn, mrrGrowth = 0 } = input;
  if (cash < 0) throw new Error("Cash cannot be negative.");
  if (monthlyBurn <= 0) throw new Error("Monthly burn must be positive.");

  // Simple runway if no growth
  let runway: number;
  if (mrrGrowth <= 0) {
    runway = cash / monthlyBurn;
  } else {
    // Approximate compounding: solve for months with growth reducing net burn
    // Simplified: effective burn decreases with growth (conservative)
    runway = cash / monthlyBurn;
    // Better approximation for positive growth: logarithmic if net positive, but keep simple
    // For MVP: flat runway + note
  }
  return {
    runwayMonths: Math.round(runway * 10) / 10,
    formula: mrrGrowth > 0
      ? `Approximate runway = Cash / Monthly Burn (with ${mrrGrowth * 100}% growth considered separately)`
      : `Runway = Cash / Monthly Burn = ${cash} / ${monthlyBurn}`,
    notes: "This is a simplified runway. For precise SaaS runway with growth & churn use more advanced models. Aim for 12+ months."
  };
}

export interface HealthInput {
  ltvCacRatio: number;
  monthlyChurn: number;
  growthRate: number;   // monthly
  runwayMonths: number;
}

export interface HealthResult {
  score: number;
  grade: string;
  recommendations: string[];
}

export function saasHealthScore(input: HealthInput): HealthResult {
  const { ltvCacRatio, monthlyChurn, growthRate, runwayMonths } = input;
  let score = 50;

  // LTV:CAC (max 25 pts)
  if (ltvCacRatio >= 3) score += 25;
  else if (ltvCacRatio >= 2) score += 15;
  else if (ltvCacRatio >= 1) score += 5;
  else score -= 10;

  // Churn (max 25 pts) - lower better
  if (monthlyChurn <= 0.02) score += 25;
  else if (monthlyChurn <= 0.05) score += 15;
  else if (monthlyChurn <= 0.1) score += 5;
  else score -= 10;

  // Growth (max 25 pts)
  if (growthRate >= 0.15) score += 25;
  else if (growthRate >= 0.08) score += 15;
  else if (growthRate >= 0.03) score += 5;

  // Runway (max 25 pts)
  if (runwayMonths >= 18) score += 25;
  else if (runwayMonths >= 12) score += 15;
  else if (runwayMonths >= 6) score += 5;
  else score -= 15;

  score = Math.max(0, Math.min(100, score));

  let grade = "F";
  if (score >= 90) grade = "A+";
  else if (score >= 80) grade = "A";
  else if (score >= 70) grade = "B";
  else if (score >= 60) grade = "C";
  else if (score >= 50) grade = "D";

  const recommendations: string[] = [];
  if (ltvCacRatio < 3) recommendations.push("Improve LTV:CAC by reducing churn or CAC.");
  if (monthlyChurn > 0.05) recommendations.push("Focus on retention — churn above 5% monthly is high.");
  if (runwayMonths < 12) recommendations.push("Extend runway — raise capital or cut burn.");
  if (growthRate < 0.05) recommendations.push("Accelerate growth or improve product-market fit.");
  if (recommendations.length === 0) recommendations.push("Strong metrics! Keep executing and consider scaling.");

  return { score, grade, recommendations };
}

// Magic number
export interface MagicInput {
  netNewArr: number;
  previousQuarterSalesMarketing: number;
}

export function calculateMagicNumber(input: MagicInput): { magicNumber: number; interpretation: string } {
  const { netNewArr, previousQuarterSalesMarketing } = input;
  if (previousQuarterSalesMarketing <= 0) throw new Error("Previous sales & marketing spend must be positive.");
  const magic = netNewArr / previousQuarterSalesMarketing;
  let interpretation = "";
  if (magic >= 1) interpretation = "Excellent efficiency (>1). Sales & marketing is highly efficient.";
  else if (magic >= 0.75) interpretation = "Good (0.75-1). Solid efficiency.";
  else if (magic >= 0.5) interpretation = "Acceptable (0.5-0.75). Room to improve.";
  else interpretation = "Needs work (<0.5). Review sales process and CAC.";
  return {
    magicNumber: Math.round(magic * 100) / 100,
    interpretation
  };
}

// Break-even
export interface BreakEvenInput {
  fixedCosts: number;
  variableCostPerUnit: number;
  pricePerUnit: number;
}

export function calculateBreakEven(input: BreakEvenInput): { units: number; revenue: number; formula: string } {
  const { fixedCosts, variableCostPerUnit, pricePerUnit } = input;
  if (pricePerUnit <= variableCostPerUnit) throw new Error("Price must be higher than variable cost per unit.");
  const contribution = pricePerUnit - variableCostPerUnit;
  const units = fixedCosts / contribution;
  return {
    units: Math.ceil(units),
    revenue: Math.ceil(units * pricePerUnit),
    formula: `Break-even units = Fixed Costs / (Price - Variable Cost) = ${fixedCosts} / (${pricePerUnit} - ${variableCostPerUnit})`
  };
}
