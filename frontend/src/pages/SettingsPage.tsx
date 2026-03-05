import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

interface SettingsForm {
    jira: {
        projectKey: string;
        email: string;
        apiToken: string;
        baseUrl: string;
        issueType: string;
    };
    groq: {
        apiKey: string;
    };
}

const STORAGE_KEY = 'bugreporter_settings';

const defaultForm: SettingsForm = {
    jira: {
        projectKey: '',
        email: '',
        apiToken: '',
        baseUrl: '',
        issueType: 'Bug',
    },
    groq: {
        apiKey: '',
    },
};

function loadFromStorage(): SettingsForm {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) return { ...defaultForm, ...JSON.parse(raw) };
    } catch {
        // ignore
    }
    return { ...defaultForm };
}

function saveToStorage(settings: SettingsForm) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

function SettingsPage() {
    const navigate = useNavigate();

    const [form, setForm] = useState<SettingsForm>(defaultForm);
    const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const [testingJira, setTestingJira] = useState(false);
    const [jiraResult, setJiraResult] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const [testingGroq, setTestingGroq] = useState(false);
    const [groqResult, setGroqResult] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    // Load settings from localStorage on mount
    useEffect(() => {
        setForm(loadFromStorage());
    }, []);

    const updateJira = (field: keyof SettingsForm['jira'], value: string) => {
        setForm((prev) => ({
            ...prev,
            jira: { ...prev.jira, [field]: value },
        }));
    };

    const handleSave = () => {
        saveToStorage(form);
        setSaveMessage({ type: 'success', text: 'Settings saved successfully!' });
        setTimeout(() => setSaveMessage(null), 3000);
    };

    const handleTestJira = async () => {
        setTestingJira(true);
        setJiraResult(null);
        // Save first
        saveToStorage(form);
        try {
            const response = await axios.post('/api/test-jira', {
                jira: {
                    baseUrl: form.jira.baseUrl,
                    email: form.jira.email,
                    apiToken: form.jira.apiToken,
                },
            });
            if (response.data.success) {
                setJiraResult({ type: 'success', text: response.data.message });
            } else {
                setJiraResult({ type: 'error', text: response.data.error });
            }
        } catch (err: any) {
            setJiraResult({
                type: 'error',
                text: err.response?.data?.error || 'Jira connection test failed',
            });
        } finally {
            setTestingJira(false);
        }
    };

    const handleTestGroq = async () => {
        setTestingGroq(true);
        setGroqResult(null);
        // Save first
        saveToStorage(form);
        try {
            const response = await axios.post('/api/test-groq', {
                groqApiKey: form.groq.apiKey,
            });
            if (response.data.success) {
                setGroqResult({ type: 'success', text: response.data.message });
            } else {
                setGroqResult({ type: 'error', text: response.data.error });
            }
        } catch (err: any) {
            setGroqResult({
                type: 'error',
                text: err.response?.data?.error || 'Groq connection test failed',
            });
        } finally {
            setTestingGroq(false);
        }
    };

    return (
        <div className="page-container">
            {/* Header */}
            <div className="settings-header">
                <button className="btn-back settings-back" onClick={() => navigate('/')}>
                    ← Back
                </button>
                <h1 className="settings-title">Settings</h1>
            </div>

            {/* Settings Form */}
            <div className="card">
                {/* Jira Section */}
                <div className="card-header">
                    <span className="card-header-icon">🔗</span>
                    JIRA Connection Details
                </div>

                <div className="form-group">
                    <label className="form-label" htmlFor="jira-project">Project Key</label>
                    <input
                        type="text"
                        className="form-input"
                        id="jira-project"
                        placeholder="e.g. VWO"
                        value={form.jira.projectKey}
                        onChange={(e) => updateJira('projectKey', e.target.value)}
                    />
                </div>

                <div className="form-group">
                    <label className="form-label" htmlFor="jira-email">Email</label>
                    <input
                        type="email"
                        className="form-input"
                        id="jira-email"
                        placeholder="your-email@company.com"
                        value={form.jira.email}
                        onChange={(e) => updateJira('email', e.target.value)}
                    />
                </div>

                <div className="form-group">
                    <label className="form-label" htmlFor="jira-token">API Token</label>
                    <input
                        type="password"
                        className="form-input"
                        id="jira-token"
                        placeholder="Enter your Jira API token"
                        value={form.jira.apiToken}
                        onChange={(e) => updateJira('apiToken', e.target.value)}
                    />
                </div>

                <div className="form-group">
                    <label className="form-label" htmlFor="jira-url">JIRA Connection URL</label>
                    <input
                        type="url"
                        className="form-input"
                        id="jira-url"
                        placeholder="https://your-domain.atlassian.net"
                        value={form.jira.baseUrl}
                        onChange={(e) => updateJira('baseUrl', e.target.value)}
                    />
                </div>

                <div className="form-group">
                    <label className="form-label" htmlFor="jira-issue-type">Issue Type</label>
                    <input
                        type="text"
                        className="form-input"
                        id="jira-issue-type"
                        placeholder="Bug"
                        value={form.jira.issueType}
                        onChange={(e) => updateJira('issueType', e.target.value)}
                    />
                </div>

                {/* Jira test result */}
                {jiraResult && (
                    <div className={`status-message ${jiraResult.type}`}>
                        <span className="status-icon">{jiraResult.type === 'success' ? '✅' : '❌'}</span>
                        <div className="status-content">{jiraResult.text}</div>
                    </div>
                )}

                <hr style={{ border: 'none', borderTop: '1px solid var(--border-primary)', margin: '24px 0' }} />

                {/* Groq Section */}
                <div className="card-header">
                    <span className="card-header-icon">🤖</span>
                    GROQ API Key
                </div>

                <div className="form-group">
                    <label className="form-label" htmlFor="groq-key">API Key</label>
                    <input
                        type="password"
                        className="form-input"
                        id="groq-key"
                        placeholder="Enter your Groq API key"
                        value={form.groq.apiKey}
                        onChange={(e) => setForm((prev) => ({ ...prev, groq: { apiKey: e.target.value } }))}
                    />
                </div>

                {/* Groq test result */}
                {groqResult && (
                    <div className={`status-message ${groqResult.type}`}>
                        <span className="status-icon">{groqResult.type === 'success' ? '✅' : '❌'}</span>
                        <div className="status-content">{groqResult.text}</div>
                    </div>
                )}
            </div>

            {/* Action Buttons */}
            <div className="settings-actions">
                <button
                    className="btn btn-primary"
                    id="save-btn"
                    onClick={handleSave}
                >
                    💾 Save
                </button>

                <div className="test-buttons">
                    <button
                        className="btn btn-success"
                        id="test-jira-btn"
                        onClick={handleTestJira}
                        disabled={testingJira}
                    >
                        {testingJira ? (
                            <>
                                <span className="spinner" /> Testing...
                            </>
                        ) : (
                            '🔗 Test Jira Connection'
                        )}
                    </button>

                    <button
                        className="btn btn-success"
                        id="test-groq-btn"
                        onClick={handleTestGroq}
                        disabled={testingGroq}
                    >
                        {testingGroq ? (
                            <>
                                <span className="spinner" /> Testing...
                            </>
                        ) : (
                            '🤖 Test Groq Connection'
                        )}
                    </button>
                </div>
            </div>

            {/* Save result message */}
            {saveMessage && (
                <div className={`status-message ${saveMessage.type}`}>
                    <span className="status-icon">{saveMessage.type === 'success' ? '✅' : '❌'}</span>
                    <div className="status-content">{saveMessage.text}</div>
                </div>
            )}
        </div>
    );
}

export default SettingsPage;
