import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";
import { cn } from "@/lib/utils";

/**
 * Sanitized markdown. When `repo` is given (owner/repo + branch), relative links and images
 * in a README are resolved against GitHub so they keep working.
 */
export function Markdown({
  children,
  className,
  repo,
}: {
  children: string;
  className?: string;
  repo?: { url: string; branch?: string };
}) {
  const transform = (url: string, key: string) => {
    const safe = defaultUrlTransform(url);
    if (!repo || !safe || /^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i.test(safe)) return safe;
    const branch = repo.branch ?? "HEAD";
    const path = safe.replace(/^\.?\//, "");
    if (key === "src") {
      const m = repo.url.match(/github\.com\/([^/]+)\/([^/]+)/);
      return m ? `https://raw.githubusercontent.com/${m[1]}/${m[2]}/${branch}/${path}` : safe;
    }
    return `${repo.url}/blob/${branch}/${path}`;
  };

  return (
    <div className={cn("prose-shed", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize]}
        urlTransform={transform}
        components={{
          a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
          // eslint-disable-next-line @next/next/no-img-element
          img: ({ node: _node, alt, ...props }) => <img alt={alt ?? ""} loading="lazy" {...props} />,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
