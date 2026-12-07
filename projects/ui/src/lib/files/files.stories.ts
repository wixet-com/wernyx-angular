import { type Meta, type StoryObj } from '@storybook/angular-vite';
import { WX_FILES } from './file';
import { WxInputFiles } from './input-files';

const meta: Meta<WxInputFiles> = {
  title: 'UI/Files',
  component: WxInputFiles,
  tags: ['autodocs'],
  decorators: [(story) => ({ ...story(), moduleMetadata: { imports: [WX_FILES] } })],
};
export default meta;

type Story = StoryObj<WxInputFiles>;

export const Dropzone: Story = {
  render: () => ({
    template: `
      <wx-input-files class="max-w-xl" label="Select videos" accept="video/*" multiple
                      hint="MP4, MOV or WebM · up to 5 GB">
        Drag videos here or <span class="font-semibold text-primary">browse</span>
      </wx-input-files>`,
  }),
};

export const Disabled: Story = {
  render: () => ({
    template: `<wx-input-files class="max-w-xl" label="Select files" disabled />`,
  }),
};

const mb = (n: number) => ({ name: '', size: n * 1024 * 1024 });

export const FileList: Story = {
  render: () => ({
    props: {
      queued: { ...mb(84.2), name: 'candidate-interview-01.mp4' },
      uploading: { ...mb(412), name: 'demo-call.webm' },
      done: { ...mb(23.7), name: 'onboarding.mov' },
      failed: { ...mb(1.1), name: 'notes.txt' },
    },
    template: `
      <ul wxFileList class="max-w-xl">
        <li wx-file [file]="queued" status="Queued">
          <button wxFileAction aria-label="Remove from queue" title="Remove from queue">
            <svg wxIcon="x" class="size-4" aria-hidden="true"></svg>
          </button>
        </li>
        <li wx-file [file]="uploading" status="Uploading" tone="loading" [progress]="42">
          <button wxFileAction aria-label="Cancel" title="Cancel">
            <svg wxIcon="x" class="size-4" aria-hidden="true"></svg>
          </button>
        </li>
        <li wx-file [file]="done" status="Transferred" tone="success"></li>
        <li wx-file [file]="failed" status="Invalid" tone="danger">
          <p class="m-0 text-danger">The file must have a video MIME type.</p>
          <button wxFileAction aria-label="Retry" title="Retry">
            <svg wxIcon="rotate-ccw" class="size-4" aria-hidden="true"></svg>
          </button>
        </li>
      </ul>`,
  }),
};
