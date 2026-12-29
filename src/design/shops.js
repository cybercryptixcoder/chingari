// Invented shops for the street. Names follow the period's naming habits
// (deity + trade, "Lunch Home", "Bhuvan", "& Co.", "& Sons", "Mart", "Depot",
// "Saloon", Irani "Café ... & Co.") without copying real businesses.
// en = English line, deva = Devanagari (Marathi/Hindi), gu = Gujarati,
// ur = Urdu, line = services/tagline, d = districts where it fits best.
export const SHOPS = [
  { en: 'Shree Ganesh Sweet Mart', deva: 'श्री गणेश स्वीट मार्ट', line: 'Pedha · Barfi · Farsan', icon: 'om', d: ['girgaon', 'kalbadevi'] },
  { en: 'Kamat Lunch Home', deva: 'कामत लंच होम', line: 'Pure Veg · Meals Ready', icon: 'leaf', d: ['girgaon', 'fort'] },
  { en: 'Laxmi Narayan Cloth Stores', deva: 'लक्ष्मी नारायण क्लॉथ स्टोर्स', gu: 'લક્ષ્મી નારાયણ ક્લોથ સ્ટોર્સ', line: 'Suitings · Shirtings · Sarees', icon: 'kalash', d: ['kalbadevi'] },
  { en: 'Mehta & Sons Jewellers', deva: 'मेहता एंड सन्स ज्वेलर्स', gu: 'મહેતા એન્ડ સન્સ જ્વેલર્સ', line: 'Gold · Silver · Diamonds', icon: 'diamond', d: ['kalbadevi', 'fort'] },
  { en: 'Patel Provision Stores', deva: 'पटेल प्रोव्हिजन स्टोर्स', gu: 'પટેલ પ્રોવિઝન સ્ટોર્સ', line: 'Grain · Oil · Masala', icon: 'kalash', d: ['kalbadevi', 'girgaon'] },
  { en: 'Café Kermani & Co.', deva: 'कॅफे करमानी', line: 'Bun Maska · Irani Chai · Kheema Pav', icon: 'cup', d: ['fort', 'bhendi', 'lamington'] },
  { en: 'Ganesh Radio & Electricals', deva: 'गणेश रेडिओ अँड इलेक्ट्रिकल्स', line: 'Transistors · Fans · Repairs', icon: 'bolt', d: ['lamington', 'girgaon'] },
  { en: 'Sai Krupa Hair Cutting Saloon', deva: 'साई कृपा केशकर्तनालय', line: 'A/C · Ladies Welcome', icon: 'scissors', d: ['girgaon', 'lamington'] },
  { en: 'Bharat Pharmacy', deva: 'भारत फार्मसी', line: 'Open 24 Hours', icon: 'cross', d: ['fort', 'girgaon', 'lamington'] },
  { en: 'Rajhans Typing Institute', deva: 'राजहंस टायपिंग इन्स्टिट्यूट', line: 'Shorthand · English · Marathi', icon: 'hand', d: ['girgaon', 'fort'] },
  { en: 'New Asha Bhuvan', deva: 'न्यू आशा भुवन', line: 'Udupi Restaurant · Family Room', icon: 'leaf', d: ['girgaon', 'lamington'] },
  { en: 'Jai Maharashtra Vada Pav', deva: 'जय महाराष्ट्र वडापाव', line: 'Garam Garam', icon: 'star', d: ['girgaon'] },
  { en: 'Taj Photo Studio', deva: 'ताज फोटो स्टुडिओ', line: 'Passport Photos in 1 Hour', icon: 'star', d: ['lamington', 'bhendi'] },
  { en: 'Anand Book Depot', deva: 'आनंद बुक डेपो', line: 'School & College Books', icon: 'hand', d: ['girgaon', 'fort'] },
  { en: 'Hashmi Attar House', deva: 'हाशमी अत्तर हाउस', ur: 'ہاشمی عطر ہاؤس', line: 'Attar · Surma · Agarbatti', icon: 'crescent', d: ['bhendi'] },
  { en: 'Bombay Tailors', deva: 'बॉम्बे टेलर्स', ur: 'بمبئی ٹیلرز', line: 'Suits · Safari · Bell-Bottoms', icon: 'scissors', d: ['bhendi', 'lamington'] },
  { en: 'Hind Hotel', deva: 'हिंद होटल', ur: 'ہند ہوٹل', line: 'Biryani · Nalli Nihari · Sheermal', icon: 'crescent', d: ['bhendi'] },
  { en: 'Modern Optical Co.', deva: 'मॉडर्न ऑप्टिकल', line: 'Eyes Tested Free', icon: 'eye', d: ['fort', 'lamington'] },
  { en: 'Vishal Watch Co.', deva: 'विशाल वॉच कं.', gu: 'વિશાલ વૉચ કં.', line: 'Wrist Watches · Wall Clocks · Repairs', icon: 'star', d: ['kalbadevi', 'lamington'] },
  { en: 'Jai Hind Cycle Mart', deva: 'जय हिंद सायकल मार्ट', line: 'Cycles on Hire · Puncture', icon: 'bolt', d: ['girgaon', 'bhendi'] },
];
export const PROPRIETORS = ['V. K. Patil', 'R. M. Shah', 'A. H. Shaikh', 'K. S. Kamat', 'D. N. Joshi', 'M. A. Irani', 'S. B. Mehta', 'P. G. Nair'];
