import { mkdir, writeFile } from 'node:fs/promises';
import { z } from 'zod';
import type { AiConfig } from './env';
import { formatZodError } from './schemas';

const contentPartSchema = z.union([
  z.string(),
  z
    .object({
      text: z.string().optional(),
      type: z.string().optional(),
    })
    .passthrough(),
]);

const completionSchema = z
  .object({
    choices: z
      .array(
        z
          .object({
            message: z
              .object({
                content: z.union([z.string(), z.array(contentPartSchema), z.null()]),
              })
              .passthrough(),
          })
          .passthrough(),
      )
      .min(1),
  })
  .passthrough();

export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const source = (fenced?.[1] ?? text).trim();
  try {
    return JSON.parse(source) as unknown;
  } catch {
    const start = source.indexOf('{');
    const end = source.lastIndexOf('}');
    if (start === -1 || end <= start) {
      throw new Error('The model response did not contain a JSON object.');
    }
    try {
      return JSON.parse(source.slice(start, end + 1)) as unknown;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'parse error';
      throw new Error(`The model response was not valid JSON (${message}).`, { cause: error });
    }
  }
}

function messageContent(payload: unknown): string {
  const parsed = completionSchema.safeParse(payload);
  if (!parsed.success) {
    throw new Error(`Unexpected chat completion shape:\n${formatZodError(parsed.error)}`);
  }
  const content = parsed.data.choices[0]?.message.content;
  if (typeof content === 'string' && content.trim()) return content;
  if (Array.isArray(content)) {
    const text = content
      .map((part) => (typeof part === 'string' ? part : (part.text ?? '')))
      .join('');
    if (text.trim()) return text;
  }
  throw new Error('The model returned an empty message.');
}

export async function completeJson(
  config: AiConfig,
  system: string,
  user: string,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.2,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
      signal: AbortSignal.timeout(60_000),
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      throw new Error(`LLM request timed out after 60s (${config.baseUrl}).`, { cause: error });
    }
    throw error;
  }

  const raw = await response.text();
  if (!response.ok) {
    throw new Error(`LLM request failed (${response.status}): ${raw.slice(0, 800)}`);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw) as unknown;
  } catch {
    throw new Error(`LLM response was not JSON: ${raw.slice(0, 800)}`);
  }

  const content = messageContent(payload);
  await mkdir('reports', { recursive: true });
  await writeFile('reports/llm-last.txt', content, 'utf8');
  return extractJson(content);
}
