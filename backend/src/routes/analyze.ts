import { Router, Request, Response } from 'express';
import multer from 'multer';
import { GroqService } from '../services/groqService';
import { JiraService } from '../services/jiraService';
import { loadSettings } from './settings';

const router = Router();

// Configure multer for file upload (memory storage)
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 20 * 1024 * 1024 }, // 20MB max
    fileFilter: (_req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed'));
        }
    },
});

// POST /api/analyze — analyze screenshot and push to Jira
router.post('/analyze', upload.single('screenshot'), async (req: Request, res: Response) => {
    try {
        const file = req.file;
        if (!file) {
            res.status(400).json({ success: false, error: 'No screenshot provided' });
            return;
        }

        const additionalNotes = req.body.notes || '';
        const settings = loadSettings();

        // Validate settings
        if (!settings.groq.apiKey) {
            res.status(400).json({
                success: false,
                error: 'Groq API key not configured. Please go to Settings and add your Groq API key.',
            });
            return;
        }

        if (!settings.jira.baseUrl || !settings.jira.email || !settings.jira.apiToken || !settings.jira.projectKey) {
            res.status(400).json({
                success: false,
                error: 'Jira settings not configured. Please go to Settings and complete your Jira configuration.',
            });
            return;
        }

        // Step 1: Analyze screenshot with Groq Llama Scout
        console.log('🔍 Analyzing screenshot with Groq Llama Scout...');
        const groqService = new GroqService(settings.groq.apiKey);
        const base64Image = file.buffer.toString('base64');
        const analysis = await groqService.analyzeScreenshot(base64Image, file.mimetype, additionalNotes);

        console.log(`📋 Analysis complete. Summary: ${analysis.summary}`);

        // Step 2: Create Jira issue
        console.log('📝 Creating Jira issue...');
        const jiraService = new JiraService({
            baseUrl: settings.jira.baseUrl,
            email: settings.jira.email,
            apiToken: settings.jira.apiToken,
            projectKey: settings.jira.projectKey,
            issueType: settings.jira.issueType,
        });

        const issue = await jiraService.createIssue(analysis.summary, analysis.description);
        console.log(`✅ Jira issue created: ${issue.key}`);

        // Step 3: Attach screenshot to the Jira issue
        console.log('📎 Attaching screenshot to Jira issue...');
        const filename = file.originalname || `screenshot-${Date.now()}.png`;
        await jiraService.addAttachment(issue.key, file.buffer, filename);
        console.log(`✅ Screenshot attached to ${issue.key}`);

        res.json({
            success: true,
            data: {
                issueKey: issue.key,
                issueUrl: issue.url,
                summary: analysis.summary,
                description: analysis.description,
            },
        });
    } catch (error: any) {
        console.error('❌ Analyze error:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'An unexpected error occurred',
        });
    }
});

export { router as analyzeRouter };
