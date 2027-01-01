export type HeroSlide = {
  image: string;
  /** Which part of the photo stays in view when it is cropped, on phones and on wide screens. */
  focus: { phone: string; wide: string };
  title: string;
  cta: { label: string; href: string };
};

// Placeholder wording. Later the admin panel's "home page banner" setting supplies this.
export const HERO_SLIDES: HeroSlide[] = [
  {
    image: "/hero/1.jpg",
    focus: { phone: "48% 50%", wide: "50% 35%" },
    title: "Built for the rings",
    cta: { label: "Shop now", href: "/shop" },
  },
  {
    image: "/hero/2.jpg",
    focus: { phone: "82% 50%", wide: "50% 45%" },
    title: "Own every hold",
    cta: { label: "See what's new", href: "/shop" },
  },
  {
    image: "/hero/3.jpg",
    focus: { phone: "86% 50%", wide: "50% 30%" },
    title: "Train like it counts",
    cta: { label: "Shop all gear", href: "/shop" },
  },
];
