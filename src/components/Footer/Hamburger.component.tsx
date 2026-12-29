'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';

import LINKS from '@/utils/constants/LINKS';

// The spans in the button ignore the pointer, so the button itself is clicked.
// Otherwise Safari's Tab key skips the open menu, and Escape loses focus.
const hamburgerLine =
  'pointer-events-none h-1 w-10 my-1 rounded-full bg-white transition ease transform duration-200';

/**
 * Mobile menu: a hamburger button that animates to an X, and the menu it opens.
 *
 * The menu is a native popover, so the browser handles opening, Escape, tapping
 * outside, focus and the button's expanded state. The entry and exit animation is
 * in globals.css (`#mobile-menu`).
 * @function Hamburger
 * @returns {JSX.Element} - Rendered component
 */
const Hamburger = () => {
  const menuRef = useRef<HTMLUListElement>(null);
  // Only drives the X icon; the browser owns the real open state
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="bg-primary-dark">
      <button
        className="flex flex-col w-16 rounded-sm justify-center items-center cursor-pointer"
        data-testid="hamburger"
        popoverTarget="mobile-menu"
        type="button"
      >
        <span className="sr-only pointer-events-none">Meny</span>
        <span
          className={`${hamburgerLine} ${isOpen ? 'rotate-45 translate-y-3' : ''}`}
        />
        <span className={`${hamburgerLine} ${isOpen ? 'opacity-0' : ''}`} />
        <span
          className={`${hamburgerLine} ${isOpen ? '-rotate-45 -translate-y-3' : ''}`}
        />
      </button>
      <ul
        ref={menuRef}
        id="mobile-menu"
        popover="auto"
        className="text-center text-text bg-surface"
        onToggle={(event) => setIsOpen(event.newState === 'open')}
      >
        {LINKS.map(({ id, title, href }) => (
          <li key={id} className="border-t border-border">
            <Link
              href={href}
              className="block p-6 text-xl hover:text-black hover:underline"
              onClick={() => menuRef.current?.hidePopover()}
            >
              {title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Hamburger;
