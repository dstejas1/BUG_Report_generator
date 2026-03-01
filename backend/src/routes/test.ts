import { Router, Request, Response } from 'express';
import { GroqService } from '../services/groqService';
import { JiraService } from '../services/jiraService';
import { loadSettings } from './settings';

const router = Router();

// POST /api/test-jira — test Jira connection
router.post('/test-jira', async (_req: Request, res: Response) => {
    try {
        const settings = loadSettings();

        if (!settings.jira.baseUrl || !settings.jira.email || !settings.jira.apiToken) {
            res.status(400).json({
                success: false,
                error: 'Jira connection details are incomplete. Please fill in the Base URL, Email, and API Token.',
            });
            return;
        }

        const jiraService = new JiraService({
            baseUrl: settings.jira.baseUrl,
            email: settings.jira.email,
            apiToken: settings.jira.apiToken,
            projectKey: settings.jira.projectKey,
            issueType: settings.jira.issueType,
        });

        const user = await jiraService.testConnection();
        res.json({
            success: true,
            message: `Connected successfully! Logged in as ${user.displayName} (${user.emailAddress})`,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            error: `Jira connection failed: ${error.message}`,
        });
    }
});

// POST /api/test-groq — test Groq API connection
router.post('/test-groq', async (_req: Request, res: Response) => {
    try {
        const settings = loadSettings();

        if (!settings.groq.apiKey) {
            res.status(400).json({
                success: false,
                error: 'Groq API key is not set. Please enter your API key first.',
            });
            return;
        }

        const groqService = new GroqService(settings.groq.apiKey);
        const isConnected = await groqService.testConnection();

        if (isConnected) {
            res.json({
                success: true,
                message: 'Groq API connection successful! Llama Scout model is ready.',
            });
        } else {
            res.status(500).json({
                success: false,
                error: 'Groq API returned an unexpected response.',
            });
        }
    } catch (error: any) {
        res.status(500).json({
            success: false,
            error: `Groq connection failed: ${error.message}`,
        });
    }
});

export { router as testRouter };
