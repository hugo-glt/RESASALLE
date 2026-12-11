import { describe, it, expect } from "@jest/globals";
import { isValidDate } from "../../src/utils/validations";

describe("isValidDate", () => {
    it("accepte une date qui existe", () => {
        expect(isValidDate("2026-12-11")).toBe(true);
    });

    it("accepte le 29 février d'une année bissextile", () => {
        expect(isValidDate("2028-02-29")).toBe(true);
    });

    it("refuse le 29 février d'une année non bissextile", () => {
        expect(isValidDate("2026-02-29")).toBe(false);
    });

    it("refuse une date qui n'existe pas", () => {
        expect(isValidDate("2026-02-30")).toBe(false);
        expect(isValidDate("2026-13-01")).toBe(false);
    });

    it("refuse un autre format que AAAA-MM-JJ", () => {
        expect(isValidDate("11/12/2026")).toBe(false);
        expect(isValidDate("2026-1-5")).toBe(false);
        expect(isValidDate("")).toBe(false);
    });
});
