// Imports
import { ReactNode } from 'react';

// Components
import Header from '@/components/Header/Header.component';
import PageTitle from '@/components/Layout/PageTitle.component';
import Footer from '@/components/Footer/Footer.component';
import Stickynav from '@/components/Footer/Stickynav.component';

interface ILayoutProps {
  children?: ReactNode;
  title: string;
  /** The page shows its own h1: hide the title banner below md and render it as plain text. */
  hideTitleOnMobile?: boolean;
}

/**
 * Renders layout for each page.
 * The document <title> is set by the route's `metadata` / `generateMetadata`.
 * @function Layout
 * @param {ReactNode} children - Children to be rendered by Layout component
 * @param {string} title - Visible page heading (rendered by PageTitle, except on "Hjem")
 * @param {boolean?} hideTitleOnMobile - Hide the PageTitle banner below md
 * @returns {JSX.Element} - Rendered component
 */

const Layout = ({
  children,
  title,
  hideTitleOnMobile = false,
}: Readonly<ILayoutProps>) => {
  return (
    <div className="flex flex-col min-h-screen w-full mx-auto bg-surface">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-60 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:text-primary-dark"
      >
        Hopp til hovedinnhold
      </a>
      <Header />
      {title === 'Hjem' ? (
        <main id="main-content" tabIndex={-1} className="flex-1 outline-none!">
          {children}
        </main>
      ) : (
        <main
          id="main-content"
          tabIndex={-1}
          className="container mx-auto px-6 flex-1 outline-none!"
        >
          <PageTitle title={title} hideOnMobile={hideTitleOnMobile} />
          {children}
        </main>
      )}
      <div className="mt-auto">
        <Footer />
        <Stickynav />
      </div>
    </div>
  );
};

export default Layout;
