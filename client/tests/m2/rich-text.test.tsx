import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { RichText, RichTextEditor } from "@/app/(kambaz)/courses/[cid]/quizzes/RichTextEditor";

test("the editor keeps supported formatting while removing scripts and event attributes", () => {
  render(<RichTextEditor id="description" label="Description"
    value={'<p onclick="alert(1)"><strong>Read this</strong></p><script>alert(1)</script><img src=x onerror="alert(1)">'}
    onChange={() => {}} />);
  const editor = screen.getByRole("textbox", { name: "Description" });
  expect(editor.querySelector("strong")).toHaveTextContent("Read this");
  expect(editor.querySelector("script, img, [onclick], [onerror]")).toBeNull();
});

test("input emits formatted HTML after removing unsafe markup", () => {
  const change = vi.fn();
  render(<RichTextEditor id="question" label="Question" value="" onChange={change} />);
  const editor = screen.getByRole("textbox", { name: "Question" });
  editor.innerHTML = '<p style="color:red" onmouseover="alert(1)"><em>Which option?</em></p><iframe src="https://example.com"></iframe>';
  fireEvent.input(editor);
  expect(change).toHaveBeenLastCalledWith("<p><em>Which option?</em></p>");
  expect(editor.innerHTML).toBe("<p><em>Which option?</em></p>");
});

test("a new controlled value updates the editor without inserting untrusted elements", () => {
  const { rerender } = render(<RichTextEditor id="question" label="Question" value="<p>First</p>" onChange={() => {}} />);
  rerender(<RichTextEditor id="question" label="Question" value="<ul><li>Second</li></ul><svg onload='alert(1)'></svg>" onChange={() => {}} />);
  const editor = screen.getByRole("textbox", { name: "Question" });
  expect(editor.querySelector("li")).toHaveTextContent("Second");
  expect(editor.querySelector("svg")).toBeNull();
});

test("the read-only view also sanitizes HTML returned by an API", () => {
  const { container } = render(<RichText html={'<p><b>Instructions</b></p><a href="javascript:alert(1)">Link text</a><style>body{display:none}</style>'} />);
  expect(container.querySelector("b")).toHaveTextContent("Instructions");
  expect(container).toHaveTextContent("Link text");
  expect(container.querySelector("a, style")).toBeNull();
});

test("pasted text is inserted as text rather than HTML", () => {
  const change = vi.fn();
  render(<RichTextEditor id="question" label="Question" value="<p>Start</p>" onChange={change} />);
  const editor = screen.getByRole("textbox", { name: "Question" });
  const range = document.createRange();
  range.selectNodeContents(editor);
  range.collapse(false);
  const selection = window.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(range);
  fireEvent.paste(editor, { clipboardData: { getData: () => "<strong>plain text</strong>" } });
  expect(editor).toHaveTextContent("Start<strong>plain text</strong>");
  expect(editor.querySelector("strong")).toBeNull();
  expect(change.mock.lastCall?.[0]).toContain("&lt;strong&gt;plain text&lt;/strong&gt;");
});
