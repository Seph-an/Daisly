// @vitest-environment jsdom
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { expect, it } from 'vitest';

it('Polotno resolves an editor that preserves formatting and escapes exported HTML', async () => {
  const resolveEditor = createRequire(import.meta.resolve('polotno')).resolve;
  const { default: Editor } = await import(
    pathToFileURL(resolveEditor('quill')).href
  );
  const root = document.body.appendChild(document.createElement('div'));
  const editor = new Editor(root, { formats: ['bold', 'link'] });
  const text = 'Tom & <Alice>';
  editor.setText(text);
  editor.formatText(0, 3, 'bold', true);
  const preview = document.createElement('div');
  preview.innerHTML = editor.getSemanticHTML();
  expect(preview.textContent.replaceAll('\u00a0', ' ')).toContain(text);
  expect(preview.querySelector('strong').textContent).toBe('Tom');
  expect(preview.querySelector('alice')).toBeNull();
});
