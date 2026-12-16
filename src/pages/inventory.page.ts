import type { Locator, Page } from '@playwright/test';
import type { Product, SortKey } from '../data/products';
import { inventoryActionTestId } from '../data/products';

export class InventoryPage {
  readonly title: Locator;
  readonly sort: Locator;
  readonly names: Locator;
  readonly prices: Locator;
  readonly cartLink: Locator;
  readonly cartBadge: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByTestId('title');
    this.sort = page.getByRole('combobox', { name: 'Sort products' });
    this.names = page.getByTestId('inventory-item-name');
    this.prices = page.getByTestId('inventory-item-price');
    this.cartLink = page.getByTestId('shopping-cart-link');
    this.cartBadge = page.getByTestId('shopping-cart-badge');
  }

  async open(): Promise<void> {
    await this.page.goto('/inventory.html');
    await this.page.waitForURL(/\/inventory\.html$/);
  }

  async sortBy(key: SortKey): Promise<void> {
    await this.sort.selectOption(key);
  }

  async add(product: Product): Promise<void> {
    await this.page.getByTestId(inventoryActionTestId('Add to cart', product.name)).click();
  }

  async remove(product: Product): Promise<void> {
    await this.page.getByTestId(inventoryActionTestId('Remove', product.name)).click();
  }

  async openDetails(product: Product): Promise<void> {
    await this.page.getByTestId(`item-${product.id}-title-link`).click();
    await this.page.waitForURL(new RegExp(`/inventory-item\\.html\\?id=${product.id}$`));
    // The address updates before the catalog unmounts.
    await this.page.locator('.inventory_details_desc_container').waitFor();
  }

  async logout(): Promise<void> {
    await this.page.getByRole('button', { name: 'Open Menu' }).click();
    await this.page.getByRole('button', { name: 'Logout' }).click();
  }
}
