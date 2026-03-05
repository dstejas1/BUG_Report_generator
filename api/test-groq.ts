import type { VercelRequest, VercelResponse } from '@vercel/node';
import Groq from 'groq-sdk';

interface TestGroqBody {
    groqApiKey: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== 'POST') {
        return res.status(405).json({ success: false, error: 'Method not allowed' });
    }

    try {
        const body = req.body as TestGroqBody;

        if (!body.groqApiKey) {
            return res.status(400).json({
                success: false,
                error: 'Groq API key is not set. Please enter your API key first.',
            });
        }

        const groqClient = new Groq({ apiKey: body.groqApiKey });

        const completion = await groqClient.chat.completions.create({
            model: 'meta-llama/llama-4-scout-17b-16e-instruct',
            messages: [{ role: 'user', content: 'Reply with exactly: OK' }],
            temperature: 0,
            max_tokens: 10,
        });

        const responded = !!completion.choices[0]?.message?.content;

        if (responded) {
            return res.json({
                success: true,
                message: 'Groq API connection successful! Llama Scout model is ready.',
            });
        } else {
            return res.status(500).json({
                success: false,
                error: 'Groq API returned an unexpected response.',
            });
        }
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            error: `Groq connection failed: ${error.message}`,
        });
    }
}
