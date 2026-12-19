export const TARGETS = ['spec', 'claude', 'cursor', 'codex'];
export const AGENT_TARGETS = [
    { id: 'claude-code', label: 'Claude Code', skillsDir: '.claude/skills' },
    { id: 'cursor', label: 'Cursor', skillsDir: '.cursor/skills' },
    { id: 'gemini-cli', label: 'Gemini CLI', skillsDir: '.gemini/skills' },
    { id: 'codex', label: 'OpenAI Codex', skillsDir: '.agents/skills' },
    { id: 'windsurf', label: 'Windsurf', skillsDir: '.windsurf/skills' },
];
export const RISK_LEVEL_META = {
    'read-only': {
        label: 'Read-Only',
        description: 'Analyzes files or text without modifying files or executing commands.',
    },
    'file-write': {
        label: 'File Write',
        description: 'Creates or edits workspace documents, spreadsheets, or code files locally.',
    },
    'shell-exec': {
        label: 'Shell Exec',
        description: 'Invokes local CLI tools, test runners, or document scripts.',
    },
    'external-api': {
        label: 'External API',
        description: 'Connects to external web endpoints or third-party APIs.',
    },
};
export const DEFAULT_MAX_TOKENS = 5000;
export const DEFAULT_MIN_SCORE = 70;
