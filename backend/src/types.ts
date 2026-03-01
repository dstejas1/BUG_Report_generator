export interface Settings {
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

export const defaultSettings: Settings = {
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
