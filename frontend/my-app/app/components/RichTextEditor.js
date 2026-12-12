'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useDashboard } from './DashboardContext';

const BLOCKED_TAGS = new Set([
  'script',
  'iframe',
  'object',
  'embed',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'meta',
  'link',
  'style',
]);

function isSafeUrl(url, allowMailAndRelative = true) {
  const trimmed = String(url || '').trim();
  if (!trimmed) return false;
  if (allowMailAndRelative && (trimmed.startsWith('/') || trimmed.startsWith('#'))) {
    return true;
  }
  return /^(https?:|mailto:)/i.test(trimmed);
}

export function sanitizeRichHtml(rawHtml) {
  if (!rawHtml || typeof rawHtml !== 'string') return '';
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return rawHtml
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/\son\w+\s*=\s*(['"]).*?\1/gi, '');
  }

  const doc = new DOMParser().parseFromString(rawHtml, 'text/html');

  const walk = (node) => {
    const children = Array.from(node.children || []);
    for (const child of children) {
      const tag = child.tagName.toLowerCase();
      if (BLOCKED_TAGS.has(tag)) {
        child.remove();
        continue;
      }

      for (const attr of Array.from(child.attributes)) {
        const name = attr.name.toLowerCase();
        const val = attr.value || '';
        if (name.startsWith('on') || name === 'srcdoc') {
          child.removeAttribute(attr.name);
        } else if ((name === 'href' || name === 'src') && !isSafeUrl(val, name === 'href')) {
          child.removeAttribute(attr.name);
        }
      }

      if (tag === 'a' && child.getAttribute('target') === '_blank') {
        child.setAttribute('rel', 'noopener noreferrer');
      }

      walk(child);
    }
  };

  walk(doc.body);
  return doc.body.innerHTML;
}

function ToolbarButton({ title, active = false, disabled = false, isDark, onClick, children }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
        active
          ? 'bg-indigo-600 text-white shadow-sm'
          : isDark
            ? 'text-slate-200 hover:bg-white/10'
            : 'text-slate-700 hover:bg-slate-200/70'
      }`}
    >
      {children}
    </button>
  );
}

export default function RichTextEditor({
  value = '',
  onChange,
  placeholder = 'Start typing your content...',
  minHeight = 200,
}) {
  const { isDark } = useDashboard();
  const editorRef = useRef(null);
  const lastEmittedRef = useRef(null);
  const savedRangeRef = useRef(null);

  const [sourceMode, setSourceMode] = useState(false);
  const [sourceValue, setSourceValue] = useState(value || '');
  const [showLinkBox, setShowLinkBox] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkError, setLinkError] = useState('');
  const [blockTag, setBlockTag] = useState('P');
  const [textColor, setTextColor] = useState('#111827');

  useEffect(() => {
    const incoming = value || '';
    if (!sourceMode && editorRef.current && incoming !== lastEmittedRef.current) {
      const clean = sanitizeRichHtml(incoming);
      if (editorRef.current.innerHTML !== clean) {
        editorRef.current.innerHTML = clean;
      }
      lastEmittedRef.current = incoming;
    }
  }, [value, sourceMode]);

  const emitHtml = (raw) => {
    const clean = sanitizeRichHtml(raw);
    const normalized = clean === '<br>' ? '' : clean;
    lastEmittedRef.current = normalized;
    onChange?.(normalized);
  };

  const exec = (command, commandValue = null) => {
    if (sourceMode || !editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, commandValue);
    emitHtml(editorRef.current.innerHTML);
  };

  const handleBlockChange = (tag) => {
    setBlockTag(tag);
    exec('formatBlock', tag === 'P' ? 'p' : tag.toLowerCase());
  };

  const openLinkPopover = () => {
    if (sourceMode) return;
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
    setLinkUrl('https://');
    setLinkError('');
    setShowLinkBox((prev) => !prev);
  };

  const applyLink = () => {
    const trimmed = linkUrl.trim();
    if (!isSafeUrl(trimmed, true)) {
      setLinkError('Use a valid http://, https://, mailto:, or / path');
      return;
    }
    if (editorRef.current) {
      editorRef.current.focus();
      const sel = window.getSelection();
      if (savedRangeRef.current && sel) {
        sel.removeAllRanges();
        sel.addRange(savedRangeRef.current);
      }
      document.execCommand('createLink', false, trimmed);
      emitHtml(editorRef.current.innerHTML);
    }
    setShowLinkBox(false);
    setLinkError('');
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const html = e.clipboardData?.getData('text/html');
    const text = e.clipboardData?.getData('text/plain') || '';
    if (html) {
      const clean = sanitizeRichHtml(html);
      document.execCommand('insertHTML', false, clean);
    } else {
      document.execCommand('insertText', false, text);
    }
    if (editorRef.current) emitHtml(editorRef.current.innerHTML);
  };

  const toggleSourceMode = () => {
    if (!sourceMode) {
      setSourceValue(editorRef.current ? editorRef.current.innerHTML : value || '');
      setShowLinkBox(false);
      setSourceMode(true);
    } else {
      const clean = sanitizeRichHtml(sourceValue);
      lastEmittedRef.current = clean;
      onChange?.(clean);
      setSourceMode(false);
      requestAnimationFrame(() => {
        if (editorRef.current) {
          editorRef.current.innerHTML = clean;
        }
      });
    }
  };

  const stats = useMemo(() => {
    const raw = sourceMode ? sourceValue : value || '';
    const plain = raw.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').trim();
    const words = plain ? plain.split(/\s+/).filter(Boolean).length : 0;
    return { words, chars: plain.length };
  }, [value, sourceMode, sourceValue]);

  const wrapperClass = isDark
    ? 'border-white/15 bg-slate-900/75 text-slate-100'
    : 'border-slate-300 bg-white text-slate-900';
  const toolbarClass = isDark
    ? 'border-white/10 bg-slate-800/80'
    : 'border-slate-200 bg-slate-50/90';
  const dividerClass = isDark ? 'bg-white/10' : 'bg-slate-300';

  return (
    <div className={`rounded-xl border overflow-hidden transition-colors ${wrapperClass}`}>
      <div className={`flex flex-wrap items-center gap-1 px-2.5 py-2 border-b ${toolbarClass}`}>
        <select
          aria-label="Block format"
          disabled={sourceMode}
          value={blockTag}
          onChange={(e) => handleBlockChange(e.target.value)}
          className={`px-2 py-1 rounded-lg border text-xs font-semibold outline-none mr-1 cursor-pointer disabled:opacity-40 ${
            isDark
              ? 'bg-slate-900 border-white/15 text-slate-200'
              : 'bg-white border-slate-300 text-slate-700'
          }`}
        >
          <option value="P">Paragraph</option>
          <option value="H1">Heading 1</option>
          <option value="H2">Heading 2</option>
          <option value="H3">Heading 3</option>
          <option value="BLOCKQUOTE">Quote</option>
        </select>

        <span className={`w-px h-5 mx-1 ${dividerClass}`} />

        <ToolbarButton title="Bold" isDark={isDark} disabled={sourceMode} onClick={() => exec('bold')}>
          <span className="font-bold">B</span>
        </ToolbarButton>
        <ToolbarButton title="Italic" isDark={isDark} disabled={sourceMode} onClick={() => exec('italic')}>
          <span className="italic font-serif">I</span>
        </ToolbarButton>
        <ToolbarButton title="Underline" isDark={isDark} disabled={sourceMode} onClick={() => exec('underline')}>
          <span className="underline">U</span>
        </ToolbarButton>
        <ToolbarButton title="Strikethrough" isDark={isDark} disabled={sourceMode} onClick={() => exec('strikeThrough')}>
          <span className="line-through">S</span>
        </ToolbarButton>

        <label
          title="Text color"
          className={`inline-flex items-center gap-1 px-1.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
            sourceMode ? 'opacity-40 pointer-events-none' : isDark ? 'hover:bg-white/10' : 'hover:bg-slate-200/70'
          }`}
        >
          <span>A</span>
          <input
            type="color"
            aria-label="Text color"
            value={textColor}
            disabled={sourceMode}
            onChange={(e) => {
              setTextColor(e.target.value);
              exec('foreColor', e.target.value);
            }}
            className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
          />
        </label>

        <span className={`w-px h-5 mx-1 ${dividerClass}`} />

        <ToolbarButton title="Bulleted List" isDark={isDark} disabled={sourceMode} onClick={() => exec('insertUnorderedList')}>
          • List
        </ToolbarButton>
        <ToolbarButton title="Numbered List" isDark={isDark} disabled={sourceMode} onClick={() => exec('insertOrderedList')}>
          1. List
        </ToolbarButton>

        <span className={`w-px h-5 mx-1 ${dividerClass}`} />

        <ToolbarButton title="Align Left" isDark={isDark} disabled={sourceMode} onClick={() => exec('justifyLeft')}>
          Left
        </ToolbarButton>
        <ToolbarButton title="Align Center" isDark={isDark} disabled={sourceMode} onClick={() => exec('justifyCenter')}>
          Center
        </ToolbarButton>
        <ToolbarButton title="Align Right" isDark={isDark} disabled={sourceMode} onClick={() => exec('justifyRight')}>
          Right
        </ToolbarButton>

        <span className={`w-px h-5 mx-1 ${dividerClass}`} />

        <ToolbarButton title="Insert Link" isDark={isDark} active={showLinkBox} disabled={sourceMode} onClick={openLinkPopover}>
          Link
        </ToolbarButton>
        <ToolbarButton title="Remove Link" isDark={isDark} disabled={sourceMode} onClick={() => exec('unlink')}>
          Unlink
        </ToolbarButton>
        <ToolbarButton title="Divider Line" isDark={isDark} disabled={sourceMode} onClick={() => exec('insertHorizontalRule')}>
          ―
        </ToolbarButton>
        <ToolbarButton title="Clear Formatting" isDark={isDark} disabled={sourceMode} onClick={() => exec('removeFormat')}>
          Clear
        </ToolbarButton>

        <span className={`w-px h-5 mx-1 ${dividerClass}`} />

        <ToolbarButton title="Undo" isDark={isDark} disabled={sourceMode} onClick={() => exec('undo')}>
          ↶
        </ToolbarButton>
        <ToolbarButton title="Redo" isDark={isDark} disabled={sourceMode} onClick={() => exec('redo')}>
          ↷
        </ToolbarButton>

        <div className="ml-auto">
          <ToolbarButton title="Toggle HTML Source" isDark={isDark} active={sourceMode} onClick={toggleSourceMode}>
            &lt;/&gt; Source
          </ToolbarButton>
        </div>
      </div>

      {showLinkBox && !sourceMode && (
        <div className={`flex flex-wrap items-center gap-2 px-3 py-2 border-b text-xs ${toolbarClass}`}>
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => {
              setLinkUrl(e.target.value);
              if (linkError) setLinkError('');
            }}
            placeholder="https://example.com"
            className={`flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg border text-xs outline-none ${
              isDark
                ? 'bg-slate-900 border-white/15 text-slate-100'
                : 'bg-white border-slate-300 text-slate-900'
            }`}
          />
          <button
            type="button"
            onClick={applyLink}
            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold cursor-pointer"
          >
            Insert
          </button>
          <button
            type="button"
            onClick={() => setShowLinkBox(false)}
            className={`px-2.5 py-1.5 rounded-lg border font-semibold cursor-pointer ${
              isDark ? 'border-white/15 text-slate-300' : 'border-slate-300 text-slate-600'
            }`}
          >
            Cancel
          </button>
          {linkError && <span className="text-rose-500 font-medium w-full">{linkError}</span>}
        </div>
      )}

      {sourceMode ? (
        <textarea
          aria-label="HTML source editor"
          value={sourceValue}
          onChange={(e) => {
            const raw = e.target.value;
            setSourceValue(raw);
            lastEmittedRef.current = raw;
            onChange?.(sanitizeRichHtml(raw));
          }}
          style={{ minHeight }}
          className={`w-full p-3.5 font-mono text-xs outline-none resize-y ${
            isDark ? 'bg-slate-950/70 text-emerald-300' : 'bg-slate-50 text-slate-800'
          }`}
          placeholder="<p>Write HTML...</p>"
        />
      ) : (
        <div className="relative">
          {!value && (
            <div className="pointer-events-none absolute top-3.5 left-4 text-sm text-slate-400">
              {placeholder}
            </div>
          )}
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={(e) => emitHtml(e.currentTarget.innerHTML)}
            onBlur={(e) => emitHtml(e.currentTarget.innerHTML)}
            onPaste={handlePaste}
            style={{ minHeight }}
            className={`p-3.5 sm:p-4 text-sm outline-none leading-relaxed overflow-y-auto max-h-[420px] [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:my-2 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:my-2 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:my-1.5 [&_p]:my-1.5 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:my-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:my-2 [&_blockquote]:border-l-4 [&_blockquote]:border-indigo-500 [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:my-2 [&_a]:text-indigo-500 [&_a]:underline [&_hr]:my-3 [&_hr]:border-slate-300 dark:[&_hr]:border-white/15`}
          />
        </div>
      )}

      <div className={`flex items-center justify-between px-3 py-1.5 border-t text-[11px] ${
        isDark ? 'border-white/10 text-slate-400 bg-slate-800/40' : 'border-slate-200 text-slate-500 bg-slate-50/70'
      }`}>
        <span>{sourceMode ? 'HTML Source Mode' : 'Visual Editor'}</span>
        <span>{stats.words} words · {stats.chars} chars</span>
      </div>
    </div>
  );
}
