// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import HomePage from './index';

vi.mock('../../services/modules/dashboard', () => ({
  getDashboard: vi.fn().mockResolvedValue({
    cleanupFailed: 0,
    enabledSchedules: 1,
    recent: [],
    runTotal: 2,
    scheduleTotal: 1,
    successRate: 100,
  }),
}));

describe('HomePage', () => {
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

  it('shows the probe dashboard after leaving the login page', () => {
    render(<HomePage />);

    expect(screen.getByText('拨测仪表盘')).toBeInTheDocument();
  });
});
