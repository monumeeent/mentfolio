/* js/ui/focus-tray.js · connected: js/main.js, css/components.css (.queue-strip / .tray-chip)
   code type: ui module · exports: initFocusTray
   purpose: single hairline reorder/queue strip that reorders the 01 / SELECTED INDEX
   ledger in place (drag + arrow keys + reset) · last edit 2026-12-28 */

/**
 * Render the hairline queue strip beneath the index header. Each chip is one
 * ledger build in the current reading order; dragging or arrow-keying a chip
 * reorders the ledger rows via onReorder(newIds). No per-chip remove — the
 * strip mirrors the ledger, it never desyncs it.
 *
 * @param {{
 *   ids: string[],
 *   titleFor: (id: string) => string,
 *   showToast: (msg: string) => void,
 *   onReorder: (orderedIds: string[]) => void
 * }} deps
 */
export function initFocusTray({ ids = [], titleFor = () => '', showToast = () => {}, onReorder = () => {} } = {}) {
  const tray = document.getElementById('focusTray'); // .queue-strip__chips
  const resetBtn = document.getElementById('resetQueueBtn');
  if (!tray) return;

  const defaultIds = ids.slice();
  let order = defaultIds.slice();
  let dragFrom = -1;

  const reorder = (next) => {
    order = next;
    render();
    onReorder(order);
  };

  const render = () => {
    tray.textContent = '';
    order.forEach((id, index) => {
      const chip = document.createElement('div');
      chip.className = 'tray-chip';
      chip.draggable = true;
      chip.tabIndex = 0;
      chip.dataset.index = String(index);
      chip.dataset.id = id;
      chip.setAttribute('role', 'listitem');
      chip.setAttribute('aria-label', `${titleFor(id)}, position ${index + 1} of ${order.length}`);

      const grip = document.createElement('span');
      grip.className = 'tray-chip__grip';
      grip.textContent = '⋮';
      grip.setAttribute('aria-hidden', 'true');

      const pos = document.createElement('span');
      pos.className = 'tray-chip__idx';
      pos.textContent = String(index + 1).padStart(2, '0');
      pos.setAttribute('aria-hidden', 'true');

      const label = document.createElement('span');
      label.textContent = titleFor(id);

      chip.append(grip, pos, label);
      tray.appendChild(chip);

      /* Keyboard reorder: ArrowLeft / ArrowRight move the chip */
      chip.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        const to = index + dir;
        if (to < 0 || to >= order.length) return;
        const next = order.slice();
        [next[index], next[to]] = [next[to], next[index]];
        reorder(next);
        tray.querySelector(`[data-index="${to}"]`)?.focus();
        showToast(`Moved ${titleFor(id)} to position ${to + 1}`);
      });

      /* Drag reorder */
      chip.addEventListener('dragstart', (e) => {
        dragFrom = index;
        chip.classList.add('is-dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(index));
      });

      chip.addEventListener('dragend', () => {
        chip.classList.remove('is-dragging');
        dragFrom = -1;
      });

      chip.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
      });

      chip.addEventListener('drop', (e) => {
        e.preventDefault();
        const from = dragFrom >= 0 ? dragFrom : Number(e.dataTransfer.getData('text/plain'));
        if (Number.isNaN(from) || from === index || from < 0 || from >= order.length) return;
        const next = order.slice();
        const [moved] = next.splice(from, 1);
        next.splice(index, 0, moved);
        reorder(next);
        showToast(`Moved ${titleFor(id)} to position ${index + 1}`);
      });
    });
  };

  resetBtn?.addEventListener('click', () => {
    if (order.every((id, i) => id === defaultIds[i])) return;
    reorder(defaultIds.slice());
    showToast('Queue reset');
  });

  tray.setAttribute('role', 'list');
  render();
}
