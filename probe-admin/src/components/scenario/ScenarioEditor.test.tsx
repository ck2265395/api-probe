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

    expect(screen.getByLabelText('期望状态码 2')).toHaveValue('200');
  });

  it('edits the expected status code of an assertion', () => {
    render(<ScenarioEditor />);

    fireEvent.click(screen.getByRole('tab', { name: '断言' }));
    fireEvent.change(screen.getByLabelText('期望状态码 1'), { target: { value: '202' } });

    expect(screen.getByLabelText('期望状态码 1')).toHaveValue('202');
  });

  it('saves a local draft using the scenario definition shape', () => {
    render(<ScenarioEditor />);

    fireEvent.click(screen.getByRole('button', { name: /保存草稿/ }));

    const draft = JSON.parse(localStorage.getItem('api-probe:scenario-draft') || '{}');
    expect(draft.name).toBe('配置文件 CRUD 拨测');
    expect(draft.steps[0]).toMatchObject({ id: 'login', method: 'POST', kind: 'NORMAL' });
    expect(draft.steps[3]).toMatchObject({ id: 'delete', kind: 'CLEANUP' });
  });

  it('restores request and runtime context after a refresh', () => {
    const view = render(<ScenarioEditor />);

    fireEvent.change(screen.getByLabelText('请求体内容'), { target: { value: '{"email":"probe@example.com"}' } });
    fireEvent.change(screen.getByLabelText('基础地址'), { target: { value: 'http://localhost:5000' } });
    view.unmount();

    render(<ScenarioEditor />);
    expect(screen.getByLabelText('请求体内容')).toHaveValue('{"email":"probe@example.com"}');
    expect(screen.getByLabelText('基础地址')).toHaveValue('http://localhost:5000');
  });

  it('selects a platform environment and fills its base URL', async () => {
    const loadPlatforms = vi.fn(async () => [{
      id: 'platform-1', name: 'Moondrop', code: 'moondrop', enabled: true,
      environments: [{
        id: 'env-1', platformId: 'platform-1', name: '测试环境', type: 'TESTING' as const,
        baseUrl: 'http://localhost:5000', variables: {}, configuredSecrets: [], tlsVerify: true, timeoutMs: 10000, enabled: true,
      }],
    }]);
    render(<ScenarioEditor loadPlatforms={loadPlatforms} />);

    fireEvent.mouseDown(screen.getByLabelText('目标环境'));
    fireEvent.click(await screen.findByText('Moondrop / 测试环境'));

    expect(screen.getByLabelText('基础地址')).toHaveValue('http://localhost:5000');
  });

  it('sends the selected step and displays its result', async () => {
    const sendStep = vi.fn(async () => ({
      status: 'SUCCESS' as const,
      durationMs: 28,
      assertions: [{ passed: true, message: '状态码断言通过', actual: 201, expected: 201 }],
      response: { status: 201, headers: {}, body: { code: 0 } },
    }));
    render(<ScenarioEditor sendStep={sendStep} />);

    fireEvent.click(screen.getByRole('button', { name: /发送/ }));

    expect(await screen.findByText('SUCCESS')).toBeInTheDocument();
    expect(screen.getByText('28 ms')).toBeInTheDocument();
    expect(screen.getByText('HTTP 201')).toBeInTheDocument();
    expect(screen.getByText(/"code": 0/)).toBeInTheDocument();
    expect(sendStep).toHaveBeenCalledWith(expect.objectContaining({
      baseUrl: 'https://api.example.com',
      step: expect.objectContaining({
        id: 'login',
        method: 'POST',
        assertions: [{ type: 'STATUS', operator: 'EQUALS', expected: 201 }],
      }),
    }));
  });
});
