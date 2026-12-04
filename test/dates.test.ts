import { describe, expect, it } from "vitest";
import { addDays, daysBetween, formatShort } from "../src/lib/dates.ts";

describe("datas", () => {
  it("soma dias atravessando mês e ano", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2026-02-27", 2)).toBe("2026-03-01");
    expect(addDays("2026-03-10", -10)).toBe("2026-02-28");
  });

  it("conta dias corridos entre duas datas", () => {
    expect(daysBetween("2026-12-01", "2026-12-04")).toBe(3);
    expect(daysBetween("2026-12-04", "2026-12-01")).toBe(-3);
    expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
  });

  it("formata dia/mês", () => {
    expect(formatShort("2026-12-04")).toBe("04/12");
  });
});
