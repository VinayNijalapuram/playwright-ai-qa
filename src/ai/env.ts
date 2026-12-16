import { config as loadDotenv } from 'dotenv';

export type AiConfig = {
  apiKey: string;
  baseUrl: string;
  model: string;
};

let loaded = false;

export function loadEnv(): void {
  if (loaded) return;
  loadDotenv({ quiet: true });
  loaded = true;
}

export function readAiConfig(): AiConfig | null {
  loadEnv();
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;

  const baseUrl = (process.env.OPENAI_BASE_URL?.trim() || 'https://api.openai.com/v1').replace(
    /\/+$/,
    '',
  );
  if (!/^https?:\/\//.test(baseUrl)) {
    throw new Error('OPENAI_BASE_URL must start with http:// or https://.');
  }

  return {
    apiKey,
    baseUrl,
    model: process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini',
  };
}

export function missingKeyMessage(samplePath: string): string {
  return [
    'Skipping AI step: OPENAI_API_KEY is not set.',
    'The Playwright suite does not call a model and does not need this key.',
    `Sample output: ${samplePath}`,
    'To enable it, copy .env.example to .env and set OPENAI_API_KEY.',
    'Optional: OPENAI_BASE_URL (default https://api.openai.com/v1) and OPENAI_MODEL (default gpt-4o-mini).',
  ].join('\n');
}
