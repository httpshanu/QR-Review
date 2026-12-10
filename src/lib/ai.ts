import businessConfig from '@/config/business-types.json';
import { Language } from '@/types';

export interface GenerateReviewOptions {
  shopName: string;
  businessType: string;
  city?: string;
  rating: number;
  language?: Language;
  exclude?: string;
}

/**
 * Clean LLM output: remove wrapping quotes, markdown asterisks, and common AI preambles.
 */
export function sanitizeAiText(raw: string, maxLength = 300): string {
  let text = raw
    .replace(/^(here('s| is)( a| your)?( sample)? review:?\s*)/i, '')
    .replace(/^review:\s*/i, '')
    .replace(/\*\*/g, '')
    .trim();

  if (
    (text.startsWith('"') && text.endsWith('"')) ||
    (text.startsWith("'") && text.endsWith("'"))
  ) {
    text = text.slice(1, -1).trim();
  }

  text = text.replace(/\s+/g, ' ').trim();
  if (text.length > maxLength) {
    const sliced = text.slice(0, maxLength - 1);
    const lastStop = Math.max(sliced.lastIndexOf('.'), sliced.lastIndexOf('।'));
    text = lastStop > maxLength * 0.5 ? sliced.slice(0, lastStop + 1) : `${sliced.trim()}…`;
  }
  return text;
}

export function getBusinessKeywords(businessType: string): string[] {
  const match = businessConfig.categories.find((c) => c.id === businessType);
  return match?.keywords || ['quality', 'service', 'cleanliness', 'staff'];
}

export function getLanguageInstruction(language: Language): string {
  switch (language) {
    case 'hindi':
      return 'Write in natural Hindi (Devanagari script).';
    case 'hinglish':
      return 'Write in natural conversational Hinglish (Roman script, everyday Indian Hindi+English mix).';
    case 'marathi':
      return 'Write in natural Marathi (Devanagari script).';
    case 'gujarati':
      return 'Write in natural Gujarati (Gujarati script).';
    default:
      return 'Write in natural Indian English.';
  }
}

export async function callConfiguredLlm(prompt: string): Promise<{
  text: string | null;
  provider: string;
}> {
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    const modelsToTry = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
    for (const model of modelsToTry) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.9, maxOutputTokens: 180 },
            }),
          }
        );
        if (res.ok) {
          const data = await res.json();
          const generated = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (generated && generated.length > 10) {
            return { text: sanitizeAiText(generated), provider: `gemini-${model}` };
          }
        }
      } catch {
        // try next model
      }
    }
  }

  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  if (anthropicKey) {
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': anthropicKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-3-haiku-20240307',
          max_tokens: 180,
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const generated = data?.content?.[0]?.text?.trim();
        if (generated && generated.length > 10) {
          return { text: sanitizeAiText(generated), provider: 'anthropic' };
        }
      }
    } catch {
      // fall through
    }
  }

  const openaiKey = process.env.OPENAI_API_KEY;
  if (openaiKey) {
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          max_tokens: 180,
          temperature: 0.9,
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const generated = data?.choices?.[0]?.message?.content?.trim();
        if (generated && generated.length > 10) {
          return { text: sanitizeAiText(generated), provider: 'openai' };
        }
      }
    } catch {
      // fall through
    }
  }

  return { text: null, provider: 'fallback-pool' };
}

export async function generateAiReviewWithMeta({
  shopName,
  businessType,
  city,
  rating,
  language = 'english',
  exclude = '',
}: GenerateReviewOptions): Promise<{ reviewText: string; provider: string }> {
  const keywords = getBusinessKeywords(businessType);
  const pickedHints = keywords.slice(0, 3).join(', ');
  const langInstruction = getLanguageInstruction(language);

  const prompt = `Write a short, realistic, 1-2 sentence Google Maps customer review for "${shopName}", a ${businessType} in ${city || 'India'}.
Rating: ${rating} out of 5 stars.
${langInstruction}
Optional aspects to vary naturally: ${pickedHints}.
Rules:
- Strictly match the ${rating}-star tone.
- Sound like a genuine local visitor, never robotic or promotional.
- Do not invent staff names, discounts, or fake specifics.
- Do NOT repeat or closely resemble: "${exclude}".
- Return ONLY the plain review text (under 260 characters).`;

  const llm = await callConfiguredLlm(prompt);
  if (llm.text && llm.text.toLowerCase() !== exclude.trim().toLowerCase()) {
    return { reviewText: llm.text, provider: llm.provider };
  }

  const ratingKey = String(Math.min(5, Math.max(1, rating)));
  const templates = (businessConfig.templates as Record<string, Record<string, string[]>>)[ratingKey];
  const rawList = templates?.[language] || templates?.['english'] || [
    'Outstanding experience! Top-notch quality, attentive service, and wonderful hospitality. Highly recommended!',
  ];
  const filtered = rawList.filter(
    (t) => t.trim().toLowerCase() !== exclude.trim().toLowerCase()
  );
  const candidates = filtered.length > 0 ? filtered : rawList;

  return {
    reviewText: candidates[Math.floor(Math.random() * candidates.length)],
    provider: 'fallback-pool',
  };
}

export async function generateAiReview(options: GenerateReviewOptions): Promise<string> {
  const res = await generateAiReviewWithMeta(options);
  return res.reviewText;
}

export function generateOwnerReply(_reviewText: string, rating: number): string {
  if (rating >= 4) {
    const list = businessConfig.ownerReplies.positive;
    return list[Math.floor(Math.random() * list.length)];
  }
  if (rating === 3) {
    const list = businessConfig.ownerReplies.neutral;
    return list[Math.floor(Math.random() * list.length)];
  }
  const list = businessConfig.ownerReplies.critical;
  return list[Math.floor(Math.random() * list.length)];
}
