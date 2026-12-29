interface IPageTitleProps {
  title: string;
  /** The page has its own h1: hide the banner below md and do not make it a heading. */
  hideOnMobile?: boolean;
}

/**
 * Renders page title for each page.
 * @function PageTitle
 * @param {string} title - Title for the page. Is set in <title>{title}</title>
 * @param {boolean?} hideOnMobile - Hide the banner below md and render plain text, not an h1
 * @returns {JSX.Element} - Rendered component
 */
const PageTitle = ({ title, hideOnMobile = false }: IPageTitleProps) => {
  // One h1 per page
  const Title = hideOnMobile ? 'p' : 'h1';

  return (
    <section
      className={`w-full bg-surface border-b border-border${hideOnMobile ? ' max-md:hidden' : ''}`}
    >
      <div className="container mx-auto py-12 px-6">
        <Title className="text-2xl text-center tracking-wider text-primary-dark uppercase">
          {title}
        </Title>
      </div>
    </section>
  );
};

export default PageTitle;
