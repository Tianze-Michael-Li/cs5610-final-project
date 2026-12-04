"use client";

import { useEffect, useRef } from "react";
import DOMPurify from "dompurify";

const textStyles = "[&_p]:my-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:border-l-4 [&_blockquote]:pl-3";

function cleanHtml(html: string) {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ["p", "div", "br", "b", "strong", "i", "em", "u", "ul", "ol", "li", "blockquote", "h2", "h3"],
    ALLOWED_ATTR: [],
  });
}

export function RichText({ html, className = "" }: { html: string; className?: string }) {
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (content.current) content.current.innerHTML = cleanHtml(html);
  }, [html]);
  return <div ref={content} className={`${textStyles} break-words ${className}`} />;
}

export function RichTextEditor({ id, label, value, onChange, disabled = false }: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const editor = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const html = cleanHtml(value);
    if (editor.current && editor.current.innerHTML !== html) editor.current.innerHTML = html;
  }, [value]);

  const update = () => {
    if (disabled || !editor.current) return;
    const html = cleanHtml(editor.current.innerHTML);
    if (editor.current.innerHTML !== html) editor.current.innerHTML = html;
    onChange(html);
  };
  const format = (command: string) => {
    if (disabled || !editor.current || typeof document.execCommand !== "function") return;
    editor.current.focus();
    document.execCommand(command, false);
    update();
  };

  return (
    <div>
      <label htmlFor={id} id={`${id}-label`} className="mb-1 block font-medium"
        onClick={() => editor.current?.focus()}>{label}</label>
      <div className="overflow-hidden rounded border border-neutral-400">
        <div role="toolbar" aria-label={`${label} formatting`} className="flex flex-wrap gap-1 border-b bg-neutral-50 p-2">
          {[
            ["bold", "Bold", "B"],
            ["italic", "Italic", "I"],
            ["underline", "Underline", "U"],
            ["insertUnorderedList", "Bulleted list", "• List"],
            ["insertOrderedList", "Numbered list", "1. List"],
          ].map(([command, name, text]) => (
            <button key={command} type="button" disabled={disabled} aria-label={`${name} ${label}`}
              className={`rounded border border-neutral-300 bg-white px-3 py-1 text-sm disabled:opacity-50 ${command === "bold" ? "font-bold" : command === "italic" ? "italic" : command === "underline" ? "underline" : ""}`}
              onMouseDown={(event) => event.preventDefault()} onClick={() => format(command)}>{text}</button>
          ))}
        </div>
        <div id={id} ref={editor} role="textbox" aria-labelledby={`${id}-label`} aria-multiline="true"
          aria-disabled={disabled} contentEditable={!disabled} suppressContentEditableWarning
          className={`${textStyles} min-h-36 break-words p-3 outline-offset-[-2px]`}
          onInput={update}
          onDrop={(event) => event.preventDefault()}
          onPaste={(event) => {
            event.preventDefault();
            if (disabled) return;
            const text = event.clipboardData.getData("text/plain");
            if (typeof document.execCommand === "function") {
              document.execCommand("insertText", false, text);
            } else {
              const selection = window.getSelection();
              if (selection?.rangeCount) {
                const range = selection.getRangeAt(0);
                if (editor.current?.contains(range.commonAncestorContainer)) {
                  range.deleteContents();
                  const node = document.createTextNode(text);
                  range.insertNode(node);
                  range.setStartAfter(node);
                  range.collapse(true);
                  selection.removeAllRanges();
                  selection.addRange(range);
                }
              }
            }
            update();
          }} />
      </div>
    </div>
  );
}
