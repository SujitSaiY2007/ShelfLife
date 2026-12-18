// The pantry store: items per pantry, kept in memory.
import { HttpError } from './http.js';

export interface Item {
  id: string;
  name: string;
  quantity: number;
  expiresOn: string;
}

export interface NewItem {
  name: string;
  quantity: number;
  expiresOn: string;
}

export class PantryStore {
  private readonly pantries = new Map<string, Map<string, Item>>();
  private nextId = 1;

  private itemsOf(pantry: string): Map<string, Item> {
    let items = this.pantries.get(pantry);
    if (!items) {
      items = new Map();
      this.pantries.set(pantry, items);
    }
    return items;
  }

  add(pantry: string, input: NewItem): Item {
    const item: Item = { id: String(this.nextId++), ...input };
    this.itemsOf(pantry).set(item.id, item);
    return item;
  }

  list(pantry: string): Item[] {
    return [...this.itemsOf(pantry).values()];
  }

  /** The item with this id in this pantry. Items of other pantries are 404 (REQ-1.3). */
  get(pantry: string, id: string): Item {
    const item = this.itemsOf(pantry).get(id);
    if (!item) throw new HttpError(404, 'Item not found');
    return item;
  }

  remove(pantry: string, id: string): void {
    this.get(pantry, id);
    this.itemsOf(pantry).delete(id);
  }
}
