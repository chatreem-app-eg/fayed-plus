// Single source of truth: which market-price categories belong to each home section,
// and how sections are grouped on the home screen.
export const SECTION_PRICE_MAP = {
  supermarket: ['pantry', 'drinks', 'frozen', 'cleaning', 'personal', 'baby', 'pets'],
  dairy: ['dairy'],
  bakery: ['bakery-sweets'],
  food: ['produce', 'meat-fish'],
  electronics: ['electronics', 'appliances'],
  furniture: ['furniture'],
  equipment: ['equipment'],
  clothing: ['clothing'],
  other: ['other'],
}

export const SECTION_GROUPS = [
  { id: 'food', ar: 'الغذاء والبقالة', en: 'Food & groceries', ids: ['supermarket', 'food', 'dairy', 'bakery', 'kitchen'] },
  { id: 'goods', ar: 'منتجات وأجهزة', en: 'Products & devices', ids: ['electronics', 'furniture', 'clothing', 'equipment'] },
  { id: 'market', ar: 'بيع وفائض وتصفيات', en: 'Deals, surplus & clearance', ids: ['deals', 'surplus', 'clearance', 'scrap'] },
  { id: 'services', ar: 'خدمات وأخرى', en: 'Services & other', ids: ['repair', 'other'] },
]
