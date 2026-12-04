import { describe, expect, it } from "vitest";

import { formatEuros } from "../src/web/components/PriceTag.tsx";

describe("formatEuros", () => {
  it("formate les centimes en euros à la française", () => {
    expect(formatEuros(7999)).toBe("79,99 €");
    expect(formatEuros(129000)).toBe("1 290,00 €");
    expect(formatEuros(5)).toBe("0,05 €");
  });
});
