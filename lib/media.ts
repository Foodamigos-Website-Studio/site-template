const BASE = "https://sqkkoe6ytwdgem5j.public.blob.vercel-storage.com/01a29985-04f9-774b-8a79-01270c88a475/websites/2/photos"

export const MEDIA = {
  hero: { src: `${BASE}/hero-generated-mxxj9a58.jpg`, alt: "Handgezogene Biang-Biang-Nudeln mit Chiliöl in einer Schale" },
  ingredients: { src: `${BASE}/food-generated-mxxj9nz5.jpg`, alt: "Zutaten: Chilis, Sichuan-Pfeffer, Frühlingszwiebeln und Knoblauch" },
  dough: { src: `${BASE}/gallery-generated-mxxj9n4y.jpg`, alt: "Frischer Nudelteig wird von Hand gezogen" },
  texture: { src: `${BASE}/gallery-generated-mxxj9o9i.jpg`, alt: "Rote abstrakte Textur mit Chiliöl und Nudelbändern" },
  bao: { src: `${BASE}/food-generated-mxxj9njo.jpg`, alt: "Dampfende Bao Buns im Bambuskorb" },
} as const
