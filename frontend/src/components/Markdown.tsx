import ReactMarkdown from 'react-markdown';
import type { Components } from 'react-markdown';

const components: Components = {
    p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
    strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
    ul: ({ children }) => <ul className="list-disc pl-5 mb-3 space-y-1">{children}</ul>,
    ol: ({ children }) => <ol className="list-decimal pl-5 mb-3 space-y-1">{children}</ol>,
    li: ({ children }) => <li>{children}</li>,
    h1: ({ children }) => <h4 className="font-display font-bold text-base mt-4 mb-2 first:mt-0">{children}</h4>,
    h2: ({ children }) => <h4 className="font-display font-bold text-base mt-4 mb-2 first:mt-0">{children}</h4>,
    h3: ({ children }) => <h4 className="font-display font-bold text-base mt-4 mb-2 first:mt-0">{children}</h4>,
};

interface MarkdownProps {
    children: string;
}

export function Markdown({ children }: MarkdownProps) {
    return <ReactMarkdown components={components}>{children}</ReactMarkdown>;
}

export default Markdown;
