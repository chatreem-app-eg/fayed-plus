import {
  Handshake,
  Warehouse,
  Shirt,
  Tag,
  Wrench,
  Recycle,
  ChefHat,
  ShoppingBasket,
  ShoppingCart,
  Droplet,
  Cookie,
  Smartphone,
  Sofa,
  Hammer,
  Sparkles,
  Package,
} from 'lucide-react'

const ICONS = {
  handshake: Handshake,
  warehouse: Warehouse,
  shirt: Shirt,
  tag: Tag,
  wrench: Wrench,
  recycle: Recycle,
  chefhat: ChefHat,
  basket: ShoppingBasket,
  cart: ShoppingCart,
  droplet: Droplet,
  cookie: Cookie,
  smartphone: Smartphone,
  sofa: Sofa,
  hammer: Hammer,
  sparkles: Sparkles,
}

// Vibrant, brand-adjacent gradients — one distinct tone per category
const GRADS = {
  deals: 'linear-gradient(135deg,#059669,#0d9488)',
  surplus: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
  clothing: 'linear-gradient(135deg,#ec4899,#f43f5e)',
  clearance: 'linear-gradient(135deg,#f59e0b,#f97316)',
  repair: 'linear-gradient(135deg,#3b82f6,#06b6d4)',
  scrap: 'linear-gradient(135deg,#64748b,#44403c)',
  kitchen: 'linear-gradient(135deg,#fb923c,#ef4444)',
  food: 'linear-gradient(135deg,#84cc16,#22c55e)',
  supermarket: 'linear-gradient(135deg,#14b8a6,#10b981)',
  dairy: 'linear-gradient(135deg,#0ea5e9,#2563eb)',
  bakery: 'linear-gradient(135deg,#eab308,#f59e0b)',
  electronics: 'linear-gradient(135deg,#a855f7,#7c3aed)',
  furniture: 'linear-gradient(135deg,#d97706,#a16207)',
  equipment: 'linear-gradient(135deg,#22d3ee,#0ea5e9)',
  other: 'linear-gradient(135deg,#fb7185,#d946ef)',
}

// Category id -> icon key (the home/list screens pass the category id, not the icon key)
const ICON_BY_CATEGORY = {
  deals: 'handshake',
  surplus: 'warehouse',
  clothing: 'shirt',
  clearance: 'tag',
  repair: 'wrench',
  scrap: 'recycle',
  kitchen: 'chefhat',
  food: 'basket',
  supermarket: 'cart',
  dairy: 'droplet',
  bakery: 'cookie',
  electronics: 'smartphone',
  furniture: 'sofa',
  equipment: 'hammer',
  other: 'sparkles',
}

export function categoryIcon(id) {
  return ICONS[ICON_BY_CATEGORY[id]] || ICONS[id] || Package
}

export function categoryGrad(id) {
  return GRADS[id] || 'linear-gradient(135deg,#059669,#0d9488)'
}

// Gradient tile with a duotone (soft-fill + crisp-stroke) white icon
export default function CategoryIcon({ id, className = 'w-11 h-11', iconSize = 'w-5 h-5' }) {
  const Base = categoryIcon(id)
  return (
    <span
      className={`${className} shrink-0 rounded-2xl flex items-center justify-center text-white shadow-sm select-none`}
      style={{ background: categoryGrad(id) }}
    >
      <Base className={iconSize} strokeWidth={1.9} fill="rgba(255,255,255,0.28)" />
    </span>
  )
}
