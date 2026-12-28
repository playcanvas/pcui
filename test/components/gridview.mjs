import { describe, it } from 'node:test';
import { strictEqual } from 'assert';

import '../../utils/jsdom-globals.mjs';

import { GridView } from '../../dist/module/src/components/GridView/index.mjs';
import { GridViewItem } from '../../dist/module/src/components/GridViewItem/index.mjs';

function buildGrid() {
    const gridView = new GridView();
    const item1 = new GridViewItem({ text: 'item1' });
    const item2 = new GridViewItem({ text: 'item2' });
    const item3 = new GridViewItem({ text: 'item3' });

    gridView.append(item1);
    gridView.append(item2);
    gridView.append(item3);

    return { gridView, item1, item2, item3 };
}

describe('GridView', () => {
    describe('selection and focus', () => {
        it('should not move focus when setting selected programmatically', () => {
            const { gridView, item1, item2 } = buildGrid();
            document.body.appendChild(gridView.dom);

            item1.focus();
            strictEqual(document.activeElement, item1.dom);

            item2.selected = true;
            strictEqual(item2.selected, true);
            strictEqual(document.activeElement, item1.dom);

            document.body.removeChild(gridView.dom);
        });

        it('should move focus with ArrowRight', () => {
            const { gridView, item1, item2 } = buildGrid();
            document.body.appendChild(gridView.dom);

            item1.selected = true;
            item1.focus();

            item1.dom.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
            strictEqual(item2.selected, true);
            strictEqual(document.activeElement, item2.dom);

            document.body.removeChild(gridView.dom);
        });

        it('should move focus with ArrowLeft', () => {
            const { gridView, item2, item1 } = buildGrid();
            document.body.appendChild(gridView.dom);

            item2.selected = true;
            item2.focus();

            item2.dom.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
            strictEqual(item1.selected, true);
            strictEqual(document.activeElement, item1.dom);

            document.body.removeChild(gridView.dom);
        });
    });

    describe('roving tabindex', () => {
        it('should have exactly one item with tabIndex=0', () => {
            const { gridView, item1 } = buildGrid();
            document.body.appendChild(gridView.dom);

            const tabStops = gridView.dom.querySelectorAll('[tabindex="0"]');
            strictEqual(tabStops.length, 1);
            strictEqual(tabStops[0], item1.dom);

            document.body.removeChild(gridView.dom);
        });

        it('should move tabIndex=0 to the focused item on arrow navigation', () => {
            const { gridView, item1, item2 } = buildGrid();
            document.body.appendChild(gridView.dom);

            item1.selected = true;
            item1.focus();

            item1.dom.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));

            strictEqual(item1.dom.tabIndex, -1);
            strictEqual(item2.dom.tabIndex, 0);
            strictEqual(gridView.dom.querySelectorAll('[tabindex="0"]').length, 1);

            document.body.removeChild(gridView.dom);
        });

        it('should update active item when an item is selected', () => {
            const { gridView, item1, item2 } = buildGrid();
            document.body.appendChild(gridView.dom);

            strictEqual(item1.dom.tabIndex, 0);

            item2.selected = true;
            strictEqual(item2.dom.tabIndex, 0);
            strictEqual(item1.dom.tabIndex, -1);

            document.body.removeChild(gridView.dom);
        });

        it('should reassign active item when the active item is removed', () => {
            const { gridView, item1, item2 } = buildGrid();
            document.body.appendChild(gridView.dom);

            strictEqual(item1.dom.tabIndex, 0);

            gridView.remove(item1);
            strictEqual(item2.dom.tabIndex, 0);
            strictEqual(gridView.dom.querySelectorAll('[tabindex="0"]').length, 1);

            document.body.removeChild(gridView.dom);
        });

        it('should reassign active item when filter() hides the active item', () => {
            const gridView = new GridView({
                filterFn: (item) => item.text !== 'item1'
            });
            const item1 = new GridViewItem({ text: 'item1' });
            const item2 = new GridViewItem({ text: 'item2' });
            const item3 = new GridViewItem({ text: 'item3' });

            gridView.append(item1);
            gridView.append(item2);
            gridView.append(item3);
            document.body.appendChild(gridView.dom);

            strictEqual(item1.dom.tabIndex, 0);

            gridView.filter();

            strictEqual(item1.hidden, true);
            strictEqual(item1.dom.tabIndex, -1);
            strictEqual(item2.dom.tabIndex, 0);
            strictEqual(gridView.dom.querySelectorAll('[tabindex="0"]').length, 1);

            document.body.removeChild(gridView.dom);
        });

        it('should reassign active item when filterAsync() hides the active item', (_, done) => {
            const gridView = new GridView({
                filterFn: (item) => item.text !== 'item1'
            });
            const item1 = new GridViewItem({ text: 'item1' });
            const item2 = new GridViewItem({ text: 'item2' });
            const item3 = new GridViewItem({ text: 'item3' });

            gridView.append(item1);
            gridView.append(item2);
            gridView.append(item3);
            document.body.appendChild(gridView.dom);

            strictEqual(item1.dom.tabIndex, 0);

            gridView.on('filter:end', () => {
                strictEqual(item1.hidden, true);
                strictEqual(item1.dom.tabIndex, -1);
                strictEqual(item2.dom.tabIndex, 0);
                strictEqual(gridView.dom.querySelectorAll('[tabindex="0"]').length, 1);

                document.body.removeChild(gridView.dom);
                done();
            });

            gridView.filterAsync();
        });

        it('should not select the item when focus enters from outside via keyboard', () => {
            const { gridView, item1 } = buildGrid();
            document.body.appendChild(gridView.dom);

            strictEqual(item1.selected, false);

            item1.focus();

            strictEqual(item1.selected, false);

            document.body.removeChild(gridView.dom);
        });
    });

    describe('allowDeselect: false', () => {
        const buildSingleSelect = () => {
            const gridView = new GridView({ multiSelect: false, allowDeselect: false });
            const item1 = new GridViewItem({ text: 'item1' });
            const item2 = new GridViewItem({ text: 'item2' });
            gridView.append(item1);
            gridView.append(item2);
            return { gridView, item1, item2 };
        };

        it('lists only the items that are still selected', () => {
            const { gridView, item1, item2 } = buildSingleSelect();

            item1.dom.click();
            item2.dom.click();

            strictEqual(item1.selected, false);
            strictEqual(gridView.selected.length, 1);
            strictEqual(gridView.selected[0], item2);
        });

        it('keeps the item selected when it is clicked again', () => {
            const { gridView, item1 } = buildSingleSelect();

            item1.dom.click();
            item1.dom.click();

            strictEqual(item1.selected, true);
            strictEqual(gridView.selected.length, 1);
        });
    });
});
