import { describe, it, expect, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import type { ReactNode } from 'react';
import manifest from '@/app/manifest';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import ErrorPage from '@/app/error';
import NotFound from '@/app/not-found';
import ToolPage from '@/app/page';
import { cn } from '@/lib/utils';
import { generateJsonLd, generateToolMetadata } from '@/lib/seo';
import toolConfig from '@/tool/tool.config';
import { getPublicSiteUrl, templateMetadata } from '@/tool/template-metadata';
import { urlEncoderDecoderTool } from '@/tool/tool-definition';
import { Canvas } from '@/tool/components/Canvas';
import { Sidebar } from '@/tool/components/Sidebar';
import { Toolbar } from '@/tool/components/Toolbar';
import { DEFAULT_STATE as BASE_DEFAULT_STATE } from '@/tool/types';
import type { ExporterLoader } from '@itsjust/core';

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('@/app/tool-client-wrapper', () => ({
  default: () => <div data-testid="tool-client-wrapper">tool-client-wrapper</div>,
}));

describe('app and seo', () => {
  const getOgImageUrl = (
    images: NonNullable<NonNullable<ReturnType<typeof generateToolMetadata>['openGraph']>['images']>
  ): string | undefined => {
    const list = Array.isArray(images) ? images : [images];
    const first = list[0];
    if (!first) return undefined;
    if (typeof first === 'string') return first;
    if (first instanceof URL) return first.toString();
    return String(first.url);
  };

  it('builds metadata and json-ld values', () => {
    const metadata = generateToolMetadata(toolConfig);
    const jsonLd = generateJsonLd(toolConfig);

    expect(metadata.creator).toBe(toolConfig.name);
    expect(metadata.metadataBase?.toString()).toBe('http://localhost:3000/');
    const ogUrl = metadata.openGraph?.images ? getOgImageUrl(metadata.openGraph.images) : undefined;
    expect(ogUrl).toContain('/og.svg');
    expect(jsonLd.url).toBe('http://localhost:3000');
    expect(jsonLd.featureList.length).toBeGreaterThan(0);
  });

  it('returns site manifest, robots and sitemap', () => {
    const man = manifest();
    const rob = robots();
    const site = sitemap();

    expect(man.name).toBe(toolConfig.name);
    expect(rob.rules).toEqual(expect.arrayContaining([expect.objectContaining({ allow: '/' })]));
    expect(site[0]?.url).toBe('http://localhost:3000');
  });

  it('renders error and not-found pages', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<ErrorPage error={new Error('boom')} reset={() => {}} />);
    expect(screen.getByText(/something went wrong/i)).toBeInTheDocument();
    cleanup();
    render(<NotFound />);
    expect(screen.getByText('Page not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go home' })).toHaveAttribute('href', '/');
    errSpy.mockRestore();
  });

  it('renders top-level tool page', () => {
    render(<ToolPage />);
    expect(screen.getByTestId('tool-client-wrapper')).toBeInTheDocument();
    expect(document.querySelector('script[type="application/ld+json"]')).toBeInTheDocument();
  });

  it('covers tool definition and helper exports', async () => {
    expect(cn('a', undefined, 'b', false, null, 'c')).toBe('a b c');
    expect(getPublicSiteUrl()).toBe('http://localhost:3000');
    expect(templateMetadata.appName).toBe(toolConfig.name);
    expect(urlEncoderDecoderTool.name).toBe(toolConfig.name);
    expect(
      urlEncoderDecoderTool.deserialize({
        mode: 'decode',
        inputText: 'a%20b',
        history: [{ text: 'Decoded 5 chars → 3 chars', createdAt: '2026-11-21T10:00:00.000Z' }],
      })
    ).toEqual({
      success: true,
      data: {
        inputText: 'a%20b',
        mode: 'decode',
        encodeAsComponent: BASE_DEFAULT_STATE.encodeAsComponent,
        history: [{ text: 'Decoded 5 chars → 3 chars', createdAt: '2026-11-21T10:00:00.000Z' }],
      },
    });
    const repaired = urlEncoderDecoderTool.deserialize({ nope: true });
    expect(repaired.success).toBe(true);
    if (repaired.success) {
      expect(repaired.data.mode).toBe(BASE_DEFAULT_STATE.mode);
      expect(repaired.data.history).toEqual([]);
    }
    expect(urlEncoderDecoderTool.serialize({ ...BASE_DEFAULT_STATE, inputText: 'x y' })).toContain(
      '"inputText":"x y"'
    );
    const exporters =
      (urlEncoderDecoderTool as { exporters?: Array<{ loader: ExporterLoader }> }).exporters ?? [];
    expect(exporters).toHaveLength(4);
    const first = exporters[0];
    expect(first).toBeDefined();
    if (!first) throw new Error('missing exporter');
    const png = await (first.loader as ExporterLoader)();
    const resolved = 'default' in png ? png.default : png.exporter;
    expect(resolved.format).toBe('png');
  });

  it('renders tool components with live output', () => {
    render(
      <>
        <Toolbar
          state={{ ...BASE_DEFAULT_STATE, inputText: 'a b?c=d' }}
          onChange={() => {}}
          onCopyResult={() => {}}
        />
        <Sidebar state={{ ...BASE_DEFAULT_STATE }} onChange={() => {}} />
        <Canvas
          state={{ ...BASE_DEFAULT_STATE, mode: 'encode', inputText: 'a b?c=d' }}
          onChange={() => {}}
        />
      </>
    );

    expect(screen.getByTestId('mode-tab-encode')).toBeInTheDocument();
    expect(screen.getByTestId('mode-tab-decode')).toBeInTheDocument();
    expect(screen.getByTestId('output-text')).toHaveValue('a%20b%3Fc%3Dd');
    expect(screen.getByTestId('sidebar-history-empty')).toBeInTheDocument();
    expect(screen.getByTestId('toolbar-encode')).toBeInTheDocument();
    expect(screen.getByTestId('btn-copy-result')).toBeInTheDocument();
  });
});
