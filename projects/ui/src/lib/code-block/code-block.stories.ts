import { Component } from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular-vite';
import { WxCodeBlock } from './code-block';

@Component({
  selector: 'story-code-blocks',
  imports: [WxCodeBlock],
  template: `
    <div class="grid max-w-2xl gap-6">
      <wx-code-block language="bash" [code]="curl" />
      <wx-code-block language="json" [code]="json" wrap />
    </div>
  `,
})
class CodeBlocks {
  protected readonly curl = `curl -X POST https://api.example.com/v1/orders \\
  -H "Authorization: Bearer $TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"name": "Customer interviews"}'`;
  protected readonly json = JSON.stringify(
    {
      id: 'col_01HZX3',
      name: 'Customer interviews',
      videos: 412,
      created_at: '2026-10-03T09:12:00Z',
      description: 'Long text that wraps instead of scrolling when the block uses the wrap option.',
    },
    null,
    2,
  );
}

/** Code to read and copy (API examples, JSON, commands). */
const meta: Meta<CodeBlocks> = {
  title: 'UI/Code block',
  component: CodeBlocks,
  parameters: { layout: 'padded' },
  globals: { a11y: { manual: true } },
};
export default meta;

export const Default: StoryObj<CodeBlocks> = {};
