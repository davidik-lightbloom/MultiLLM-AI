import { describe, expect, it } from "vitest";
import { parseEnsembleAnalysis } from "./ensembleAnalysis";

describe("parseEnsembleAnalysis", () => {
  it("accepts a well-formed analysis and recomputes agreement", () => {
    const result = parseEnsembleAnalysis({
      agreed: ["a", "b"],
      disputed: [{ point: "p", positions: [{ bot: "Factual Analyst", stance: "s" }] }],
      agreement: 9.9,
    });
    expect(result?.agreement).toBeCloseTo(2 / 3);
    expect(result?.disputed[0].positions).toEqual([{ bot: "Factual Analyst", stance: "s" }]);
  });

  it.each([null, undefined, "x", 3, [], {}, { agreed: [], disputed: [] }, { agreed: "oops" }])(
    "returns null for %j",
    (input) => expect(parseEnsembleAnalysis(input)).toBeNull(),
  );

  it("drops malformed entries instead of rendering them", () => {
    const result = parseEnsembleAnalysis({
      agreed: ["ok", "", 5, null],
      disputed: ["nope", { point: "" }, { point: "real", positions: [{ bot: "b" }, { bot: "x", stance: "y" }, 7] }],
    });
    expect(result?.agreed).toEqual(["ok"]);
    expect(result?.disputed).toEqual([{ point: "real", positions: [{ bot: "x", stance: "y" }] }]);
  });
});
