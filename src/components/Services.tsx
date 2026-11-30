import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { ArrowRight, Check, Clock, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { services, type Service } from "@/data/services";

const FEATURED_IDS = ["mvp-development", "static-websites", "dynamic-websites"];
const serviceLink = (s: Service) => s.href ?? `/services#${s.id}`;

/** Rotating brand-family gradients so tiles feel varied but coherent. */
const tileGradients = [
  "from-primary to-cyan",
  "from-cyan to-primary",
  "from-primary via-glow-secondary to-cyan",
];

const FeaturedCard = ({ service, index }: { service: Service; index: number }) => {
  const flagship = service.id === "mvp-development";
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      className="h-full"
    >
      <Link
        to={serviceLink(service)}
        className={`group relative flex flex-col h-full p-7 rounded-3xl border-glow card-gradient card-lift overflow-hidden ${
          flagship ? "ring-2 ring-primary/60" : ""
        }`}
      >
        {/* Top accent wash */}
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-primary/10 to-transparent pointer-events-none" />

        {flagship && (
          <span className="absolute top-5 right-5 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary text-primary-foreground text-xs font-semibold shadow-md">
            <Star className="w-3 h-3" /> Flagship
          </span>
        )}

        <div
          className={`relative w-14 h-14 rounded-2xl bg-gradient-to-br ${tileGradients[index % tileGradients.length]} flex items-center justify-center mb-5 shadow-lg transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3`}
        >
          <service.icon className="w-7 h-7 text-white" />
        </div>

        <h3 className="text-xl font-bold mb-2 group-hover:text-primary transition-colors">
          {service.menuTitle}
        </h3>
        <p className="text-sm text-muted-foreground leading-relaxed mb-5">
          {service.shortDescription}
        </p>

        <ul className="space-y-2 mb-6">
          {service.features.slice(0, 3).map((f) => (
            <li key={f} className="flex items-start gap-2 text-sm">
              <Check className="w-4 h-4 text-primary mt-0.5 shrink-0" />
              <span className="text-foreground/90">{f}</span>
            </li>
          ))}
        </ul>

        <div className="mt-auto flex items-center justify-between pt-4 border-t border-border/70">
          {service.timeline && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
              <Clock className="w-3 h-3" /> {service.timeline}
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
            Explore
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
          </span>
        </div>
      </Link>
    </motion.div>
  );
};

const CompactCard = ({ service, index }: { service: Service; index: number }) => (
  <motion.div
    initial={{ opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-60px" }}
    transition={{ duration: 0.4, delay: (index % 3) * 0.08 }}
    className="h-full"
  >
    <Link
      to={serviceLink(service)}
      className="group flex items-center gap-4 h-full p-5 rounded-2xl border-glow card-gradient card-lift"
    >
      <div
        className={`w-12 h-12 shrink-0 rounded-xl bg-gradient-to-br ${tileGradients[index % tileGradients.length]} flex items-center justify-center shadow-md transition-transform duration-300 group-hover:scale-110`}
      >
        <service.icon className="w-5 h-5 text-white" />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold group-hover:text-primary transition-colors">
          {service.menuTitle}
        </h3>
        <p className="text-sm text-muted-foreground truncate">{service.benefit}</p>
      </div>
      <ArrowRight className="w-4 h-4 shrink-0 text-muted-foreground opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-primary transition-all duration-200" />
    </Link>
  </motion.div>
);

export const Services = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  const featured = FEATURED_IDS.map((id) => services.find((s) => s.id === id)!).filter(Boolean);
  const rest = services.filter((s) => !FEATURED_IDS.includes(s.id));

  return (
    <section id="services" className="py-24 relative">
      <div className="absolute inset-0 hero-gradient opacity-50" />

      <div className="container relative z-10">
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-14"
        >
          <span className="text-sm font-medium text-primary mb-4 block">Our Services</span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-6">
            Everything You Need to Build & Grow Online
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            From a fast static website to a full AI-powered product — and the SEO, marketing, and
            automation to make it pay for itself.
          </p>
        </motion.div>

        {/* Featured builds */}
        <div className="grid md:grid-cols-3 gap-6 mb-6">
          {featured.map((service, i) => (
            <FeaturedCard key={service.id} service={service} index={i} />
          ))}
        </div>

        {/* Supporting services */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rest.map((service, i) => (
            <CompactCard key={service.id} service={service} index={i} />
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-10 text-center"
        >
          <Link
            to="/services"
            className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
          >
            See full details & deliverables for every service
            <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
};
