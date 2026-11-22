import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import SaveOriginal from '@/components/SaveOriginal';

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('never calls an inaccessible URL a successful download and offers the original instead', async () => {
  const fetch = vi.fn().mockRejectedValue(new TypeError('CORS'));
  vi.stubGlobal('fetch', fetch);
  const downloaded = vi.fn(); const src = 'https://images.example/one';
  render(<SaveOriginal src={src} id={7} lang="zh" onDownload={downloaded}/>);
  fireEvent.click(screen.getByRole('button',{name:'保存原图'}));
  expect(await screen.findByRole('link',{name:'打开原图'})).toHaveAttribute('href',src);
  expect(fetch.mock.calls[0][1]).toMatchObject({credentials:'omit',referrerPolicy:'no-referrer'});
  expect(downloaded).not.toHaveBeenCalled(); expect(screen.queryByText(/已请求下载/)).toBeNull();
});

it('downloads original bytes using the detected file type, without trusting a URL extension', async () => {
  const data = Uint8Array.from([255,216,255,224,0,16,74,70,73,70,0,1]);
  const response = new Response(data);
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(response));
  const make = vi.fn().mockReturnValue('blob:mock');
  class DownloadURL extends URL { static createObjectURL = make; static revokeObjectURL=vi.fn(); }
  vi.stubGlobal('URL',DownloadURL);
  let name='';vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(function(this:HTMLAnchorElement){name=this.download;});
  const downloaded=vi.fn();render(<SaveOriginal src="https://images.example/wrong.png" id={4} lang="zh" onDownload={downloaded}/>);
  fireEvent.click(screen.getByRole('button',{name:'保存原图'}));await screen.findByText(/已请求下载/);
  expect(name).toBe('generated-4.jpg');expect(downloaded).toHaveBeenCalledOnce();expect(new Uint8Array(await make.mock.calls[0][0].arrayBuffer())).toEqual(data);
});
