import { expect, type APIRequestContext, type Page } from '@playwright/test';
import type { FeedbackReceipt } from '@event-feedback/contracts';

/** Server-generated UTC timestamp shape stored in SQLite. */
export const UTC_TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

/** Builds the canonical `{ error: { code, message, fieldErrors? } }` JSON envelope. */
export function errorEnvelope(
  code: string,
  message: string,
  fieldErrors?: Readonly<Record<string, string>>,
): string {
  return JSON.stringify({
    error: {
      code,
      message,
      ...(fieldErrors === undefined ? {} : { fieldErrors }),
    },
  });
}

/** Horizontal overflow in CSS pixels (0 or negative means the layout fits). */
export async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

export interface FeedbackSeed {
  readonly eventId: string;
  readonly rating: number;
  readonly comment: string;
}

/** Creates a feedback record directly through the API and returns the 201 receipt. */
export async function submitViaApi(
  request: APIRequestContext,
  input: FeedbackSeed,
): Promise<FeedbackReceipt> {
  const response = await request.post('/api/feedback', { data: input });
  expect(response.status(), await response.text()).toBe(201);
  const receipt = (await response.json()) as FeedbackReceipt;
  expect(receipt.eventId).toBe(input.eventId);
  expect(receipt.rating).toBe(input.rating);
  expect(receipt.comment).toBe(input.comment.trim());
  return receipt;
}

/** A short unique token so parallel or repeated runs never collide on comment text. */
export function runToken(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
