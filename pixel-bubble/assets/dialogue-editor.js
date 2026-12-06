const marks = ['bold', 'italic', 'underline', 'strike', 'color'];
const alignments = ['left', 'center', 'right'];
const colorPattern = /^#[\da-f]{6}$/i;
const segmenter = new Intl.Segmenter();

function sameStyle(first, second) {
  return marks.every(mark => first[mark] === second[mark]);
}

function compact(runs) {
  const result = [];
  for (const run of runs) {
    if (!run.text) continue;
    const last = result.at(-1);
    if (last && sameStyle(last, run)) last.text += run.text;
    else result.push({ ...run });
  }
  return result;
}

function sliceRuns(runs, start, end = Infinity) {
  let offset = 0;
  return runs.flatMap(run => {
    const text = run.text.slice(Math.max(0, start - offset), Math.max(0, end - offset));
    offset += run.text.length;
    return text ? [{ ...run, text }] : [];
  });
}

function lineLength(line) {
  return line.runs.reduce((length, run) => length + run.text.length, 0);
}

function locate(lines, offset) {
  for (const [index, line] of lines.entries()) {
    const length = lineLength(line);
    if (offset <= length) return { index, offset };
    offset -= length + 1;
  }
  return { index: lines.length - 1, offset: lineLength(lines.at(-1)) };
}

function paragraphRange(lines, selection) {
  const start = locate(lines, selection.start);
  const end = locate(lines, selection.end);
  if (end.offset === 0 && end.index > start.index) {
    end.index -= 1;
    end.offset = lineLength(lines[end.index]);
  }
  return { start, end };
}

function caret(offset) {
  return { start: offset, end: offset, backward: false };
}

function typingStyle(run) {
  const style = {};
  for (const mark of marks) {
    if (run?.[mark]) style[mark] = run[mark];
  }
  return style;
}

function savedLines(lines) {
  if (!Array.isArray(lines) || !lines.length) return [{ align: 'left', runs: [] }];
  return lines.map(line => ({
    align: alignments.includes(line?.align) ? line.align : 'left',
    runs: compact(Array.isArray(line?.runs) ? line.runs.flatMap(run => {
      if (typeof run?.text !== 'string') return [];
      const clean = { text: run.text.replace(/[\r\n]/g, ' ') };
      for (const mark of marks.slice(0, -1)) {
        if (run[mark] === true) clean[mark] = true;
      }
      if (colorPattern.test(run.color)) clean.color = run.color;
      return [clean];
    }) : []),
  }));
}

export class DialogueEditor {
  constructor(element, toolbar, initialLines, onChange) {
    this.element = element;
    this.toolbar = toolbar;
    this.onChange = onChange;
    this.lines = savedLines(initialLines);
    this.selection = caret(0);
    this.undoStack = [];
    this.redoStack = [];
    this.color = toolbar.querySelector('input[type=color]');
    this.render();
    this.updateToolbar();

    document.addEventListener('selectionchange', () => this.captureSelection());
    toolbar.addEventListener('mousedown', event => {
      if (event.target.closest('button')) event.preventDefault();
    });
    toolbar.addEventListener('click', event => this.onToolbarClick(event));
    this.color.addEventListener('change', () => this.setMark('color', this.color.value));
    element.addEventListener('beforeinput', event => this.onBeforeInput(event));
    element.addEventListener('paste', event => {
      event.preventDefault();
      this.captureSelection();
      this.insert(event.clipboardData.getData('text/plain'));
    });
    element.addEventListener('drop', event => event.preventDefault());
    element.addEventListener('keydown', event => this.onKeyDown(event));
    element.addEventListener('compositionstart', () => {
      this.captureSelection();
      this.composing = true;
      this.compositionSelection = this.selection;
    });
    element.addEventListener('compositionend', event => {
      // The browser owns the live IME text. Commit its final value once.
      this.composing = false;
      this.selection = this.compositionSelection;
      if (event.data) this.insert(event.data);
      else this.renderSelection();
    });
  }

  get text() {
    return this.lines.map(line => line.runs.map(run => run.text).join('')).join('\n');
  }

  setDefaultColor(color) {
    this.defaultColor = color;
    this.element.style.color = color;
    this.updateToolbar();
  }

  render() {
    const paragraphs = document.createDocumentFragment();
    for (const line of this.lines) {
      const paragraph = document.createElement('div');
      paragraph.style.textAlign = line.align;
      if (!line.runs.length) paragraph.append(document.createElement('br'));
      for (const run of line.runs) {
        const span = document.createElement('span');
        span.textContent = run.text;
        if (run.color) span.style.color = run.color;
        if (run.bold) span.style.fontWeight = '700';
        if (run.italic) span.style.fontStyle = 'italic';
        span.style.textDecorationLine = [run.underline && 'underline', run.strike && 'line-through'].filter(Boolean).join(' ');
        paragraph.append(span);
      }
      paragraphs.append(paragraph);
    }
    this.element.replaceChildren(paragraphs);
    this.element.toggleAttribute('data-empty', this.lines.length === 1 && !this.lines[0].runs.length);
  }

  domOffset(node, offset) {
    if (node === this.element) {
      const preceding = this.lines.slice(0, offset);
      return Math.min(this.text.length, preceding.reduce((sum, line) => sum + lineLength(line) + 1, 0));
    }
    const paragraph = Array.from(this.element.children).find(child => child.contains(node));
    const index = Array.prototype.indexOf.call(this.element.children, paragraph);
    const range = new Range();
    range.selectNodeContents(paragraph);
    range.setEnd(node, offset);
    return this.lines.slice(0, index).reduce((sum, line) => sum + lineLength(line) + 1, 0) + range.toString().length;
  }

  domPoint(offset) {
    const point = locate(this.lines, offset);
    const paragraph = this.element.children[point.index];
    for (const span of paragraph.children) {
      const node = span.firstChild;
      if (!node) break;
      if (point.offset <= node.length) return [node, point.offset];
      point.offset -= node.length;
    }
    return [paragraph, 0];
  }

  captureSelection() {
    const selection = window.getSelection();
    if (this.composing || !this.element.contains(selection.anchorNode) || !this.element.contains(selection.focusNode)) return;
    const anchor = this.domOffset(selection.anchorNode, selection.anchorOffset);
    const focus = this.domOffset(selection.focusNode, selection.focusOffset);
    const start = Math.min(anchor, focus);
    const end = Math.max(anchor, focus);
    if (start !== this.selection.start || end !== this.selection.end) this.pending = undefined;
    this.selection = { start, end, backward: focus < anchor };
    this.updateToolbar();
  }

  renderSelection() {
    this.render();
    this.element.focus({ preventScroll: true });
    const { start, end, backward } = this.selection;
    const selection = window.getSelection();
    selection.setBaseAndExtent(...this.domPoint(backward ? end : start), ...this.domPoint(backward ? start : end));
    const range = selection.getRangeAt(0).cloneRange();
    range.collapse(backward);
    const caretBox = range.getBoundingClientRect();
    const editorBox = this.element.getBoundingClientRect();
    if (caretBox.height && caretBox.bottom > editorBox.bottom) this.element.scrollTop += caretBox.bottom - editorBox.bottom + 12;
    if (caretBox.height && caretBox.top < editorBox.top) this.element.scrollTop -= editorBox.top - caretBox.top + 12;
  }

  currentStyle() {
    const { index, offset } = locate(this.lines, this.selection.start);
    const runs = this.lines[index].runs;
    return typingStyle(sliceRuns(runs, Math.max(0, offset - 1), Math.max(1, offset))[0]);
  }

  selectedRuns() {
    const { start, end } = paragraphRange(this.lines, this.selection);
    return this.lines.slice(start.index, end.index + 1).flatMap((line, index) => {
      const from = index + start.index;
      return sliceRuns(line.runs, from === start.index ? start.offset : 0, from === end.index ? end.offset : Infinity);
    });
  }

  activeStyles() {
    if (this.selection.start === this.selection.end) return [this.pending ?? this.currentStyle()];
    const runs = this.selectedRuns();
    return runs.length ? runs : [{}];
  }

  updateToolbar() {
    const styles = this.activeStyles();
    for (const button of this.toolbar.querySelectorAll('[data-mark]')) {
      button.setAttribute('aria-pressed', styles.every(style => !!style[button.dataset.mark]));
    }
    const { start, end } = paragraphRange(this.lines, this.selection);
    const selected = this.lines.slice(start.index, end.index + 1);
    for (const button of this.toolbar.querySelectorAll('[data-align]')) {
      button.setAttribute('aria-pressed', selected.every(line => line.align === button.dataset.align));
    }
    this.color.value = styles[0].color ?? this.defaultColor ?? '#000000';
    this.toolbar.querySelector('[data-action=undo]').disabled = !this.undoStack.length;
    this.toolbar.querySelector('[data-action=redo]').disabled = !this.redoStack.length;
  }

  commit(lines, selection = this.selection, kind = '') {
    const time = performance.now();
    const grouped = kind && this.lastEdit?.kind === kind && time - this.lastEdit.time < 700
      && this.selection.start === this.selection.end && this.selection.start === this.lastEdit.offset;
    if (!grouped) this.undoStack.push({ lines: this.lines, selection: this.selection });
    if (this.undoStack.length > 100) this.undoStack.shift();
    this.redoStack.length = 0;
    this.lines = lines;
    this.selection = selection;
    this.lastEdit = { kind, time, offset: selection.start };
    this.renderSelection();
    this.updateToolbar();
    this.onChange();
  }

  restore(from, to) {
    const entry = from.pop();
    if (!entry) return;
    to.push({ lines: this.lines, selection: this.selection });
    this.lines = entry.lines;
    this.selection = entry.selection;
    this.lastEdit = undefined;
    this.pending = undefined;
    this.renderSelection();
    this.updateToolbar();
    this.onChange();
  }

  insert(text, { start, end } = this.selection, kind = '') {
    const first = locate(this.lines, start);
    const last = locate(this.lines, end);
    const leading = sliceRuns(this.lines[first.index].runs, 0, first.offset);
    const trailing = sliceRuns(this.lines[last.index].runs, last.offset);
    const align = this.lines[first.index].align;
    const style = this.pending ?? this.currentStyle();
    const normalized = text.replace(/\r\n?/g, '\n').replaceAll('\t', '    ');
    const paragraphs = normalized.split('\n').map(part => ({ align, runs: [{ ...style, text: part }] }));
    paragraphs[0].runs.unshift(...leading);
    paragraphs.at(-1).runs.push(...trailing);
    for (const paragraph of paragraphs) paragraph.runs = compact(paragraph.runs);
    const lines = [...this.lines.slice(0, first.index), ...paragraphs, ...this.lines.slice(last.index + 1)];
    this.commit(lines, caret(start + normalized.length), kind);
  }

  formatSelection(transform) {
    if (this.selection.start === this.selection.end) {
      this.pending = transform(this.pending ?? this.currentStyle());
      this.renderSelection();
      this.updateToolbar();
      return;
    }
    const { start, end } = paragraphRange(this.lines, this.selection);
    const lines = this.lines.map((line, index) => {
      if (index < start.index || index > end.index) return line;
      const from = index === start.index ? start.offset : 0;
      const to = index === end.index ? end.offset : lineLength(line);
      return { ...line, runs: compact([
        ...sliceRuns(line.runs, 0, from),
        ...sliceRuns(line.runs, from, to).map(run => ({ ...transform(run), text: run.text })),
        ...sliceRuns(line.runs, to),
      ]) };
    });
    this.commit(lines);
  }

  setMark(mark, value = !this.activeStyles().every(style => !!style[mark])) {
    this.formatSelection(run => {
      const style = typingStyle(run);
      if (value) style[mark] = value;
      else delete style[mark];
      return style;
    });
  }

  onToolbarClick(event) {
    const button = event.target.closest('button');
    if (!button) return;
    this.captureSelection();
    const { mark, align, action } = button.dataset;
    if (mark) this.setMark(mark);
    if (align) {
      const { start, end } = paragraphRange(this.lines, this.selection);
      this.commit(this.lines.map((line, index) => index >= start.index && index <= end.index ? { ...line, align } : line));
    }
    if (action === 'clear') this.formatSelection(() => ({}));
    if (action === 'undo') this.restore(this.undoStack, this.redoStack);
    if (action === 'redo') this.restore(this.redoStack, this.undoStack);
  }

  onKeyDown(event) {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.isComposing) return;
    const key = event.key.toLowerCase();
    const shortcuts = { b: 'bold', i: 'italic', u: 'underline' };
    if (!Object.hasOwn(shortcuts, key) && key !== 'z' && key !== 'y') return;
    event.preventDefault();
    this.captureSelection();
    if (shortcuts[key]) this.setMark(shortcuts[key]);
    else if (key === 'y' || event.shiftKey) this.restore(this.redoStack, this.undoStack);
    else this.restore(this.undoStack, this.redoStack);
  }

  onBeforeInput(event) {
    if (this.composing || event.isComposing || !event.cancelable) return;
    this.captureSelection();
    const type = event.inputType;
    event.preventDefault();
    if (type === 'insertText' || type === 'insertReplacementText') {
      this.insert(event.data ?? '', this.inputRange(event), type === 'insertText' ? 'typing' : '');
    } else if (type === 'insertParagraph' || type === 'insertLineBreak') {
      this.insert('\n');
    } else if (type.startsWith('delete')) {
      const range = this.inputRange(event);
      if (range.start === range.end && type !== 'deleteByCut') {
        const text = this.text;
        const segments = segmenter.segment(text);
        if (type.endsWith('Backward') && range.start > 0) {
          range.start = segments.containing(range.start - 1).index;
        } else if (type.endsWith('Forward') && range.end < text.length) {
          const segment = segments.containing(range.end);
          range.end = segment.index + segment.segment.length;
        }
      }
      if (range.start !== range.end) this.insert('', range, type === 'deleteByCut' ? '' : 'deleting');
    } else if (type === 'historyUndo') {
      this.restore(this.undoStack, this.redoStack);
    } else if (type === 'historyRedo') {
      this.restore(this.redoStack, this.undoStack);
    }
  }

  inputRange(event) {
    const target = event.getTargetRanges?.()[0];
    if (!target || !this.element.contains(target.startContainer) || !this.element.contains(target.endContainer)) {
      return { ...this.selection };
    }
    return {
      start: this.domOffset(target.startContainer, target.startOffset),
      end: this.domOffset(target.endContainer, target.endOffset),
    };
  }
}
