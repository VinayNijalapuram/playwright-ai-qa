import type { Locator, Page } from '@playwright/test';

export class DetailsPage {
  readonly name: Locator;
  readonly description: Locator;
  readonly price: Locator;
  readonly addToCart: Locator;
  readonly backToProducts: Locator;

  constructor(page: Page) {
    // `inventory-item` is also on every catalog card. This class exists only
    // after the details view replaces that list.
    const item = page.locator('.inventory_details_desc_container');
    this.name = item.getByTestId('inventory-item-name');
    this.description = item.getByTestId('inventory-item-desc');
    this.price = item.getByTestId('inventory-item-price');
    this.addToCart = item.getByTestId('add-to-cart');
    this.backToProducts = page.getByRole('button', { name: 'Back to products' });
  }
}
