import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { Settings, defaultSettings } from '../types';

const router = Router();
const SETTINGS_FILE = path.join(__dirname, '..', '..', 'settings.json');

function loadSettings(): Settings {
    try {
        if (fs.existsSync(SETTINGS_FILE)) {
            const data = fs.readFileSync(SETTINGS_FILE, 'utf-8');
            return JSON.parse(data) as Settings;
        }
    } catch (error) {
        console.error('Error loading settings:', error);
    }
    return { ...defaultSettings };
}

function saveSettings(settings: Settings): void {
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf-8');
}

// GET /api/settings — load saved settings
router.get('/settings', (_req: Request, res: Response) => {
    try {
        const settings = loadSettings();
        // Mask sensitive fields for the response
        const masked = {
            ...settings,
            jira: {
                ...settings.jira,
                apiToken: settings.jira.apiToken ? '••••••••' : '',
            },
            groq: {
                apiKey: settings.groq.apiKey ? '••••••••' : '',
            },
        };
        res.json({
            success: true, settings: masked, hasCredentials: {
                jiraToken: !!settings.jira.apiToken,
                groqKey: !!settings.groq.apiKey,
            }
        });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// GET /api/settings/raw — load raw settings (internal use only, for services)
router.get('/settings/raw', (_req: Request, res: Response) => {
    try {
        const settings = loadSettings();
        res.json({ success: true, settings });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// POST /api/settings — save settings
router.post('/settings', (req: Request, res: Response) => {
    try {
        const currentSettings = loadSettings();
        const incoming = req.body as Partial<Settings>;

        // Merge incoming settings, keeping existing tokens if masked value sent
        const newSettings: Settings = {
            jira: {
                projectKey: incoming.jira?.projectKey ?? currentSettings.jira.projectKey,
                email: incoming.jira?.email ?? currentSettings.jira.email,
                apiToken: incoming.jira?.apiToken === '••••••••'
                    ? currentSettings.jira.apiToken
                    : (incoming.jira?.apiToken ?? currentSettings.jira.apiToken),
                baseUrl: incoming.jira?.baseUrl ?? currentSettings.jira.baseUrl,
                issueType: incoming.jira?.issueType ?? currentSettings.jira.issueType,
            },
            groq: {
                apiKey: incoming.groq?.apiKey === '••••••••'
                    ? currentSettings.groq.apiKey
                    : (incoming.groq?.apiKey ?? currentSettings.groq.apiKey),
            },
        };

        saveSettings(newSettings);
        res.json({ success: true, message: 'Settings saved successfully' });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

export { router as settingsRouter, loadSettings };
