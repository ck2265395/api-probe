// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ScenarioEditor from './ScenarioEditor';

afterEach(cleanup);
beforeEach(() => localStorage.clear());

describe('ScenarioEditor', () => {
  it('keeps the toolbar row compact so panels start at the top', () => {
    const { container } = render(<ScenarioEditor />);
    const editor = container.firstElementChild;

    expect(editor).not.toBeNull();
    expect(getComputedStyle(editor as Element).gridTemplateRows).toBe('auto 1fr');
  });

  it('adds and edits an API request step', () => {
    render(<ScenarioEditor />);

    expect(screen.getByText('管理员登录')).toBeInTheDocument();
    expect(screen.getByText('删除测试配置')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '添加请求' }));
    expect(screen.getByDisplayValue('新请求')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('请求路径'), { target: { value: '/api/v1/admin/config' } });
    expect(screen.getByDisplayValue('/api/v1/admin/config')).toBeInTheDocument();
  });

  it('adds a response assertion to the selected step', () => {
    render(<ScenarioEditor />);

    fireEvent.click(screen.getByRole('tab', { name: '断言' }));
    fireEvent.click(screen.getByRole('button', { name: /添加断言/ }));

    expect(screen.getByText('状态码 等于 200')).toBeInTheDocument();
  });

  it('saves a local draft using the scenario definition shape', () => {
    render(<ScenarioEditor />);

    fireEvent.click(screen.getByRole('button', { name: /保存草稿/ }));

    const draft = JSON.parse(localStorage.getItem('api-probe:scenario-draft') || '{}');
    expect(draft.name).toBe('配置文件 CRUD 拨测');
    expect(draft.steps[0]).toMatchObject({ id: 'login', method: 'POST', kind: 'NORMAL' });
    expect(draft.steps[3]).toMatchObject({ id: 'delete', kind: 'CLEANUP' });
  });

  it('sends the selected step and displays its result', async () => {
    const sendStep = vi.fn(async () => ({ status: 'SUCCESS' as const, durationMs: 28, assertions: [] }));
    render(<ScenarioEditor sendStep={sendStep} />);

    fireEvent.click(screen.getByRole('button', { name: /发送/ }));

    expect(await screen.findByText('SUCCESS')).toBeInTheDocument();
    expect(screen.getByText('28 ms')).toBeInTheDocument();
    expect(sendStep).toHaveBeenCalledWith(expect.objectContaining({
      baseUrl: 'https://api.example.com',
      step: expect.objectContaining({ id: 'login', method: 'POST' }),
    }));
  });
});
