import { describe, expect, it } from "vitest";

import {
  centsToInput,
  formatEuros,
  parseEuros,
} from "../src/web/components/PriceTag.tsx";

describe("formatEuros", () => {
  it("formate les centimes en euros à la française", () => {
    expect(formatEuros(7999)).toBe("79,99 €");
    expect(formatEuros(129000)).toBe("1 290,00 €");
    expect(formatEuros(5)).toBe("0,05 €");
  });
});

describe("parseEuros", () => {
  it("lit une saisie en euros et rend des centimes entiers", () => {
    expect(parseEuros("129")).toBe(12900);
    expect(parseEuros("129,9")).toBe(12990);
    expect(parseEuros("1 290.50 €")).toBe(129050);
    expect(parseEuros("0,07")).toBe(7);
  });

  it("refuse ce qui n'est pas un montant positif", () => {
    expect(parseEuros("")).toBeUndefined();
    expect(parseEuros("-5")).toBeUndefined();
    expect(parseEuros("12,345")).toBeUndefined();
    expect(parseEuros("douze")).toBeUndefined();
  });

  it("fait l'aller-retour avec centsToInput", () => {
    expect(centsToInput(12990)).toBe("129,90");
    expect(parseEuros(centsToInput(7))).toBe(7);
  });
});
