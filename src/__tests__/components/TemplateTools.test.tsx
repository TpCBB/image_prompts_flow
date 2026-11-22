import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { TemplateFields, ReferenceHint } from '@/components/TemplateTools';
import { imageExtension } from '@/components/SaveOriginal';

it('edits only the poster slot and preserves other manual edits', () => {
  const change = vi.fn();
  const { rerender } = render(
    <TemplateFields id={1063} lang="zh" text="{旧标题} 我的手写内容" change={change} />,
  );
  fireEvent.change(screen.getByLabelText('海报标题'), { target: { value: '夏日 $&' } });
  expect(change).toHaveBeenCalledWith('{夏日 $&} 我的手写内容');
  rerender(<TemplateFields id={9999} lang="zh" text="{旧标题}" change={change} />);
  expect(screen.queryByRole('textbox')).toBeNull();
});
it('limits reference hints to curated entries', () => {
  const { rerender } = render(<ReferenceHint id={1115} lang="zh" />);
  expect(screen.getByText('建议上传待修复的原图')).toBeVisible();
  rerender(<ReferenceHint id={1063} lang="zh" />);
  expect(screen.queryByText(/建议上传/)).toBeNull();
});
it('assigns file extensions by original bytes, never by the provider URL suffix', () => {
  expect(imageExtension(Uint8Array.from([255, 216, 255, 224]))).toBe('jpg');
  expect(imageExtension(new TextEncoder().encode('RIFFxxxxWEBP'))).toBe('webp');
  expect(imageExtension(new TextEncoder().encode('<html>error'))).toBeNull();
});
