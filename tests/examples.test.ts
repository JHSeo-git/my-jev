import { describe, expect, test } from "bun:test";
import { examples } from "../src/app/api/example/[example]/examples";

describe("example contracts", () => {
  test("cities provide ten named English descriptions and a five-level score rubric", () => {
    expect(examples.cities.samples.map((sample) => sample.state.city)).toEqual([
      "Seoul",
      "Busan",
      "Daegu",
      "Incheon",
      "Gwangju",
      "Daejeon",
      "Ulsan",
      "Sejong",
      "Changwon",
      "Cheongju",
    ]);
    for (const sample of examples.cities.samples) {
      expect(sample.label).toBe(sample.state.city);
      expect(sample.state.description.length).toBeGreaterThan(0);
      expect(sample.state.description).toMatch(/^[\x20-\x7e]+$/);
    }
    expect(examples.cities.questions.livability.type).toBe("score");
    expect(examples.cities.questions.livability.criteria).toHaveLength(5);
  });
});
