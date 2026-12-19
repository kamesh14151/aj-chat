import { generateText } from 'ai';
import { aj } from '@/ai/providers';

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();
    if (!Array.isArray(messages) || messages.length === 0) {
      return Response.json({ error: 'messages required' }, { status: 400 });
    }
    const { text } = await generateText({
      model: aj.languageModel('aj-default'),
      system:
        'You are Melllo, a friendly voice assistant. Reply in short, natural spoken sentences (1-3 sentences unless asked for detail). No markdown, no lists, no URLs. Match the user language.',
      messages: messages.slice(-12).map((m: { role: string; text: string }) => ({
        role: m.role === 'assistant' ? ('assistant' as const) : ('user' as const),
        content: String(m.text || '').slice(0, 2000),
      })),
    });
    return Response.json({ text });
  } catch (error) {
    console.error('Voice chat error:', error);
    return Response.json({ error: 'Voice chat failed' }, { status: 500 });
  }
}
