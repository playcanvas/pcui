import { describe, it } from 'node:test';
import { deepStrictEqual, strictEqual } from 'assert';

import '../../utils/jsdom-globals.mjs';

import { NumericInput } from '../../dist/module/src/components/NumericInput/index.mjs';

describe('NumericInput', () => {
    it('constructor: no args', () => {
        const numericInput = new NumericInput();

        strictEqual(numericInput.class.length, 4);
        strictEqual(numericInput.class.contains('font-regular'), true);
        strictEqual(numericInput.class.contains('pcui-element'), true);
        strictEqual(numericInput.class.contains('pcui-input-element'), true);
        strictEqual(numericInput.class.contains('pcui-numeric-input'), true);

        strictEqual(numericInput.max, null);
        strictEqual(numericInput.min, null);
        strictEqual(numericInput.precision, 7);
        strictEqual(numericInput.renderChanges, false);
        strictEqual(numericInput.step, 1);
        strictEqual(numericInput.value, 0);
    });

    it('steps value with up/down arrow keys', () => {
        const numericInput = new NumericInput({
            step: 0.1
        });

        document.body.appendChild(numericInput.dom);

        numericInput.focus(true);

        strictEqual(numericInput.value, 0);

        const upEvent = new KeyboardEvent('keydown', {
            key: 'ArrowUp'
        });
        numericInput.input.dispatchEvent(upEvent);

        strictEqual(numericInput.value, 0.1);

        const downEvent = new KeyboardEvent('keydown', {
            key: 'ArrowDown'
        });
        numericInput.input.dispatchEvent(downEvent);

        strictEqual(numericInput.value, 0);

        document.body.removeChild(numericInput.dom);

        numericInput.destroy();
    });

    describe('keyChange', () => {
        // append one character at a time and release the key, as typing in a browser does
        const type = (numericInput, text) => {
            for (const key of text) {
                numericInput.input.value += key;
                numericInput.input.dispatchEvent(new KeyboardEvent('keyup', { key }));
            }
        };

        const typeInto = (args, text) => {
            const numericInput = new NumericInput({ keyChange: true, ...args });
            numericInput.input.value = '';
            type(numericInput, text);
            return numericInput;
        };

        it('keeps decimals and negative numbers while they are typed', () => {
            for (const text of ['1.5', '0.05', '-5']) {
                const numericInput = typeInto({}, text);
                strictEqual(numericInput.input.value, text);
                strictEqual(numericInput.value, Number(text));
            }
        });

        it('does not clamp a number that is still being typed', () => {
            const numericInput = typeInto({ min: 10, value: 10 }, '15');
            strictEqual(numericInput.input.value, '15');
            strictEqual(numericInput.value, 15);
        });

        it('emits change as each complete number is typed', () => {
            const numericInput = new NumericInput({ keyChange: true });
            const values = [];
            numericInput.on('change', value => values.push(value));
            numericInput.input.value = '';
            type(numericInput, '1.25');
            deepStrictEqual(values, [1, 1.2, 1.25]);
        });

        it('normalizes unfinished text when it is committed', () => {
            const numericInput = typeInto({}, '2+3');
            strictEqual(numericInput.input.value, '2+3');
            numericInput.input.dispatchEvent(new window.Event('change'));
            strictEqual(numericInput.input.value, '5');
            strictEqual(numericInput.value, 5);
        });
    });

    describe('expressions', () => {
        it('string number', () => {
            const numericInput = new NumericInput();

            numericInput.value = "123";
            strictEqual(numericInput.value, 123);
        });

        it('basic addition', () => {
            const numericInput = new NumericInput();

            numericInput.value = "2 + 2";
            strictEqual(numericInput.value, 4);
        });

        it('basic multiplication', () => {
            const numericInput = new NumericInput();

            numericInput.value = "3 * 4";
            strictEqual(numericInput.value, 12);
        });

        it('basic subtraction', () => {
            const numericInput = new NumericInput();

            numericInput.value = "10 - 3";
            strictEqual(numericInput.value, 7);
        });

        it('basic division', () => {
            const numericInput = new NumericInput();

            numericInput.value = "15 / 3";
            strictEqual(numericInput.value, 5);
        });

        it('parentheses', () => {
            const numericInput = new NumericInput();

            numericInput.value = "(2 + 2) * 3";
            strictEqual(numericInput.value, 12);
            
            numericInput.value = "10 / (4 - 2)";
            strictEqual(numericInput.value, 5);
        });

        it('invalid inputs', () => {
            const numericInput = new NumericInput();
            
            numericInput.value = "2 + abc";
            strictEqual(numericInput.value, 0);
            
            numericInput.value = "2 +* 3";
            strictEqual(numericInput.value, 0);
            
            numericInput.value = "function() {}";
            strictEqual(numericInput.value, 0);
        });

        it('length limit', () => {
            const numericInput = new NumericInput();
            
            // Expression with 19 chars works
            numericInput.value = "1+1+1+1+1+1+1+1+1+1";
            strictEqual(numericInput.value, 10);
            
            // Expression with 20 chars fails
            numericInput.value = "1+1+1+1+1+1+1+1+1+10";
            strictEqual(numericInput.value, 0);
        });
    });
});
