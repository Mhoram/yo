import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { Extension } from '@tiptap/core';
import type { Editor } from '@tiptap/core';

// A real editable-document editor (TipTap/ProseMirror), not a textarea with
// Markdown-insert buttons; that approach couldn't handle basic things like
// continuing a bulleted list on Enter, since it had no real concept of
// "list item" at all, just text with dashes in it. This gives correct list
// continuation, live formatting, and proper HTML output for free.

// TipTap's default Enter splits the text into a new <p> paragraph, which every
// mail client renders with extra vertical margin — i.e. a double line break.
// Email composers should behave like plain text: Enter = one line break.
// This swaps the two: Enter inserts a hard break (<br>), Shift+Enter starts a
// new paragraph. Lists, code blocks, blockquotes, and headings keep their
// normal Enter behaviour (splitting the block) so double-Enter in a blockquote
// still lifts the cursor out and Enter in a heading doesn't embed <br> in it,
// and in an empty block Enter falls through to the default too.
const EnterMakesLineBreaks = Extension.create({
  name: 'enterMakesLineBreaks',
  priority: 1000,
  addKeyboardShortcuts() {
    const keepDefault = (editor: Editor) =>
      editor.isActive('bulletList') ||
      editor.isActive('orderedList') ||
      editor.isActive('codeBlock') ||
      editor.isActive('blockquote') ||
      editor.isActive('heading') ||
      (editor.state.selection.$from.parent.isTextblock &&
        editor.state.selection.$from.parent.content.size === 0);

    return {
      Enter: ({ editor }) => {
        if (keepDefault(editor)) return false;
        return editor.commands.setHardBreak();
      },
      'Shift-Enter': ({ editor }) => {
        if (keepDefault(editor)) return false;
        return editor.commands.splitBlock();
      },
    };
  },
});

interface RichTextEditorProps {
  placeholder?: string;
  onUpdate: (html: string, text: string) => void;
  autoFocus?: boolean;
}

function ToolbarButton({
  active,
  onClick,
  title,
  className = '',
  children,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`rounded px-2 py-1 text-sm font-semibold ${
        active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function RichTextEditor({ placeholder, onUpdate, autoFocus }: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      EnterMakesLineBreaks,
      Link.configure({ openOnClick: false, autolink: true }),
      Placeholder.configure({ placeholder: placeholder ?? '' }),
    ],
    autofocus: autoFocus ?? false,
    editorProps: {
      attributes: {
        class: 'prose prose-sm prose-invert max-w-none min-h-[120px] focus:outline-none',
      },
    },
    onUpdate: ({ editor }) => onUpdate(editor.getHTML(), editor.getText()),
  });

  if (!editor) return null;

  function setLink() {
    const previousUrl = editor?.getAttributes('link').href as string | undefined;
    const url = window.prompt('Link URL', previousUrl ?? 'https://');
    if (url === null) return;
    if (url === '') {
      editor?.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor?.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  }

  return (
    <div className="rounded-md border border-border bg-background">
      <div className="flex flex-wrap items-center gap-1 border-b border-border p-2">
        <ToolbarButton
          active={editor.isActive('bold')}
          title="Bold"
          className="font-bold"
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          B
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive('italic')}
          title="Italic"
          className="italic"
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          I
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive('strike')}
          title="Strikethrough"
          className="line-through"
          onClick={() => editor.chain().focus().toggleStrike().run()}
        >
          S
        </ToolbarButton>
        <span className="mx-1 h-5 w-px bg-border" />
        <ToolbarButton
          active={editor.isActive('bulletList')}
          title="Bulleted list"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          List
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive('orderedList')}
          title="Numbered list"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          1. List
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive('blockquote')}
          title="Quote"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          Quote
        </ToolbarButton>
        <span className="mx-1 h-5 w-px bg-border" />
        <ToolbarButton active={editor.isActive('link')} title="Link" onClick={setLink}>
          Link
        </ToolbarButton>
      </div>
      <EditorContent editor={editor} className="px-3 py-2" />
    </div>
  );
}
