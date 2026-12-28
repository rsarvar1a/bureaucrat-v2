import { useEffect, useRef } from 'react';
import { HOOKS, namesIn, placeAt, withHooks, type Names } from '../game/stylesheet';
import ownCss from '../styles/app.css?raw';
import sheetCss from '../../../shared/sheet/sheet.css?raw';
import tokensCss from '../../../shared/theme/tokens.css?raw';
import editorCss from '../../../shared/theme/editor.css?raw';
import keysCss from '../../../shared/hotkeys/keys.css?raw';
import tipCss from '../../../shared/ui/tip.css?raw';
import * as monaco from 'monaco-vs/editor/editor.api.js';
// The editor piece by piece: what a stylesheet is written with, and none of the other languages,
// the diff view or the command palette that the whole of Monaco would bring.
import 'monaco-vs/editor/browser/coreCommands.js';
import 'monaco-vs/editor/browser/widget/codeEditor/codeEditorWidget.js';
import 'monaco-vs/base/browser/ui/codicons/codicon/codicon.css';
import 'monaco-vs/base/browser/ui/codicons/codicon/codicon-modifiers.css';
import 'monaco-vs/editor/contrib/bracketMatching/browser/bracketMatching.js';
import 'monaco-vs/editor/contrib/caretOperations/browser/caretOperations.js';
import 'monaco-vs/editor/contrib/clipboard/browser/clipboard.js';
import 'monaco-vs/editor/contrib/colorPicker/browser/colorPickerContribution.js';
import 'monaco-vs/editor/contrib/comment/browser/comment.js';
import 'monaco-vs/editor/contrib/cursorUndo/browser/cursorUndo.js';
import 'monaco-vs/editor/contrib/find/browser/findController.js';
import 'monaco-vs/editor/contrib/folding/browser/folding.js';
import 'monaco-vs/editor/contrib/format/browser/formatActions.js';
import 'monaco-vs/editor/contrib/hover/browser/hoverContribution.js';
import 'monaco-vs/editor/contrib/indentation/browser/indentation.js';
import 'monaco-vs/editor/contrib/lineSelection/browser/lineSelection.js';
import 'monaco-vs/editor/contrib/linesOperations/browser/linesOperations.js';
import 'monaco-vs/editor/contrib/multicursor/browser/multicursor.js';
import 'monaco-vs/editor/contrib/placeholderText/browser/placeholderText.contribution.js';
import 'monaco-vs/editor/contrib/smartSelect/browser/smartSelect.js';
import 'monaco-vs/editor/contrib/snippet/browser/snippetController2.js';
import 'monaco-vs/editor/contrib/suggest/browser/suggestController.js';
import 'monaco-vs/editor/contrib/wordHighlighter/browser/wordHighlighter.js';
import 'monaco-vs/editor/contrib/wordOperations/browser/wordOperations.js';
import 'monaco-vs/languages/definitions/css/register.js';
import { cssDefaults } from 'monaco-vs/languages/features/css/register.js';
// By their place on disk, not by the alias: Vite would take that for a package to pre-bundle and lose the `?worker`.
import EditorWorker from '../../node_modules/monaco-editor/esm/vs/editor/editor.worker.js?worker';
import CssWorker from '../../node_modules/monaco-editor/esm/vs/languages/features/css/css.worker.js?worker';

// The tokens and the script sheet are files of their own, shared with Feynmann; the names offered are those of all three.
const appCss = [tokensCss, sheetCss, ownCss, editorCss, keysCss, tipCss].join('\n');

(self as { MonacoEnvironment?: unknown }).MonacoEnvironment = {
  getWorker: (_id: string, label: string) => (label === 'css' ? new CssWorker() : new EditorWorker()),
};

/**
 * What is suggested is the grimoire: its own classes, the attributes its rules look at and its
 * custom properties, read from its stylesheet. The language's own list (every property and value
 * CSS has) is turned off; its checking, hovers and colour swatches stay.
 */
cssDefaults.setModeConfiguration({ ...cssDefaults.modeConfiguration, completionItems: false });
const OWN = namesIn(appCss);
/** With the values the rulepack in use gives the hooks; set by whichever editor is open. */
let NAMES: Names = withHooks(OWN);
const ABOUT = new Map(HOOKS.map((hook) => [hook.name, `${hook.on}: ${hook.about}`]));
monaco.languages.registerCompletionItemProvider('css', {
  triggerCharacters: ['.', '[', '-', '(', '=', "'"],
  provideCompletionItems: (model, position) => {
    const place = placeAt(
      model.getValueInRange({
        startLineNumber: 1,
        startColumn: 1,
        endLineNumber: position.lineNumber,
        endColumn: position.column,
      }),
    );
    if (place.kind === 'none') return { suggestions: [] };
    const range = {
      startLineNumber: position.lineNumber,
      endLineNumber: position.lineNumber,
      startColumn: position.column - place.typed.length,
      endColumn: position.column,
    };
    const Kind = monaco.languages.CompletionItemKind;
    const item = (label: string, kind: monaco.languages.CompletionItemKind, insertText = label, detail?: string) => ({
      label,
      kind,
      insertText,
      range,
      ...(detail ? { detail } : {}),
    });
    const properties = (wrap: (name: string) => string) =>
      NAMES.properties.map(({ name, value }) => item(name, Kind.Variable, wrap(name), value.slice(0, 60)));
    switch (place.kind) {
      case 'class':
        return { suggestions: NAMES.classes.map((name) => item(name, Kind.Class)) };
      case 'attribute':
        return { suggestions: NAMES.attributes.map(({ name }) => item(name, Kind.Field, name, ABOUT.get(name))) };
      case 'attribute-value': {
        const values = NAMES.attributes.find(({ name }) => name === place.attribute)?.values ?? [];
        return { suggestions: values.map((value) => item(value, Kind.Value)) };
      }
      case 'property':
        return { suggestions: properties((name) => `${name}: `) };
      case 'variable':
        return { suggestions: properties((name) => name) };
      case 'value':
        return { suggestions: properties((name) => `var(${name})`) };
    }
  },
});

/** A fixed-width face every machine has one of, the system's own first. */
const MONO =
  "ui-monospace, 'SF Mono', 'Cascadia Code', 'JetBrains Mono', Menlo, Consolas, 'DejaVu Sans Mono', 'Liberation Mono', monospace";

/** Whether a colour is dark enough that what is written on it should be light. */
const isDark = (hex: string): boolean => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.4;
};

/**
 * Monaco's own light or dark colouring of the code, whichever suits the surface, on the surface
 * itself: the editor is a part of the pane it is in, not a window of another program.
 */
const paint = (surface: string) => {
  monaco.editor.defineTheme('grimoire', {
    base: isDark(surface) ? 'vs-dark' : 'vs',
    inherit: true,
    rules: [],
    colors: {
      'editor.background': surface,
      'editorGutter.background': surface,
      'editorStickyScroll.background': surface,
    },
  });
  monaco.editor.setTheme('grimoire');
};

const WAIT = 200;

/**
 * A stylesheet, edited in Monaco. Loaded only when it is first shown (it is about a megabyte over the wire),
 * so import this module lazily. `surface` is the `#rrggbb` it is drawn on.
 */
const CssEditor = ({
  value,
  surface,
  label,
  values,
  onChange,
}: {
  /** What the hooks that depend on the rulepack can be: its characters, types and sides, by attribute. */
  values?: Record<string, readonly string[]>;
  value: string;
  surface: string;
  label: string;
  onChange: (value: string) => void;
}) => {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const changed = useRef(onChange);
  changed.current = onChange;
  const first = useRef({ value, surface, label });

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    paint(first.current.surface);
    const made = monaco.editor.create(element, {
      value: first.current.value,
      language: 'css',
      theme: 'grimoire',
      ariaLabel: first.current.label,
      fontFamily: MONO,
      fontSize: 13,
      lineHeight: 20,
      tabSize: 2,
      minimap: { enabled: false },
      automaticLayout: true,
      scrollBeyondLastLine: false,
      wordWrap: 'on',
      padding: { top: 8, bottom: 8 },
      lineNumbersMinChars: 3,
      overviewRulerLanes: 0,
      // Its menus are drawn on the page, so the pane it is in does not clip them.
      fixedOverflowWidgets: true,
      scrollbar: { alwaysConsumeMouseWheel: false, verticalScrollbarSize: 10, horizontalScrollbarSize: 10 },
      placeholder: '/* Add your own custom CSS here! */',
      // Only what the provider above offers: no guessing from the words already typed.
      wordBasedSuggestions: 'off',
    });
    editor.current = made;
    let timer = 0;
    const flush = () => {
      clearTimeout(timer);
      timer = 0;
      changed.current(made.getValue());
    };
    const listening = made.onDidChangeModelContent(() => {
      clearTimeout(timer);
      timer = window.setTimeout(flush, WAIT);
    });
    // A key typed here is the editor's: none is a hotkey, and Esc closes its own menus, not the pane.
    const mine = (event: KeyboardEvent) => event.stopPropagation();
    element.addEventListener('keydown', mine);
    return () => {
      if (timer) flush();
      element.removeEventListener('keydown', mine);
      listening.dispose();
      made.getModel()?.dispose();
      made.dispose();
      editor.current = null;
    };
  }, []);

  // Another theme picked, or this one reset: what is shown follows, unless it is what was just typed.
  useEffect(() => {
    const made = editor.current;
    if (made && made.getValue() !== value) made.setValue(value);
  }, [value]);

  useEffect(() => paint(surface), [surface]);
  useEffect(() => {
    NAMES = withHooks(OWN, values);
  }, [values]);

  return <div ref={host} className="css-editor" />;
};

export default CssEditor;
