interface IPageTitleProps {
  title: string;
  /** Hide the banner below md, e.g. where the page shows its own heading. */
  hideOnMobile?: boolean;
}

/**
 * Renders page title for each page.
 * @function PageTitle
 * @param {string} title - Title for the page. Is set in <title>{title}</title>
 * @param {boolean?} hideOnMobile - Hide the banner below the md breakpoint
 * @returns {JSX.Element} - Rendered component
 */
const PageTitle = ({ title, hideOnMobile = false }: IPageTitleProps) => (
  <section
    className={`w-full bg-surface border-b border-border${hideOnMobile ? ' max-md:hidden' : ''}`}
  >
    <div className="container mx-auto py-12 px-6">
      <h1 className="text-2xl text-center tracking-wider text-primary-dark uppercase">
        {title}
      </h1>
    </div>
  </section>
);

export default PageTitle;
