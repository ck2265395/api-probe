// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import ScenarioEditor from './ScenarioEditor';

afterEach(cleanup);

describe('ScenarioEditor', () => {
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
});
