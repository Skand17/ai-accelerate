import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Logo } from "@/components/Logo";
import { services } from "@/data/services";

const navLinks = [
  { name: "Home", path: "/" },
  { name: "Pricing", path: "/pricing" },
  { name: "Blog", path: "/blog" },
  { name: "About", path: "/about" },
  { name: "Contact", path: "/contact" },
];

const serviceLink = (s: (typeof services)[number]) => s.href ?? `/services#${s.id}`;

/** Hover/click mega-menu listing every service with icon + benefit. */
const ServicesMegaMenu = ({ active }: { active: boolean }) => {
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>();

  const openNow = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(true);
  };
  const closeSoon = () => {
    closeTimer.current = setTimeout(() => setOpen(false), 150);
  };

  return (
    <div className="relative" onMouseEnter={openNow} onMouseLeave={closeSoon}>
      <Link
        to="/services"
        onClick={() => setOpen(false)}
        className={`inline-flex items-center gap-1 text-sm font-medium transition-colors duration-200 hover:text-primary ${
          active || open ? "text-primary" : "text-muted-foreground"
        }`}
        aria-expanded={open}
      >
        Services
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </Link>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 14, x: "-50%", scale: 0.98 }}
            animate={{ opacity: 1, y: 0, x: "-50%", scale: 1 }}
            exit={{ opacity: 0, y: 10, x: "-50%", scale: 0.98 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="absolute left-1/2 top-full z-50 pt-4 w-[640px] lg:w-[760px]"
          >
            <div className="rounded-2xl border border-border glass shadow-xl overflow-hidden">
              <div className="grid grid-cols-3 gap-1 p-3">
                {services.map((s, i) => (
                  <motion.div
                    key={s.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: 0.03 * i }}
                  >
                    <Link
                      to={serviceLink(s)}
                      onClick={() => setOpen(false)}
                      className="group flex items-start gap-3 rounded-xl p-3 hover:bg-secondary transition-colors"
                    >
                      <span className="mt-0.5 flex w-9 h-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 group-hover:bg-primary group-hover:scale-110 transition-all duration-200">
                        <s.icon className="w-[18px] h-[18px] text-primary group-hover:text-primary-foreground transition-colors" />
                      </span>
                      <span>
                        <span className="block text-sm font-semibold group-hover:text-primary transition-colors">
                          {s.menuTitle}
                        </span>
                        <span className="block text-xs text-muted-foreground leading-snug mt-0.5">
                          {s.benefit}
                        </span>
                      </span>
                    </Link>
                  </motion.div>
                ))}
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-border bg-secondary/40 px-5 py-3">
                <Link
                  to="/services"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                >
                  View all services
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to="/contact"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
                >
                  Get a fixed-price quote
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setMobileServicesOpen(false);
  }, [location]);

  // Lock page scroll while the drawer is open
  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  const servicesActive = location.pathname.startsWith("/services");

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled ? "glass border-b border-border py-3" : "bg-transparent py-5"
      }`}
    >
      <div className="container flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <Logo className="h-9 sm:h-10 transition-transform duration-300 group-hover:scale-105" />
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-8">
          <Link
            to="/"
            className={`text-sm font-medium transition-colors duration-200 hover:text-primary ${
              location.pathname === "/" ? "text-primary" : "text-muted-foreground"
            }`}
          >
            Home
          </Link>
          <ServicesMegaMenu active={servicesActive} />
          {navLinks.slice(1).map((link) => (
            <Link
              key={link.name}
              to={link.path}
              className={`text-sm font-medium transition-colors duration-200 hover:text-primary ${
                location.pathname === link.path ? "text-primary" : "text-muted-foreground"
              }`}
            >
              {link.name}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <ThemeToggle />
          <Button variant="glow" size="sm" asChild>
            <Link to="/contact">Book Free Consultation</Link>
          </Button>
        </div>

        {/* Mobile Menu Button */}
        <div className="md:hidden flex items-center gap-1">
          <ThemeToggle />
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 text-foreground"
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu — left slide-in drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <div className="md:hidden">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 z-40 bg-foreground/40 backdrop-blur-sm"
            />
            {/* Drawer */}
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
              className="fixed left-0 top-0 bottom-0 z-50 w-[300px] max-w-[85vw] bg-background border-r border-border shadow-2xl flex flex-col"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-border">
                <Link to="/" onClick={() => setIsMobileMenuOpen(false)}>
                  <Logo className="h-8" />
                </Link>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label="Close menu"
                >
                  <X size={22} />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-1">
              <Link
                to="/"
                className={`text-base font-medium py-2.5 transition-colors duration-200 ${
                  location.pathname === "/"
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Home
              </Link>

              {/* Expandable services */}
              <button
                onClick={() => setMobileServicesOpen(!mobileServicesOpen)}
                className={`flex items-center justify-between text-base font-medium py-2.5 transition-colors duration-200 ${
                  servicesActive ? "text-primary" : "text-muted-foreground"
                }`}
                aria-expanded={mobileServicesOpen}
              >
                Services
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    mobileServicesOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              <AnimatePresence>
                {mobileServicesOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="flex flex-col gap-0.5 pb-2 pl-2 border-l-2 border-border ml-1">
                      {services.map((s) => (
                        <Link
                          key={s.id}
                          to={serviceLink(s)}
                          className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-secondary transition-colors"
                        >
                          <span className="flex w-8 h-8 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                            <s.icon className="w-4 h-4 text-primary" />
                          </span>
                          <span>
                            <span className="block text-sm font-medium">{s.menuTitle}</span>
                            <span className="block text-xs text-muted-foreground">{s.benefit}</span>
                          </span>
                        </Link>
                      ))}
                      <Link
                        to="/services"
                        className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium text-primary"
                      >
                        View all services
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {navLinks.slice(1).map((link) => (
                <Link
                  key={link.name}
                  to={link.path}
                  className={`text-base font-medium py-2.5 transition-colors duration-200 ${
                    location.pathname === link.path
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {link.name}
                </Link>
              ))}

              </nav>
              <div className="px-5 py-4 border-t border-border">
                <Button variant="glow" className="w-full" asChild>
                  <Link to="/contact">Book Free Consultation</Link>
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </header>
  );
};
