"use client";

import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

/** Renders assistant text as GitHub-flavoured markdown (styles in globals.css `.md`). */
export function MarkdownMessage({ content }: { content: string }) {
  return (
    <div className="md text-[0.95rem]">
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: (props) => (
            <a {...props} target="_blank" rel="noopener noreferrer" />
          ),
        }}
      >
        {content}
      </Markdown>
    </div>
  );
}
