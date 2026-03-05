import type { VercelRequest, VercelResponse } from '@vercel/node';
import Groq from 'groq-sdk';
import fetch from 'node-fetch';
import FormData from 'form-data';

export const config = {
    api: {
        bodyParser: {
            sizeLimit: '25mb',
        },
    },
};

interface AnalyzeRequestBody {
    screenshot: string; // base64
    mimeType: string;
    notes?: string;
    groqApiKey: string;
    jira: {
        baseUrl: string;
        email: string;
        apiToken: string;
        projectKey: string;
        issueType: string;
    };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== 'POST') {
        return res.status(405).json({ success: false, error: 'Method not allowed' });
    }

    try {
        const body = req.body as AnalyzeRequestBody;

        if (!body.screenshot) {
            return res.status(400).json({ success: false, error: 'No screenshot provided' });
        }
        if (!body.groqApiKey) {
            return res.status(400).json({
                success: false,
                error: 'Groq API key not configured. Please go to Settings and add your Groq API key.',
            });
        }
        if (!body.jira?.baseUrl || !body.jira?.email || !body.jira?.apiToken || !body.jira?.projectKey) {
            return res.status(400).json({
                success: false,
                error: 'Jira settings not configured. Please go to Settings and complete your Jira configuration.',
            });
        }

        const MODEL = 'meta-llama/llama-4-scout-17b-16e-instruct';

        // Step 1: Analyze screenshot with Groq
        console.log('Analyzing screenshot with Groq Llama Scout...');
        const groqClient = new Groq({ apiKey: body.groqApiKey });

        const userContent: any[] = [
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

${body.notes ? `\n**Additional Context from Reporter:**\n${body.notes}` : ''}`,
            },
            {
                type: 'image_url',
                image_url: {
                    url: `data:${body.mimeType};base64,${body.screenshot}`,
                },
            },
        ];

        const completion = await groqClient.chat.completions.create({
            model: MODEL,
            messages: [{ role: 'user', content: userContent }],
            temperature: 0.3,
            max_tokens: 2048,
        });

        const responseText = completion.choices[0]?.message?.content || '';
        const summaryMatch = responseText.match(/SUMMARY:\s*(.+?)(?:\n|$)/);
        const descriptionMatch = responseText.match(/DESCRIPTION:\s*([\s\S]*)/);
        const summary = summaryMatch ? summaryMatch[1].trim() : 'Bug Report from Screenshot';
        const description = descriptionMatch ? descriptionMatch[1].trim() : responseText;

        console.log(`Analysis complete: ${summary}`);

        // Step 2: Create Jira issue
        const jiraBaseUrl = body.jira.baseUrl.replace(/\/+$/, '');
        const authHeader = `Basic ${Buffer.from(`${body.jira.email}:${body.jira.apiToken}`).toString('base64')}`;

        const issueResponse = await fetch(`${jiraBaseUrl}/rest/api/3/issue`, {
            method: 'POST',
            headers: {
                Authorization: authHeader,
                'Content-Type': 'application/json',
                Accept: 'application/json',
            },
            body: JSON.stringify({
                fields: {
                    project: { key: body.jira.projectKey },
                    summary,
                    description: {
                        type: 'doc',
                        version: 1,
                        content: [{ type: 'paragraph', content: [{ type: 'text', text: description }] }],
                    },
                    issuetype: { name: body.jira.issueType || 'Bug' },
                },
            }),
        });

        if (!issueResponse.ok) {
            const errorText = await issueResponse.text();
            throw new Error(`Jira create issue failed (${issueResponse.status}): ${errorText}`);
        }

        const issueData = (await issueResponse.json()) as { key: string; id: string };
        const issueKey = issueData.key;
        console.log(`Jira issue created: ${issueKey}`);

        // Step 3: Attach screenshot to Jira issue
        const imageBuffer = Buffer.from(body.screenshot, 'base64');
        const form = new FormData();
        form.append('file', imageBuffer, {
            filename: `screenshot-${Date.now()}.png`,
            contentType: body.mimeType || 'image/png',
        });

        const attachResponse = await fetch(`${jiraBaseUrl}/rest/api/3/issue/${issueKey}/attachments`, {
            method: 'POST',
            headers: {
                Authorization: authHeader,
                'X-Atlassian-Token': 'no-check',
                ...form.getHeaders(),
            },
            body: form,
        });

        if (!attachResponse.ok) {
            console.warn(`Screenshot attachment failed: ${attachResponse.status}`);
            // Don't fail the whole request for attachment failure
        }

        return res.json({
            success: true,
            data: {
                issueKey,
                issueUrl: `${jiraBaseUrl}/browse/${issueKey}`,
                summary,
                description,
            },
        });
    } catch (error: any) {
        console.error('Analyze error:', error);
        return res.status(500).json({
            success: false,
            error: error.message || 'An unexpected error occurred',
        });
    }
}
