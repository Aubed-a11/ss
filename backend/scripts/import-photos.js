// Recrée les produits à partir des photos restées dans uploads/.
// Les produits sont créés en brouillon (invisibles sur la boutique) :
// complétez les prix, contenances et stocks dans l'admin, puis publiez-les.
// Les produits déjà présents (même nom) sont ignorés : le script peut être relancé.
// Usage : node scripts/import-photos.js
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const { products } = require('../db');

const P = (f) => `/uploads/${f}`;
const LIST = [
  { name: "L'homme que j'aime Sport", famille: 'Frais', short: 'G Parfums', images: ['1774727788891-678448937.jpg'] },
  { name: "L'homme que j'aime Extrême", famille: 'Boisé', short: 'G Parfums', images: ['1774728019047-457967990.jpg'] },
  { name: 'Happy Fragrance 33H', famille: 'Frais', short: 'Aromatique fougère', images: ['1774728336570-40258595.jpg'] },
  { name: 'Happy Fragrance, flacon bleu', famille: 'Frais', short: 'Happy Fragrance', images: ['1774728489876-436828643.jpg', '1774728503093-753419357.jpg'] },
  { name: 'Happy Fragrance F88', famille: 'Ambré', short: 'Ambré floral', images: ['1774729043267-442713364.jpg'] },
  { name: 'Happy Fragrance, flacon ambré', famille: 'Boisé', short: 'Happy Fragrance', images: ['1774729552984-674760245.jpg'] },
  { name: 'Deep in my Heart', famille: 'Floral', short: "Gouttes d'Amour", images: ['1774729832887-456183970.jpg'] },
  { name: 'Happy Fragrance, flacon rose', famille: 'Floral', short: 'Happy Fragrance', images: ['1774730163413-969070450.jpg', '1774730179803-315340502.jpg'] },
  { name: 'Les Étrangers', famille: 'Oriental', short: "Gouttes d'Amour, eau de parfum homme", images: ['1774731085011-750603814.jpg'] },
  { name: 'Assortiment de parfums', famille: 'Floral', short: 'Sélection de flacons', images: ['1774731557333-454745495.jpg'] },
  { name: 'Doc Fleur, brumes parfumées', famille: 'Soins', short: 'Brumes pour le corps', images: ['1774730862382-664840819.jpg'] },
  { name: 'Doc Fleur, sérum visage', famille: 'Soins', short: 'Soin du visage', images: ['1774730938941-259626713.jpg'] },
  { name: 'Doc Fleur, soins cheveux aloe vera et kératine', famille: 'Soins', short: 'Soin des cheveux', images: ['1774731370232-522963493.jpg'] },
  { name: 'Doc Fleur, huiles', famille: 'Soins', short: 'Huiles de soin', images: ['1774731459025-261359950.jpg'] },
  { name: 'Essences parfumées', famille: 'Maison', short: "Parfums d'ambiance", images: ['1774731186289-830184381.jpg'] },
  { name: "Diffuseur Jasmin, Gouttes d'Amour", famille: 'Maison', short: 'Diffuseur à bâtonnets', images: ['1774731299851-923882958.jpg'] },
  { name: 'Eau de linge Fleur de coton', famille: 'Maison', short: 'Parfum pour le linge', images: ['1774731663722-262607272.jpg'] },
  { name: 'Fondants parfumés et brûle parfum', famille: 'Maison', short: "Parfums d'ambiance", images: ['1774731840099-504443492.jpeg'] },
  { name: 'Nuit Exotique', famille: 'Maison', short: "Spray d'ambiance", images: ['1774731899864-264670075.jpg'] },
];

const uploads = path.join(__dirname, '..', 'uploads');
let created = 0; let skipped = 0;
for (const item of LIST) {
  if (products.findByName(item.name)) { skipped++; continue; }
  const images = item.images.filter((f) => fs.existsSync(path.join(uploads, f))).map(P);
  products.create({
    name: item.name, famille: item.famille, shortDescription: item.short,
    description: 'Description à compléter.', images, variants: [], isActive: false, isFeatured: false,
  });
  created++;
}
console.log(`${created} produits créés en brouillon, ${skipped} déjà présents.`);
console.log('Complétez-les dans Admin, Produits, puis publiez-les.');
