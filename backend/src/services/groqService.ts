import Groq from 'groq-sdk';

export class GroqService {
    private client: Groq;
    private model = 'meta-llama/llama-4-scout-17b-16e-instruct';

    constructor(apiKey: string) {
        this.client = new Groq({ apiKey });
    }

    /**
     * Analyze a screenshot using Llama Scout vision model.
     * Takes a base64-encoded image and optional notes, returns a structured bug description.
     */
    async analyzeScreenshot(base64Image: string, mimeType: string, additionalNotes?: string): Promise<{
        summary: string;
        description: string;
    }> {
        const userContent: Array<{ type: string; text?: string; image_url?: { url: string } }> = [
            {
                type: 'text',
                text: `You are a QA expert analyzing a bug screenshot. Examine this screenshot carefully and generate a structured bug report.

Provide your response in the following format:
SUMMARY: [A concise one-line summary of the bug]
DESCRIPTION:
**Steps to Reproduce:**
[Numbered steps based on what you can see in the screenshot]

**Expected Behavior:**
[What should have happened]

**Actual Behavior:**
[What actually happened as seen in the screenshot]

**Environment:**
[Any environment details visible in the screenshot]

**Severity:**
[Critical/High/Medium/Low based on your assessment]

${additionalNotes ? `\n**Additional Context from Reporter:**\n${additionalNotes}` : ''}`,
            },
            {
                type: 'image_url',
                image_url: {
                    url: `data:${mimeType};base64,${base64Image}`,
                },
            },
        ];

        const completion = await this.client.chat.completions.create({
            model: this.model,
            messages: [
                {
                    role: 'user',
                    content: userContent as any,
                },
            ],
            temperature: 0.3,
            max_tokens: 2048,
        });

        const responseText = completion.choices[0]?.message?.content || '';

        // Parse the response to extract summary and description
        const summaryMatch = responseText.match(/SUMMARY:\s*(.+?)(?:\n|$)/);
        const descriptionMatch = responseText.match(/DESCRIPTION:\s*([\s\S]*)/);

        const summary = summaryMatch ? summaryMatch[1].trim() : 'Bug Report from Screenshot';
        const description = descriptionMatch ? descriptionMatch[1].trim() : responseText;

        return { summary, description };
    }

    /**
     * Quick test to verify the Groq API key is valid.
     */
    async testConnection(): Promise<boolean> {
        const completion = await this.client.chat.completions.create({
            model: this.model,
            messages: [
                {
                    role: 'user',
                    content: 'Reply with exactly: OK',
                },
            ],
            temperature: 0,
            max_tokens: 10,
        });

        return !!completion.choices[0]?.message?.content;
    }
}
