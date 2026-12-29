import Cart from '@/components/Header/Cart.component';
import SVGMobileSearchIcon from '@/components/SVG/SVGMobileSearchIcon.component';

import Hamburger from '@/components/Footer/Hamburger.component';

/**
 * Navigation for the application.
 * Includes mobile menu.
 */
const Stickynav = () => (
  <nav id="footer" className="fixed bottom-0 z-50 w-full mt-40 md:hidden">
    <div className="container flex flex-wrap items-center justify-between px-6 py-3 mx-auto mt-0 md:min-w-96 bg-primary-dark">
      <Hamburger />
      <div className="flex items-center order-2 md:order-3" id="nav-content">
        <SVGMobileSearchIcon />
        <Cart stickyNav />
      </div>
    </div>
  </nav>
);

export default Stickynav;
