import 'server-only';

/**
 * Generates exactly 5 actionable subtask steps from a task description using the Groq API.
 * Falls back to generic steps if the API response can't be parsed or if the API call fails.
 */
export async function generateSubtasks(description: string): Promise<string[]> {
  const apiKey = process.env.GROQ_API_KEY;
  const model = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

  const fallbackSteps = [
    'Review task requirements and gather necessary context',
    'Plan approach and identify key dependencies',
    'Execute primary implementation or action',
    'Verify outputs and test against acceptance criteria',
    'Document results and hand off deliverables',
  ];

  if (!apiKey) {
    console.warn('[Groq] GROQ_API_KEY is not set. Using fallback subtasks.');
    return fallbackSteps;
  }

  const prompt = `You are a precise project manager. Given the following task description, generate exactly 5 concise, actionable subtask steps. Return ONLY a raw JSON array of exactly 5 strings. No markdown formatting, no explanation, no code fences.

Task description: "${description}"

Example output format:
["Step one action", "Step two action", "Step three action", "Step four action", "Step five action"]`;

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.1,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Groq API returned status ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content?.trim();

    if (!text) {
      throw new Error('Groq API returned an empty message content');
    }

    // Strip any accidental markdown fences
    const cleaned = text.replace(/^```(?:json)?\n?/i, '').replace(/\n?```$/i, '').trim();
    const parsed = JSON.parse(cleaned);

    if (Array.isArray(parsed) && parsed.length >= 5) {
      return parsed.slice(0, 5).map(String);
    }
    throw new Error('Invalid response shape from Groq API');
  } catch (error) {
    console.error('[Groq] Error generating subtasks:', error);
    return fallbackSteps;
  }
}
