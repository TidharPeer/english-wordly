export interface ShopItem {
  id: string;
  emoji: string;
  nameHe: string;
  price: number;
  /** Where it sits on Pip. */
  slot: 'hat' | 'face';
}

export const shopItems: ShopItem[] = [
  { id: 'cap', emoji: '🧢', nameHe: 'כובע מצחייה', price: 40, slot: 'hat' },
  { id: 'bow', emoji: '🎀', nameHe: 'סרט', price: 40, slot: 'hat' },
  { id: 'flower', emoji: '🌸', nameHe: 'פרח', price: 50, slot: 'hat' },
  { id: 'tophat', emoji: '🎩', nameHe: 'מגבעת', price: 80, slot: 'hat' },
  { id: 'grad', emoji: '🎓', nameHe: 'כובע סיום', price: 100, slot: 'hat' },
  { id: 'glasses', emoji: '👓', nameHe: 'משקפיים', price: 60, slot: 'face' },
  { id: 'shades', emoji: '🕶️', nameHe: 'משקפי שמש', price: 120, slot: 'face' },
  { id: 'crown', emoji: '👑', nameHe: 'כתר', price: 200, slot: 'hat' },
  { id: 'helmet', emoji: '⛑️', nameHe: 'קסדה', price: 150, slot: 'hat' },
  { id: 'star', emoji: '⭐', nameHe: 'כוכב', price: 70, slot: 'hat' },
  { id: 'rainbow', emoji: '🌈', nameHe: 'קשת בענן', price: 300, slot: 'hat' },
];

export const EGG_PRICE = 60;

export const getShopItem = (id: string | null | undefined) => shopItems.find((i) => i.id === id);
