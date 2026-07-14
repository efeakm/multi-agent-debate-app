import { useTheme } from '../context/ThemeContext';

export function ThemeToggle() {
    const { theme, toggleTheme } = useTheme();

    return (
        <button
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="fixed top-4 right-4 z-50 w-10 h-10 rounded-full bg-surface border border-border shadow-sm flex items-center justify-center text-ink-muted hover:text-ink transition-colors"
        >
            {theme === 'dark' ? '☀' : '☾'}
        </button>
    );
}

export default ThemeToggle;
