import { KINDS, saveFile } from './save';

/** What became of a picture of the table. */
export type Captured = 'copied' | 'saved' | 'failed';

/**
 * A picture of the table as it stands: the stage alone, so neither the toolbar above it nor a
 * small screen's bar below it, nor any pane open over it. The page's own background goes behind
 * it, since the stage has none of its own. Drawn at twice its size at least, to be read when shared.
 */
/**
 * The paper's grain is a picture drawn by a filter, which a browser paints black when it is a picture
 * within a picture, as everything in the copy is. Its layer is left empty, the others where they were.
 */
const withoutGrain = (layers: string): string => layers.replace(/url\("data:image\/svg\+xml[^"]*"\)/g, 'none');

const LINE = 'data-shot-line';

/**
 * The copy is laid out again, each box at the size it has on the page, and a browser may set its
 * words a fraction of a pixel wider there than here (Firefox does, at a zoom that is not whole).
 * A line that only just fitted would then break in two, or lose its end to an ellipsis. So every
 * run of words that stands on one line here, with nothing cut off, is marked, and the copy is told
 * to keep it on one line and let it run over by that fraction. Answers how to take the marks off.
 */
const markLines = (within: HTMLElement): (() => void) => {
  const marked: Element[] = [];
  const range = document.createRange();
  for (const element of within.querySelectorAll<HTMLElement>('*')) {
    const worded = [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
    if (!worded || element.scrollWidth > element.clientWidth + 1) continue;
    range.selectNodeContents(element);
    const tops = new Set([...range.getClientRects()].filter((box) => box.width > 0).map((box) => Math.round(box.top)));
    if (tops.size !== 1) continue;
    element.setAttribute(LINE, '');
    marked.push(element);
  }
  return () => marked.forEach((element) => element.removeAttribute(LINE));
};

const keepLines = (cloned: Node) => {
  if (!(cloned instanceof HTMLElement) || !cloned.hasAttribute(LINE)) return;
  cloned.removeAttribute(LINE);
  cloned.style.whiteSpace = 'nowrap';
  cloned.style.overflow = 'visible';
  cloned.style.textOverflow = 'clip';
};

const picture = async (): Promise<Blob> => {
  const stage = document.querySelector<HTMLElement>('.stage');
  const root = document.getElementById('root');
  if (!stage || !root) throw new Error('no table to draw');
  // The drawing code is only fetched by a press of the button.
  const { domToBlob } = await import('modern-screenshot');
  const { width, height } = stage.getBoundingClientRect();
  const paper = getComputedStyle(document.body);
  // The page is drawn, at the size of the stage and with all but the stage left out: the page for
  // its paper, and for the shapes the tokens' lettering is set along, which are kept beside the stage.
  const kept = (node: Node) => {
    if (!(node instanceof Element)) return true;
    if (node.parentElement === document.body) return node === root;
    if (node.parentElement === root) return node === stage || node.classList.contains('token-defs');
    return true;
  };
  const unmark = markLines(stage);
  try {
    return await domToBlob(document.body, {
      type: 'image/png',
      width,
      height,
      scale: Math.max(2, window.devicePixelRatio || 1),
      filter: kept,
      onCloneEachNode: keepLines,
      // The paper is said outright: the page's is written in terms the copy, cut off from the page, cannot read.
      backgroundColor: paper.backgroundColor,
      style: {
        width: `${width}px`,
        height: `${height}px`,
        margin: '0',
        backgroundColor: paper.backgroundColor,
        backgroundImage: withoutGrain(paper.backgroundImage),
        backgroundPosition: paper.backgroundPosition,
        backgroundSize: paper.backgroundSize,
        backgroundRepeat: paper.backgroundRepeat,
      },
    });
  } finally {
    unmark();
  }
};

/**
 * Puts that picture on the clipboard. The clipboard is given a promise of it within the press, as a
 * browser asks; one that has no clipboard for pictures, or refuses it, has the picture saved as a file.
 */
export const captureTable = async (): Promise<Captured> => {
  const made = picture();
  made.catch(() => {});
  try {
    if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write)
      throw new Error('no clipboard for pictures');
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': made })]);
    return 'copied';
  } catch {
    try {
      const blob = await made;
      return (await saveFile('grimoire.png', KINDS.picture, () => blob)) ? 'saved' : 'failed';
    } catch {
      return 'failed';
    }
  }
};
