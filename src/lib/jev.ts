import "server-only";

import {
  experimental_decide as decide,
  type Experimental_DecisionQuestion,
  type Experimental_DecisionResult,
  type Experimental_DecisionState,
  type JSONValue,
} from "ai";

/** JSON input for Jev. A top-level array is JSON data, not decision state parts. */
export type JevState = string | { [key: string]: JSONValue } | JSONValue[];
export type JevQuestions = Record<string, Experimental_DecisionQuestion>;

export type JevResult<Q extends JevQuestions = JevQuestions> = Pick<
  Experimental_DecisionResult<Q>,
  "answers" | "rounding"
> & {
  model: string;
  durationMs: number;
  usage: {
    inputTokens: number | null;
    outputTokens: number | null;
    totalTokens: number | null;
  };
};

export type EvaluateInput<Q extends JevQuestions = JevQuestions> = {
  state: JevState;
  questions: Q;
  abortSignal?: AbortSignal;
};

export class MissingGatewayKeyError extends Error {
  constructor() {
    super("Set AI_GATEWAY_API_KEY in .env.local or .env.");
  }
}

export async function evaluateJev<const Q extends JevQuestions>({
  state,
  questions,
  abortSignal,
}: EvaluateInput<Q>): Promise<JevResult<Q>> {
  if (!process.env.AI_GATEWAY_API_KEY?.trim()) {
    throw new MissingGatewayKeyError();
  }

  const model = "typesafe-ai/jev";
  const startedAt = performance.now();
  const timeout = AbortSignal.timeout(30_000);
  const result = await decide({
    model,
    state: toDecisionState(state),
    questions,
    maxRetries: 0,
    abortSignal: abortSignal
      ? AbortSignal.any([abortSignal, timeout])
      : timeout,
  });

  return {
    model,
    answers: result.answers,
    rounding: result.rounding,
    usage: {
      inputTokens: result.usage.inputTokens ?? null,
      outputTokens: result.usage.outputTokens ?? null,
      totalTokens: result.usage.totalTokens ?? null,
    },
    durationMs: Math.round(performance.now() - startedAt),
  };
}

// Since ai 7.0.133 a top-level array means ordered state parts, so wrap JSON
// arrays in one json part. Strings and objects are already valid states.
function toDecisionState(state: JevState): Experimental_DecisionState {
  return Array.isArray(state) ? [{ type: "json", value: state }] : state;
}
