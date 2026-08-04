"use client";

import { useEffect, useRef, useImperativeHandle, forwardRef } from "react";
import { EditorState, Transaction } from "@codemirror/state";
import { EditorView, keymap, lineNumbers } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { syntaxHighlighting, defaultHighlightStyle, StreamLanguage } from "@codemirror/language";
import { cpp } from "@codemirror/lang-cpp";
import { rust } from "@codemirror/lang-rust";
import { verilog } from "@codemirror/legacy-modes/mode/verilog";
import { scala } from "@codemirror/legacy-modes/mode/clike";
import { shell } from "@codemirror/legacy-modes/mode/shell";

/** Modes are keyed by the strings modeForFile() in lib/lab/presets returns. */
function languageExtension(mode?: string) {
  switch (mode) {
    case "cpp": return cpp();
    case "rust": return rust();
    case "verilog": return StreamLanguage.define(verilog);
    case "scala": return StreamLanguage.define(scala);
    case "shell": return StreamLanguage.define(shell);
    default: return null;
  }
}

export interface CodeEditorRef {
  getValue(): string;
  focus(): void;
}

interface Props {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  minHeight?: string;
  readOnly?: boolean;
  /** See modeForFile() in lib/lab/presets. Omit for plain text. */
  mode?: string;
  dark?: boolean;
}

const CodeEditor = forwardRef<CodeEditorRef, Props>(
  function CodeEditor(
    { value, onChange, className = "", minHeight = "200px", readOnly = false, mode, dark = false },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement>(null);
    const viewRef = useRef<EditorView | null>(null);
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;

    useEffect(() => {
      if (!containerRef.current) return;

      // Same shape in both modes; only the palette differs. Written inline
      // rather than pulling in a theme package for one screen.
      const light = {
        bg: "#ffffff", fg: "#1e1e1e", gutterBg: "#f8f8f8", gutterFg: "#999999",
        gutterBorder: "#e0e0e0", activeLine: "#f5f5f5", activeGutter: "#f0f0f0",
        selection: "#b3d4fd",
      };
      const darkPalette = {
        bg: "#1b1f24", fg: "#d5dae1", gutterBg: "#1b1f24", gutterFg: "#5a636e",
        gutterBorder: "#2b3138", activeLine: "#22272e", activeGutter: "#22272e",
        selection: "#2d4f67",
      };
      const c = dark ? darkPalette : light;

      const theme = EditorView.theme(
        {
          "&": { backgroundColor: c.bg, color: c.fg, height: "100%", minHeight },
          ".cm-scroller": {
            fontFamily: "ui-monospace, 'Cascadia Code', monospace",
            fontSize: "13px",
            lineHeight: "1.5",
          },
          ".cm-content": { caretColor: "#00ADB5", padding: "12px" },
          ".cm-cursor": { borderLeftColor: "#00ADB5" },
          ".cm-selectionBackground, ::selection": { backgroundColor: `${c.selection} !important` },
          ".cm-activeLineGutter": { backgroundColor: c.activeGutter },
          ".cm-gutters": {
            backgroundColor: c.gutterBg,
            borderRight: `1px solid ${c.gutterBorder}`,
            color: c.gutterFg,
          },
          ".cm-lineNumbers .cm-gutterElement": { padding: "0 8px" },
          ".cm-activeLine": { backgroundColor: c.activeLine },
        },
        { dark }
      );

      const lang = languageExtension(mode);

      const extensions = [
        history(),
        keymap.of([indentWithTab, ...defaultKeymap, ...historyKeymap]),
        lineNumbers(),
        theme,
        syntaxHighlighting(defaultHighlightStyle),
        EditorView.lineWrapping,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
      ];

      if (lang) extensions.push(lang);

      if (readOnly) {
        extensions.push(EditorState.readOnly.of(true));
      }

      const state = EditorState.create({ doc: value, extensions });
      const view = new EditorView({ state, parent: containerRef.current });
      viewRef.current = view;

      return () => {
        view.destroy();
        viewRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mode, dark]);

    // Sync external value changes
    const lastValueRef = useRef(value);
    useEffect(() => {
      const view = viewRef.current;
      if (!view) return;
      const current = view.state.doc.toString();
      if (current !== value && value !== lastValueRef.current) {
        view.dispatch({
          changes: { from: 0, to: current.length, insert: value },
          annotations: Transaction.userEvent.of("external"),
        });
      }
      lastValueRef.current = value;
    }, [value]);

    useImperativeHandle(ref, () => ({
      getValue() {
        return viewRef.current?.state.doc.toString() ?? "";
      },
      focus() {
        viewRef.current?.focus();
      },
    }));

    return (
      <div
        ref={containerRef}
        className={`overflow-auto ${className}`}
        style={{ minHeight }}
      />
    );
  }
);

export default CodeEditor;
