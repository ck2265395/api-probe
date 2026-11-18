// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import HomePage from './index';

describe('HomePage', () => {
  it('shows that authentication succeeded after leaving the login page', () => {
    render(<HomePage />);

    expect(screen.getByText('登录成功')).toBeInTheDocument();
  });
});
