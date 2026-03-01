import fetch from 'node-fetch';
import FormData from 'form-data';

export class JiraService {
    private baseUrl: string;
    private email: string;
    private apiToken: string;
    private projectKey: string;
    private issueType: string;

    constructor(config: {
        baseUrl: string;
        email: string;
        apiToken: string;
        projectKey: string;
        issueType: string;
    }) {
        // Ensure baseUrl doesn't have trailing slash
        this.baseUrl = config.baseUrl.replace(/\/+$/, '');
        this.email = config.email;
        this.apiToken = config.apiToken;
        this.projectKey = config.projectKey;
        this.issueType = config.issueType;
    }

    private get authHeader(): string {
        const credentials = Buffer.from(`${this.email}:${this.apiToken}`).toString('base64');
        return `Basic ${credentials}`;
    }

    /**
     * Create a new Jira issue with the given summary and description.
     */
    async createIssue(summary: string, description: string): Promise<{ key: string; id: string; url: string }> {
        const url = `${this.baseUrl}/rest/api/3/issue`;

        const body = {
            fields: {
                project: {
                    key: this.projectKey,
                },
                summary: summary,
                description: {
                    type: 'doc',
                    version: 1,
                    content: [
                        {
                            type: 'paragraph',
                            content: [
                                {
                                    type: 'text',
                                    text: description,
                                },
                            ],
                        },
                    ],
                },
                issuetype: {
                    name: this.issueType,
                },
            },
        };

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Authorization': this.authHeader,
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            body: JSON.stringify(body),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Jira create issue failed (${response.status}): ${errorText}`);
        }

        const data = (await response.json()) as { key: string; id: string; self: string };
        return {
            key: data.key,
            id: data.id,
            url: `${this.baseUrl}/browse/${data.key}`,
        };
    }

    /**
     * Attach a file (screenshot) to an existing Jira issue.
     */
    async addAttachment(issueKey: string, fileBuffer: Buffer, filename: string): Promise<void> {
        const url = `${this.baseUrl}/rest/api/3/issue/${issueKey}/attachments`;

        const form = new FormData();
        form.append('file', fileBuffer, {
            filename: filename,
            contentType: 'image/png',
        });

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Authorization': this.authHeader,
                'X-Atlassian-Token': 'no-check',
                ...form.getHeaders(),
            },
            body: form,
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Jira attach file failed (${response.status}): ${errorText}`);
        }
    }

    /**
     * Test the Jira connection by calling /myself endpoint.
     */
    async testConnection(): Promise<{ displayName: string; emailAddress: string }> {
        const url = `${this.baseUrl}/rest/api/3/myself`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': this.authHeader,
                'Accept': 'application/json',
            },
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Jira connection failed (${response.status}): ${errorText}`);
        }

        const data = (await response.json()) as { displayName: string; emailAddress: string };
        return {
            displayName: data.displayName,
            emailAddress: data.emailAddress,
        };
    }
}
