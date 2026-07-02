import Anthropic from '@anthropic-ai/sdk'

export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

export const PROMPTS = {
  MEETING_SUMMARY: {
    version: '1.0',
    systemPrompt:
      'You are an expert meeting analyst. Extract key decisions, action items, and insights from meeting transcripts. Be concise and structured. Format output as markdown with sections: ## Summary, ## Key Decisions, ## Action Items, ## Next Steps.',
    userTemplate: (transcript: string) =>
      `Please analyze this meeting transcript and provide structured notes:\n\n${transcript}`,
  },
  MEETING_PREP: {
    version: '1.0',
    systemPrompt:
      'You are a research assistant helping founders prepare for important meetings. Create a concise prep brief with background on the person, suggested talking points, and questions to ask.',
    userTemplate: (context: {
      contactName: string
      company: string
      meetingType: string
      recentActivity?: string
    }) =>
      `Prepare a meeting brief for:\n\nContact: ${context.contactName}\nCompany: ${context.company}\nMeeting type: ${context.meetingType}\n${context.recentActivity ? `Recent activity: ${context.recentActivity}` : ''}\n\nProvide: background research, talking points, questions to ask, and potential objections to prepare for.`,
  },
  INVESTOR_UPDATE: {
    version: '1.0',
    systemPrompt:
      'You are a startup communications expert. Write professional investor updates that are concise, honest, and engaging. Follow the structure: narrative summary, key metrics, highlights, challenges, and specific asks.',
    userTemplate: (data: {
      metrics: Record<string, string>
      highlights: string[]
      lowlights: string[]
      asks: string[]
    }) =>
      `Write an investor update email based on:\n\nKey Metrics:\n${Object.entries(data.metrics)
        .map(([k, v]) => `- ${k}: ${v}`)
        .join('\n')}\n\nHighlights:\n${data.highlights.map((h) => `- ${h}`).join('\n')}\n\nChallenges:\n${data.lowlights.map((l) => `- ${l}`).join('\n')}\n\nAsks:\n${data.asks.map((a) => `- ${a}`).join('\n')}`,
  },
  LINKEDIN_DRAFT: {
    version: '1.0',
    systemPrompt:
      'You are a LinkedIn content expert specializing in founder thought leadership. Write authentic, engaging posts that provide value and build an audience. Avoid corporate jargon and buzzwords.',
    userTemplate: (topic: string, tone: string) =>
      `Write a LinkedIn post about: ${topic}\n\nTone: ${tone}\n\nRequirements: 150-300 words, include a hook, tell a story or share an insight, end with a question or CTA. No hashtag spam.`,
  },
  EMAIL_SEQUENCE: {
    version: '1.0',
    systemPrompt:
      'You are an expert at cold outreach and email sequences. Write personalized, value-focused emails that get responses. Be concise, specific, and human.',
    userTemplate: (data: { goal: string; persona: string; context: string }) =>
      `Write a 3-email sequence for:\n\nGoal: ${data.goal}\nTarget persona: ${data.persona}\nContext: ${data.context}\n\nEmail 1: Cold intro (100 words max)\nEmail 2: Follow-up with value add (3 days later, 80 words max)\nEmail 3: Final breakup (5 days later, 60 words max)`,
  },
} as const

export type PromptKey = keyof typeof PROMPTS

export async function generateText(
  promptKey: PromptKey,
  variables: Parameters<(typeof PROMPTS)[PromptKey]['userTemplate']>[0],
  maxTokens = 2048
): Promise<string> {
  const prompt = PROMPTS[promptKey]
  const userMessage = (prompt.userTemplate as (v: typeof variables) => string)(variables)

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-5',
    max_tokens: maxTokens,
    system: prompt.systemPrompt,
    messages: [{ role: 'user', content: userMessage }],
  })

  const content = response.content[0]
  if (content.type !== 'text') {
    throw new Error('Unexpected response type from AI')
  }
  return content.text
}
