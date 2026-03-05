import type { VercelRequest, VercelResponse } from '@vercel/node';
import fetch from 'node-fetch';

interface TestJiraBody {
    jira: {
        baseUrl: string;
        email: string;
        apiToken: string;
    };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== 'POST') {
        return res.status(405).json({ success: false, error: 'Method not allowed' });
    }

    try {
        const body = req.body as TestJiraBody;

        if (!body.jira?.baseUrl || !body.jira?.email || !body.jira?.apiToken) {
            return res.status(400).json({
                success: false,
                error: 'Jira connection details are incomplete. Please fill in the Base URL, Email, and API Token.',
            });
        }

        const jiraBaseUrl = body.jira.baseUrl.replace(/\/+$/, '');
        const authHeader = `Basic ${Buffer.from(`${body.jira.email}:${body.jira.apiToken}`).toString('base64')}`;

        const response = await fetch(`${jiraBaseUrl}/rest/api/3/myself`, {
            method: 'GET',
            headers: {
                Authorization: authHeader,
                Accept: 'application/json',
            },
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Jira connection failed (${response.status}): ${errorText}`);
        }

        const data = (await response.json()) as { displayName: string; emailAddress: string };

        return res.json({
            success: true,
            message: `Connected successfully! Logged in as ${data.displayName} (${data.emailAddress})`,
        });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            error: `Jira connection failed: ${error.message}`,
        });
    }
}
