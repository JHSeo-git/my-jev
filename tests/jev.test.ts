import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { customProvider } from "ai";
import { Experimental_DecisionMockModelV4 } from "ai/test";
import { examples } from "../src/app/api/example/[example]/examples";
import { evaluateJev } from "../src/lib/jev";

type DoDecide = NonNullable<
  NonNullable<
    ConstructorParameters<typeof Experimental_DecisionMockModelV4>[0]
  >["doDecide"]
>;
type DecideOptions = Parameters<DoDecide>[0];

const mixedAnswers = {
  requestsRefund: { type: "boolean", probability: 0.85 },
  department: {
    type: "choice",
    choice: "billing",
    probabilities: {
      billing: 0.7,
      technical: 0.2,
      account: 0.05,
      review: 0.05,
    },
  },
  severity: {
    type: "score",
    score: 1.5,
    probabilities: { "0": 0, "1": 0.5, "2": 0.5, "3": 0 },
  },
} as const;

const previousProvider = globalThis.AI_SDK_DEFAULT_PROVIDER;
const previousKey = process.env.AI_GATEWAY_API_KEY;

beforeEach(() => {
  process.env.AI_GATEWAY_API_KEY = "test-key";
});

afterEach(() => {
  globalThis.AI_SDK_DEFAULT_PROVIDER = previousProvider;
  if (previousKey === undefined) delete process.env.AI_GATEWAY_API_KEY;
  else process.env.AI_GATEWAY_API_KEY = previousKey;
});

// Resolve evaluateJev's "typesafe-ai/jev" model ID to a mock instead of the Gateway.
function useJevModel(doDecide: DoDecide) {
  const calls: DecideOptions[] = [];
  const model = new Experimental_DecisionMockModelV4({
    modelId: "typesafe-ai/jev",
    doDecide: async (options) => {
      calls.push(options);
      return doDecide(options);
    },
  });
  globalThis.AI_SDK_DEFAULT_PROVIDER = customProvider({
    decisionModels: { "typesafe-ai/jev": model },
  });
  return calls;
}

describe("evaluateJev decision state", () => {
  const [objectSample, arraySample, stringSample] = examples.mixed.samples;

  test.each([
    {
      form: "string",
      state: stringSample.state,
      expected: [{ type: "text", text: stringSample.state }],
    },
    {
      form: "object",
      state: objectSample.state,
      expected: [{ type: "json", value: objectSample.state }],
    },
    {
      // Passed through unwrapped, each message would be read as a state part.
      form: "array",
      state: arraySample.state,
      expected: [{ type: "json", value: arraySample.state }],
    },
  ])(
    "sends $form state to Jev as one state part",
    async ({ state, expected }) => {
      const calls = useJevModel(async () => ({
        answers: mixedAnswers,
        warnings: [],
      }));
      await evaluateJev({ state, questions: examples.mixed.questions });
      expect(calls).toHaveLength(1);
      expect<unknown>(calls[0].state).toEqual(expected);
    },
  );
});

describe("evaluateJev results", () => {
  test("city evaluations preserve fractional scores and all five probabilities", async () => {
    const state = examples.cities.samples[0].state;
    const calls = useJevModel(async () => ({
      answers: {
        livability: {
          type: "score",
          score: 3.25,
          probabilities: { "0": 0, "1": 0, "2": 0, "3": 0.75, "4": 0.25 },
        },
      },
      usage: { inputTokens: 42, outputTokens: 0 },
      warnings: [],
    }));
    const result = await evaluateJev({
      state,
      questions: examples.cities.questions,
    });
    expect(calls[0].state).toEqual([{ type: "json", value: state }]);
    expect(calls[0].questions).toEqual(examples.cities.questions);
    expect(result.model).toBe("typesafe-ai/jev");
    expect(result.answers.livability.score).toBe(3.25);
    expect(result.answers.livability.probabilities).toEqual({
      "0": 0,
      "1": 0,
      "2": 0,
      "3": 0.75,
      "4": 0.25,
    });
  });

  test("mixed questions preserve boolean probability, choice keys and fractional score", async () => {
    const calls = useJevModel(async () => ({
      answers: mixedAnswers,
      usage: { inputTokens: 42, outputTokens: 0 },
      warnings: [],
    }));
    const result = await evaluateJev({
      state: examples.mixed.samples[0].state,
      questions: examples.mixed.questions,
    });
    expect(Object.keys(calls[0].questions)).toEqual([
      "requestsRefund",
      "department",
      "severity",
    ]);
    const department: "billing" | "technical" | "account" | "review" =
      result.answers.department.choice;
    expect(department).toBe("billing");
    expect(result.answers.requestsRefund.probability).toBe(0.85);
    expect(result.answers.severity.score).toBe(1.5);
    expect(result.usage).toEqual({
      inputTokens: 42,
      outputTokens: 0,
      totalTokens: 42,
    });
  });
});
