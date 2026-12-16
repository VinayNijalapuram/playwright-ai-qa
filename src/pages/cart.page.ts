import type { Locator, Page } from '@playwright/test';
import type { Product } from '../data/products';
import { inventoryActionTestId } from '../data/products';

export class CartPage {
  readonly title: Locator;
  readonly names: Locator;
  readonly quantities: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByTestId('title');
    this.names = page.getByTestId('inventory-item-name');
    this.quantities = page.getByTestId('item-quantity');
  }

  async open(): Promise<void> {
    await this.page.getByTestId('shopping-cart-link').click();
    await this.page.waitForURL(/\/cart\.html$/);
  }

  async remove(product: Product): Promise<void> {
    await this.page.getByTestId(inventoryActionTestId('Remove', product.name)).click();
  }

  async continueShopping(): Promise<void> {
    await this.page.getByTestId('continue-shopping').click();
    await this.page.waitForURL(/\/inventory\.html$/);
  }

  async startCheckout(): Promise<void> {
    await this.page.getByTestId('checkout').click();
    await this.page.waitForURL(/\/checkout-step-one\.html$/);
  }
}
