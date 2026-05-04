import { Home, Bath, Droplets, TreePine, CarFront, Umbrella, Tent, Flame, Waves, Trees, Leaf, Wind, Sun, Box } from 'lucide-react';

export type ItemCategory = 'budynki' | 'relaks' | 'zielen' | 'infrastruktura';

export interface ItemDefinition {
  id: string;
  name: string;
  category: ItemCategory;
  widthMeters: number;
  heightMeters: number;
  color: string;
  icon: any; // Komponent z lucide-react
  imageUrl?: string; // Jeśli istnieje tekstura (np. dla domku)
  description: string;
}

export const ItemDatabase: ItemDefinition[] = [
  // BUDYNKI
  {
    id: 'cottage', name: 'Domek 35m²', category: 'budynki',
    widthMeters: 5, heightMeters: 7, color: '#3b82f6', icon: Home,
    imageUrl: '/assets/cottage.png', description: '5m x 7m (Standard)'
  },
  {
    id: 'altana', name: 'Drewniana Altana', category: 'budynki',
    widthMeters: 3, heightMeters: 3, color: '#b45309', icon: Umbrella,
    description: '3m x 3m (Zadaszona)'
  },
  {
    id: 'wiata', name: 'Wiata samochodowa', category: 'budynki',
    widthMeters: 3, heightMeters: 5, color: '#64748b', icon: CarFront,
    description: '3m x 5m'
  },
  {
    id: 'szopa', name: 'Szopa narzędziowa', category: 'budynki',
    widthMeters: 2, heightMeters: 2.5, color: '#78350f', icon: Box,
    description: '2m x 2.5m'
  },

  // RELAKS
  {
    id: 'sauna', name: 'Sauna', category: 'relaks',
    widthMeters: 2, heightMeters: 3, color: '#f97316', icon: Bath,
    imageUrl: '/assets/sauna.png', description: '2m x 3m'
  },
  {
    id: 'jacuzzi', name: 'Jacuzzi', category: 'relaks',
    widthMeters: 2, heightMeters: 2, color: '#06b6d4', icon: Droplets,
    imageUrl: '/assets/jacuzzi.png', description: '2m x 2m'
  },
  {
    id: 'basen', name: 'Basen stelażowy', category: 'relaks',
    widthMeters: 4, heightMeters: 4, color: '#3b82f6', icon: Waves,
    description: 'Średnica ok. 4m'
  },
  {
    id: 'ognisko', name: 'Strefa ogniska', category: 'relaks',
    widthMeters: 2.5, heightMeters: 2.5, color: '#ef4444', icon: Flame,
    description: '2.5m x 2.5m (Palenisko i ławki)'
  },
  {
    id: 'taras', name: 'Taras drewniany', category: 'relaks',
    widthMeters: 4, heightMeters: 4, color: '#d97706', icon: Tent,
    description: '4m x 4m (Dostawny)'
  },

  // ZIELEŃ
  {
    id: 'bush', name: 'Krzew ozdobny', category: 'zielen',
    widthMeters: 1.5, heightMeters: 1.5, color: '#22c55e', icon: TreePine,
    imageUrl: '/assets/bush.png', description: '1.5m x 1.5m'
  },
  {
    id: 'drzewo', name: 'Wysokie drzewo', category: 'zielen',
    widthMeters: 3, heightMeters: 3, color: '#15803d', icon: Trees,
    description: 'Średnica korony ok. 3m'
  },
  {
    id: 'ogrodek', name: 'Ogródek warzywny', category: 'zielen',
    widthMeters: 2, heightMeters: 3, color: '#84cc16', icon: Leaf,
    description: '2m x 3m'
  },

  // INFRASTRUKTURA
  {
    id: 'szambo', name: 'Szambo ekologiczne', category: 'infrastruktura',
    widthMeters: 2, heightMeters: 2, color: '#475569', icon: Wind,
    description: '2m x 2m (Podziemne)'
  },
  {
    id: 'studnia', name: 'Studnia głębinowa', category: 'infrastruktura',
    widthMeters: 1, heightMeters: 1, color: '#0ea5e9', icon: Droplets,
    description: '1m x 1m'
  },
  {
    id: 'pv', name: 'Panele Fotowoltaiczne', category: 'infrastruktura',
    widthMeters: 2, heightMeters: 1, color: '#0f172a', icon: Sun,
    description: '2m x 1m (Stelaż na gruncie)'
  }
];

export const getDef = (id: string): ItemDefinition | undefined => {
  return ItemDatabase.find(i => i.id === id);
};
