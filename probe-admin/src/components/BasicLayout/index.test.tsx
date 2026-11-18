// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import BasicLayout from './index';

describe('BasicLayout', () => {
  beforeAll(() => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        addEventListener: vi.fn(),
        addListener: vi.fn(),
        dispatchEvent: vi.fn(),
        matches: false,
        media: query,
        onchange: null,
        removeEventListener: vi.fn(),
        removeListener: vi.fn(),
      })),
    });
  });

  it('renders the matched child page in the content area', () => {
    render(
      <MemoryRouter initialEntries={['/platforms']}>
        <Routes>
          <Route path="/" element={<BasicLayout />}>
            <Route path="platforms" element={<div>平台环境内容</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('平台环境内容')).toBeInTheDocument();
    expect(screen.getAllByText('API Probe')).toHaveLength(1);
  });
});

