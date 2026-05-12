/**
 * searchableSelect.js
 * Converts a native <select> into a searchable combobox with dropdown.
 * Usage:  import { makeSearchable } from './searchableSelect.js';
 *         const combo = makeSearchable(document.getElementById('mySelect'));
 *         combo.setValue('some-value');       // programmatic set
 *         combo.refresh();                    // re-read <option>s after DOM change
 */

export function makeSearchable(selectEl) {
    if (!selectEl || selectEl.dataset.searchable) return null;
    selectEl.dataset.searchable = '1';

    // ── Wrapper ────────────────────────────────────────────────────────────────
    const wrapper = document.createElement('div');
    wrapper.className = 'ss-wrapper';
    wrapper.style.cssText = 'position:relative;width:100%;';
    selectEl.parentNode.insertBefore(wrapper, selectEl);
    wrapper.appendChild(selectEl);
    selectEl.style.cssText = 'position:absolute;opacity:0;pointer-events:none;width:0;height:0;';

    // ── Input ──────────────────────────────────────────────────────────────────
    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = selectEl.options[0]?.text || 'Buscar...';
    input.autocomplete = 'off';
    input.className = selectEl.className.replace('bg-white', '') + ' ss-input';
    input.style.cssText = 'width:100%;cursor:pointer;padding-right:2.5rem;';

    const arrow = document.createElement('span');
    arrow.innerHTML = '<i class="fas fa-chevron-down" style="font-size:0.7rem;"></i>';
    arrow.style.cssText = 'position:absolute;right:0.75rem;top:50%;transform:translateY(-50%);color:#9ca3af;pointer-events:none;transition:transform .2s;';

    wrapper.appendChild(input);
    wrapper.appendChild(arrow);

    // ── Dropdown ───────────────────────────────────────────────────────────────
    const dropdown = document.createElement('div');
    dropdown.className = 'ss-dropdown';
    dropdown.style.cssText =
        'position:absolute;left:0;right:0;top:100%;margin-top:4px;' +
        'background:#fff;border:1px solid #e5e7eb;border-radius:0.75rem;' +
        'box-shadow:0 10px 25px -5px rgba(0,0,0,.12),0 4px 6px -2px rgba(0,0,0,.05);' +
        'max-height:15rem;overflow-y:auto;z-index:9999;display:none;' +
        'scrollbar-width:thin;';
    wrapper.appendChild(dropdown);

    // ── State ──────────────────────────────────────────────────────────────────
    let options = [];       // [{value, text, el}]
    let filtered = [];
    let highlightIdx = -1;
    let open = false;

    function readOptions() {
        options = [];
        for (const opt of selectEl.options) {
            if (opt.value === '') continue; // skip placeholder
            options.push({ value: opt.value, text: opt.textContent.trim(), el: opt });
        }
    }

    function renderDropdown(list) {
        filtered = list;
        highlightIdx = -1;
        if (!list.length) {
            dropdown.innerHTML =
                '<div style="padding:0.75rem 1rem;color:#9ca3af;font-size:0.875rem;text-align:center;">' +
                '<i class="fas fa-search" style="margin-right:0.25rem;"></i> Sin resultados</div>';
            return;
        }
        dropdown.innerHTML = list.map((o, i) =>
            `<div class="ss-option" data-idx="${i}" style="
        padding:0.6rem 1rem;font-size:0.875rem;cursor:pointer;
        transition:background .15s;color:#374151;
        border-bottom:1px solid #f3f4f6;
      ">${o.text}</div>`
        ).join('');
        dropdown.querySelectorAll('.ss-option').forEach(el => {
            el.addEventListener('mouseenter', () => highlight(parseInt(el.dataset.idx)));
            el.addEventListener('mousedown', (e) => { e.preventDefault(); pick(parseInt(el.dataset.idx)); });
        });
    }

    function highlight(idx) {
        if (idx < 0 || idx >= filtered.length) return;
        dropdown.querySelectorAll('.ss-option').forEach((el, i) => {
            el.style.background = i === idx ? '#ede9fe' : '';
            el.style.color = i === idx ? '#6d28d9' : '#374151';
            el.style.fontWeight = i === idx ? '600' : '';
        });
        highlightIdx = idx;
        // scroll into view
        const el = dropdown.children[idx];
        if (el) el.scrollIntoView({ block: 'nearest' });
    }

    function pick(idx) {
        const opt = filtered[idx];
        if (!opt) return;
        selectEl.value = opt.value;
        input.value = opt.text;
        close();
        selectEl.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function openDropdown() {
        readOptions();
        input.value = '';
        renderDropdown(options);
        dropdown.style.display = 'block';
        arrow.style.transform = 'translateY(-50%) rotate(180deg)';
        open = true;
    }

    function close() {
        dropdown.style.display = 'none';
        arrow.style.transform = 'translateY(-50%)';
        open = false;
        // Restore displayed value
        const sel = selectEl.options[selectEl.selectedIndex];
        input.value = (sel && sel.value) ? sel.text : '';
    }

    // ── Events ─────────────────────────────────────────────────────────────────
    input.addEventListener('focus', () => { openDropdown(); });
    input.addEventListener('click', () => { if (!open) openDropdown(); });

    input.addEventListener('input', () => {
        const q = input.value.toLowerCase().trim();
        const list = q ? options.filter(o => o.text.toLowerCase().includes(q)) : options;
        renderDropdown(list);
        if (list.length) highlight(0);
    });

    input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); highlight(Math.min(highlightIdx + 1, filtered.length - 1)); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); highlight(Math.max(highlightIdx - 1, 0)); }
        else if (e.key === 'Enter') { e.preventDefault(); if (highlightIdx >= 0) pick(highlightIdx); }
        else if (e.key === 'Escape') { close(); input.blur(); }
    });

    // close on outside click
    document.addEventListener('mousedown', (e) => {
        if (open && !wrapper.contains(e.target)) close();
    });

    // ── API ────────────────────────────────────────────────────────────────────
    function setValue(val) {
        readOptions();
        const opt = options.find(o => o.value === val);
        if (opt) {
            selectEl.value = val;
            input.value = opt.text;
        } else {
            selectEl.value = '';
            input.value = '';
        }
    }

    function refresh() {
        readOptions();
        const sel = selectEl.options[selectEl.selectedIndex];
        input.value = (sel && sel.value) ? sel.text : '';
    }

    function clear() {
        selectEl.value = '';
        input.value = '';
    }

    // Init display
    refresh();

    return { setValue, refresh, clear, input, wrapper };
}
