import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import Hamburger from '@/components/Footer/Hamburger.component';
import LINKS from '@/utils/constants/LINKS';

/**
 * jsdom cannot open popovers (the menu stays hidden, hence `hidden: true`), so these tests cover the markup and what the
 * component adds. Opening and closing is tested in a real browser, see
 * src/tests/MobileMenu/MobileMenu.spec.ts.
 */
const toggle = () => screen.getByRole('button', { name: 'Meny' });
const menu = () => screen.getByRole('list', { hidden: true });
const fireToggle = (newState: 'open' | 'closed') =>
  fireEvent(menu(), Object.assign(new Event('toggle'), { newState }));

describe('Hamburger', () => {
  const hidePopover = vi.fn();

  beforeEach(() => {
    HTMLElement.prototype.hidePopover = hidePopover;
  });

  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover');
  });

  it('has a button that controls the menu popover', () => {
    render(<Hamburger />);
    expect(menu()).toHaveAttribute('popover', 'auto');
    expect(toggle()).toHaveAttribute('popovertarget', menu().id);
  });

  it('renders a plain link for every navigation entry', () => {
    render(<Hamburger />);
    for (const { title, href } of LINKS) {
      expect(screen.getByRole('link', { name: title, hidden: true })).toHaveAttribute('href', href);
    }
    expect(screen.getAllByRole('button', { hidden: true })).toHaveLength(1);
  });

  it('shows an X only while the menu is open', () => {
    render(<Hamburger />);
    const firstLine = toggle().children[1];
    expect(firstLine).not.toHaveClass('rotate-45');

    fireToggle('open');
    expect(firstLine).toHaveClass('rotate-45');

    fireToggle('closed');
    expect(firstLine).not.toHaveClass('rotate-45');
  });

  it('closes the menu when a link is chosen', () => {
    render(<Hamburger />);
    fireEvent.click(screen.getByRole('link', { name: 'Produkter', hidden: true }));
    expect(hidePopover).toHaveBeenCalledOnce();
  });
});
