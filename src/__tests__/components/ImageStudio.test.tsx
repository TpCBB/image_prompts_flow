import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import ImageStudio from '@/components/ImageStudio';
import { preset, storeConfig } from '@/lib/image-generation';

afterEach(() => { cleanup(); sessionStorage.clear(); vi.unstubAllGlobals(); });

it('keeps the selected prompt through API setup, then generates using the edited text', async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({ data: [{ b64_json: 'AAAA' }] }));
  vi.stubGlobal('fetch', fetch);
  render(<ImageStudio initialPrompt="白猫" lang="zh" onClose={vi.fn()}/>);
  expect(screen.getByLabelText('提示词')).toHaveValue('白猫');
  fireEvent.click(screen.getByRole('button', { name: '配置 API 开始创作' }));
  fireEvent.change(screen.getByLabelText('服务商'), { target: { value: 'custom' } });
  fireEvent.change(screen.getByLabelText('Base URL'), { target: { value: 'http://127.0.0.1:8317/v1' } });
  fireEvent.change(screen.getByLabelText('图片模型'), { target: { value: 'my-model' } });
  fireEvent.change(screen.getByLabelText('API Key'), { target: { value: 'demo' } });
  fireEvent.click(screen.getByRole('button', { name: '保存设置' }));
  expect(fetch).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('提示词'), { target: { value: '窗边的白猫' } });
  fireEvent.click(screen.getByRole('button', { name: '生成图片' }));
  expect(await screen.findByRole('img', { name: '生成结果' })).toHaveAttribute('src', 'data:image/png;base64,AAAA');
  expect(JSON.parse(fetch.mock.calls[0][1].body).prompt).toBe('窗边的白猫');
});

it('aborts when the studio is closed and does not send the key to a changed destination', () => {
  storeConfig({ ...preset('openai'), model: 'saved', key: 'demo' });
  const fetch = vi.fn().mockImplementation(() => new Promise(() => {})); vi.stubGlobal('fetch', fetch);
  const { unmount } = render(<ImageStudio initialPrompt="cat" lang="en" onClose={vi.fn()}/>);
  fireEvent.click(screen.getByRole('button', { name: /API settings/ }));
  fireEvent.change(screen.getByLabelText('Base URL'), { target: { value: 'https://example.org/v1' } });
  expect(screen.getByLabelText('API Key')).toHaveValue('');
  fireEvent.click(screen.getByRole('button', { name: /API settings/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Generate image' }));
  expect(fetch.mock.calls[0][0]).toBe('https://api.openai.com/v1/images/generations');
  unmount(); expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
});

it('uses the exact catalog ID for the paid test, even if it is an opaque alias', async () => {
  storeConfig({ ...preset('openai'), model: 'stale', key: 'demo' });
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ data:[{id:'gpt-image-2.5'}] }))
    .mockResolvedValue(Response.json({data:[{b64_json:'AAAA'}]})); vi.stubGlobal('fetch', fetch);
  render(<ImageStudio initialPrompt="private prompt" lang="zh" onClose={vi.fn()}/>);
  fireEvent.click(screen.getByRole('button', {name:/API 设置/}));
  expect(fetch).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', {name:'测试连接并拉取模型'}));
  fireEvent.change(await screen.findByRole('combobox', {name:'图片模型'}), { target: {value:'gpt-image-2.5'} });
  expect(screen.getByLabelText('图片模型')).toHaveValue('gpt-image-2.5');
  fireEvent.click(screen.getByRole('button', {name:/测试出图/}));
  expect(await screen.findByAltText('测试结果')).toBeInTheDocument();
  expect(JSON.parse(fetch.mock.calls[1][1].body)).toMatchObject({model:'gpt-image-2.5', n:1});
  expect(fetch.mock.calls[1][1].body).not.toContain('private prompt');
  fireEvent.click(screen.getByRole('button', {name:'保存设置'}));
  expect(fetch).toHaveBeenCalledTimes(2);
});

it('aborts a stale catalog request and clears the unsaved key when the destination changes', () => {
  storeConfig({ ...preset('custom'), model:'gpt-image-2.5', base:'https://example.org/v1', key:'demo' });
  const fetch = vi.fn().mockImplementation(() => new Promise(() => {}));vi.stubGlobal('fetch', fetch);
  render(<ImageStudio initialPrompt="cat" lang="en" onClose={vi.fn()}/>);
  fireEvent.click(screen.getByRole('button', {name:/API settings/}));
  fireEvent.click(screen.getByRole('button', {name:/Test connection/}));
  fireEvent.change(screen.getByLabelText('Base URL'), {target: {value:'https://example.net/v1'}});
  expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
  expect(screen.getByLabelText('API Key')).toHaveValue('');
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('shows zero models when the catalog is empty without inventing a fallback', async () => {
  storeConfig({...preset('custom'), base:'https://example.org/v1', model:'stale', key:'demo'});
  const fetch = vi.fn().mockResolvedValue(Response.json({data:[]})); vi.stubGlobal('fetch',fetch);
  render(<ImageStudio initialPrompt="cat" lang="zh" onClose={vi.fn()}/>);
  fireEvent.click(screen.getByRole('button', {name:/API 设置/}));
  fireEvent.click(screen.getByRole('button', {name:'测试连接并拉取模型'}));
  expect(await screen.findByText('接口返回 0 个模型。')).toBeInTheDocument();
  expect(screen.getByRole('combobox', {name:'图片模型'})).toHaveValue('');
  expect(screen.getByRole('button', {name:/测试出图/})).toBeDisabled();
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('appends, rejects overflow without losing files, removes and sends the six chosen references', async () => {
  storeConfig({...preset('custom'), base:'https://example.org/v1', model:'from-api', key:'demo'});
  vi.stubGlobal('Image', class { async decode() {} });
  const fetch = vi.fn().mockResolvedValue(Response.json({data:[{b64_json:'AA=='}]})); vi.stubGlobal('fetch',fetch);
  render(<ImageStudio initialPrompt="cat" lang="zh" onClose={vi.fn()}/>);
  const input = screen.getByLabelText('选择参考图');
  const files = Array.from({length:7}, (_,i) => new File([`${i}`],`${i}.png`,{type:'image/png'}));
  fireEvent.change(input,{target:{files:files.slice(0,4)}});
  await screen.findByAltText('参考图 4');
  const drop = () => fireEvent.drop(input.closest('section')!, {dataTransfer:{files:files.slice(4)}});
  drop(); expect(screen.getByRole('alert')).toHaveTextContent('本次未添加');
  expect(screen.queryByAltText('参考图 5')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'移除参考图 2'})); drop(); await screen.findByAltText('参考图 6');
  expect(input).toBeDisabled(); expect(fetch).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', {name:'生成图片'}));
  await screen.findByAltText('生成结果');
  expect(fetch.mock.calls[0][1].body.getAll('image[]')).toHaveLength(6);
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('browses without changing the draft and keeps the uploaded reference when applying a searched prompt', async () => {
  const close = vi.fn();
  const fetch = vi.fn(async (url: string) => {
    const params = new URL(url, location.href).searchParams;
    expect(params.get('prompt_type')).toBe('image');
    const title = params.get('search') === '夜景' ? '城市夜景' : '人像';
    return Response.json({ success: true, data: [{ id: 1, title, prompt: `全文：${title}` }], pagination: { hasMore: false } });
  });
  vi.stubGlobal('fetch', fetch);
  vi.stubGlobal('Image', class { decode() { return Promise.resolve(); } });
  render(<ImageStudio initialPrompt="我的草稿" lang="zh" onClose={close}/>);
  fireEvent.change(screen.getByLabelText('选择参考图'), { target: { files: [new File(['test'], 'portrait.png', { type: 'image/png' })] } });
  const reference = await screen.findByAltText('参考图 1');
  const browse = screen.getByRole('button', { name: '找提示词' });
  browse.focus(); fireEvent.click(browse);
  fireEvent.click(await screen.findByRole('button', { name: '人像' }));
  expect(screen.getByText('全文：人像')).toBeVisible();
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(close).not.toHaveBeenCalled();
  expect(browse).toHaveFocus();
  expect(screen.getByLabelText('提示词')).toHaveValue('我的草稿');
  fireEvent.click(browse);
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: '夜景' } });
  fireEvent.click(await screen.findByRole('button', { name: '城市夜景' }));
  fireEvent.click(screen.getByRole('button', { name: '替换当前提示词' }));
  expect(screen.queryByRole('dialog', { name: '提示词库' })).not.toBeInTheDocument();
  expect(screen.getByLabelText('提示词')).toHaveValue('全文：城市夜景');
  expect(screen.getByAltText('参考图 1')).toBe(reference);
  expect(screen.getByText(/portrait\.png/)).toBeVisible();
  expect(close).not.toHaveBeenCalled();
});

it('restores independent drafts, copies the styled text with no key, and discards one draft', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {configurable:true, value:{writeText}});
  const launch = (id:number) => render(<ImageStudio initialPrompt={`模板${id}`} sourceId={id} lang="zh" onClose={vi.fn()}/>);
  launch(1); fireEvent.change(screen.getByLabelText('提示词'),{target:{value:'白猫'}});
  fireEvent.click(screen.getByRole('button',{name:'水彩插画'})); cleanup();
  launch(2);expect(screen.getByLabelText('提示词')).toHaveValue('模板2');cleanup();
  launch(1);expect(screen.getByLabelText('提示词')).toHaveValue('白猫');
  fireEvent.click(screen.getByRole('button',{name:'复制最终提示词'}));await screen.findByText('已复制!');
  expect(writeText).toHaveBeenCalledWith('白猫\n\n画面风格：水彩插画');
  fireEvent.click(screen.getByText('丢弃草稿'));cleanup();launch(1);
  expect(screen.getByLabelText('提示词')).toHaveValue('模板1');expect(screen.getByText('原提示词')).toHaveAttribute('aria-pressed','true');
});
