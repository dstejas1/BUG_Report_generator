import { useState, useRef, DragEvent, ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

interface AnalysisResult {
    issueKey: string;
    issueUrl: string;
    summary: string;
    description: string;
}

function MainPage() {
    const navigate = useNavigate();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [notes, setNotes] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<AnalysisResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [dragActive, setDragActive] = useState(false);

    const handleFile = (f: File) => {
        if (!f.type.startsWith('image/')) {
            setError('Please drop an image file (PNG, JPG, etc.)');
            return;
        }
        setFile(f);
        setError(null);
        setResult(null);
        const reader = new FileReader();
        reader.onload = (e) => setPreview(e.target?.result as string);
        reader.readAsDataURL(f);
    };

    const handleDragOver = (e: DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(true);
    };

    const handleDragLeave = (e: DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
    };

    const handleDrop = (e: DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        const droppedFile = e.dataTransfer.files[0];
        if (droppedFile) handleFile(droppedFile);
    };

    const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
        const selected = e.target.files?.[0];
        if (selected) handleFile(selected);
    };

    const handleRemoveFile = () => {
        setFile(null);
        setPreview(null);
        setResult(null);
        setError(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleSubmit = async () => {
        if (!file) {
            setError('Please drop a screenshot first.');
            return;
        }

        setLoading(true);
        setError(null);
        setResult(null);

        try {
            const formData = new FormData();
            formData.append('screenshot', file);
            formData.append('notes', notes);

            const response = await axios.post('/api/analyze', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                timeout: 120000, // 2 min timeout for AI analysis
            });

            if (response.data.success) {
                setResult(response.data.data);
            } else {
                setError(response.data.error || 'Unknown error occurred');
            }
        } catch (err: any) {
            const message =
                err.response?.data?.error ||
                err.message ||
                'Failed to analyze screenshot. Check your settings.';
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="page-container">
            {/* Header */}
            <div className="header">
                <h1 className="header-title">Bug Report Enhancer</h1>
                <button
                    className="btn btn-secondary"
                    id="settings-btn"
                    onClick={() => navigate('/settings')}
                >
                    ⚙ Settings
                </button>
            </div>

            {/* Drop Zone */}
            <div className="drop-zone-wrapper">
                <div
                    className={`drop-zone${dragActive ? ' active' : ''}${file ? ' has-file' : ''}`}
                    id="drop-zone"
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => !file && fileInputRef.current?.click()}
                >
                    {!file ? (
                        <>
                            <div className="drop-zone-icon">📸</div>
                            <div className="drop-zone-text">Drag and Drop Option</div>
                            <div className="drop-zone-hint">Drop a screenshot here or click to browse</div>
                        </>
                    ) : (
                        <>
                            {preview && (
                                <img
                                    src={preview}
                                    alt="Screenshot preview"
                                    className="drop-zone-preview"
                                />
                            )}
                            <div className="drop-zone-file-info">
                                <span className="drop-zone-filename">{file.name}</span>
                                <button
                                    className="drop-zone-remove"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleRemoveFile();
                                    }}
                                >
                                    ✕ Remove
                                </button>
                            </div>
                        </>
                    )}
                </div>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleFileInput}
                    id="file-input"
                />
            </div>

            {/* Additional Notes */}
            <input
                type="text"
                className="notes-input"
                id="notes-input"
                placeholder="Additional Notes."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
            />

            {/* Submit Button */}
            <div className="submit-area">
                <button
                    className="btn btn-primary"
                    id="analyze-btn"
                    onClick={handleSubmit}
                    disabled={loading || !file}
                >
                    {loading ? (
                        <>
                            <span className="spinner" /> Analyzing...
                        </>
                    ) : (
                        'Analyze and push to JIRA'
                    )}
                </button>
            </div>

            {/* Status Messages */}
            {loading && (
                <div className="status-message loading">
                    <span className="status-icon">⏳</span>
                    <div className="status-content">
                        Analyzing screenshot with AI and creating Jira ticket... This may take a moment.
                    </div>
                </div>
            )}

            {error && (
                <div className="status-message error">
                    <span className="status-icon">❌</span>
                    <div className="status-content">{error}</div>
                </div>
            )}

            {result && (
                <div className="status-message success">
                    <span className="status-icon">✅</span>
                    <div className="status-content">
                        <strong>Jira ticket created: {result.issueKey}</strong>
                        <br />
                        <a href={result.issueUrl} target="_blank" rel="noopener noreferrer">
                            Open in Jira →
                        </a>
                        <br />
                        <br />
                        <strong>Summary:</strong> {result.summary}
                    </div>
                </div>
            )}
        </div>
    );
}

export default MainPage;
