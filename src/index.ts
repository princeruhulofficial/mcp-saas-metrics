import express from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import {
  calculateLtv,
  calculateCac,
  calculateLtvCacRatio,
  calculateRunway,
  saasHealthScore,
  calculateMagicNumber,
  calculateBreakEven
} from "./tools.js";

const app = express();
app.use(express.json());

const server = new McpServer({
  name: "mcp-saas-metrics",
  version: "1.0.0"
});

// Tool: calculate_ltv
server.tool(
  "calculate_ltv",
  "Calculate Customer Lifetime Value (LTV) using ARPU, churn rate and gross margin. Exact math, no hallucination.",
  {
    arpu: z.number().describe("Average Revenue Per User per month in dollars (e.g. 49)"),
    churnRate: z.number().describe("Monthly churn rate as decimal (e.g. 0.05 for 5%)"),
    grossMargin: z.number().optional().describe("Gross margin as decimal (default 0.8 = 80%)")
  },
  async ({ arpu, churnRate, grossMargin }) => {
    try {
      const result = calculateLtv({ arpu, churnRate, grossMargin });
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: result
      };
    } catch (e: any) {
      return {
        content: [{ type: "text", text: `Error: ${e.message}` }],
        isError: true
      };
    }
  }
);

// Tool: calculate_cac
server.tool(
  "calculate_cac",
  "Calculate Customer Acquisition Cost (CAC) from marketing + sales spend and new customers.",
  {
    marketingSpend: z.number().describe("Total marketing spend in the period"),
    salesSpend: z.number().describe("Total sales spend in the period"),
    newCustomers: z.number().describe("Number of new customers acquired")
  },
  async ({ marketingSpend, salesSpend, newCustomers }) => {
    try {
      const result = calculateCac({ marketingSpend, salesSpend, newCustomers });
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: result
      };
    } catch (e: any) {
      return {
        content: [{ type: "text", text: `Error: ${e.message}` }],
        isError: true
      };
    }
  }
);

// Tool: calculate_ltv_cac_ratio
server.tool(
  "calculate_ltv_cac_ratio",
  "Check LTV:CAC ratio health. Healthy is ≥3.",
  {
    ltv: z.number().describe("Customer Lifetime Value"),
    cac: z.number().describe("Customer Acquisition Cost")
  },
  async ({ ltv, cac }) => {
    try {
      const result = calculateLtvCacRatio({ ltv, cac });
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: result
      };
    } catch (e: any) {
      return {
        content: [{ type: "text", text: `Error: ${e.message}` }],
        isError: true
      };
    }
  }
);

// Tool: calculate_runway
server.tool(
  "calculate_runway",
  "Calculate cash runway in months. Optional growth rate for better estimate.",
  {
    cash: z.number().describe("Current cash in bank"),
    monthlyBurn: z.number().describe("Net monthly cash burn (expenses - revenue)"),
    mrrGrowth: z.number().optional().describe("Monthly MRR growth rate as decimal (e.g. 0.1 for 10%)")
  },
  async ({ cash, monthlyBurn, mrrGrowth }) => {
    try {
      const result = calculateRunway({ cash, monthlyBurn, mrrGrowth });
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: result
      };
    } catch (e: any) {
      return {
        content: [{ type: "text", text: `Error: ${e.message}` }],
        isError: true
      };
    }
  }
);

// Tool: saas_health_score
server.tool(
  "saas_health_score",
  "Overall SaaS health score 0-100 with grade and recommendations based on key metrics.",
  {
    ltvCacRatio: z.number().describe("Your LTV:CAC ratio"),
    monthlyChurn: z.number().describe("Monthly churn rate as decimal"),
    growthRate: z.number().describe("Monthly growth rate as decimal"),
    runwayMonths: z.number().describe("Current runway in months")
  },
  async ({ ltvCacRatio, monthlyChurn, growthRate, runwayMonths }) => {
    try {
      const result = saasHealthScore({ ltvCacRatio, monthlyChurn, growthRate, runwayMonths });
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: result
      };
    } catch (e: any) {
      return {
        content: [{ type: "text", text: `Error: ${e.message}` }],
        isError: true
      };
    }
  }
);

// Tool: calculate_magic_number
server.tool(
  "calculate_magic_number",
  "SaaS Magic Number = Net New ARR / Previous Quarter Sales & Marketing spend. Measures sales efficiency.",
  {
    netNewArr: z.number().describe("Net New ARR added in the quarter"),
    previousQuarterSalesMarketing: z.number().describe("Sales + Marketing spend of previous quarter")
  },
  async ({ netNewArr, previousQuarterSalesMarketing }) => {
    try {
      const result = calculateMagicNumber({ netNewArr, previousQuarterSalesMarketing });
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: result
      };
    } catch (e: any) {
      return {
        content: [{ type: "text", text: `Error: ${e.message}` }],
        isError: true
      };
    }
  }
);

// Tool: calculate_break_even
server.tool(
  "calculate_break_even",
  "Calculate break-even point in units and revenue.",
  {
    fixedCosts: z.number().describe("Total fixed costs"),
    variableCostPerUnit: z.number().describe("Variable cost per unit/customer"),
    pricePerUnit: z.number().describe("Selling price per unit/customer")
  },
  async ({ fixedCosts, variableCostPerUnit, pricePerUnit }) => {
    try {
      const result = calculateBreakEven({ fixedCosts, variableCostPerUnit, pricePerUnit });
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: result
      };
    } catch (e: any) {
      return {
        content: [{ type: "text", text: `Error: ${e.message}` }],
        isError: true
      };
    }
  }
);

// Health endpoint
app.get("/health", (_req, res) => {
  res.json({ status: "healthy", server: "mcp-saas-metrics" });
});

// MCP endpoint
app.post("/mcp", async (req, res) => {
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined
  });
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`mcp-saas-metrics listening on port ${PORT}`);
});
