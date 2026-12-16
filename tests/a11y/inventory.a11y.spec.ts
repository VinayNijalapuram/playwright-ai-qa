import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '../../src/fixtures/ui';

test.describe('Accessibility', () => {
  test('inventory has no serious or critical WCAG violations', async ({ inventoryPage, page }) => {
    await inventoryPage.open();
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const summary = results.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      nodes: violation.nodes.length,
    }));
    await test.info().attach('axe-inventory.json', {
      body: JSON.stringify(summary, null, 2),
      contentType: 'application/json',
    });

    const blocking = summary.filter(
      (violation) => violation.impact === 'serious' || violation.impact === 'critical',
    );
    expect(
      blocking,
      blocking
        .map((violation) => `${violation.id} (${violation.impact}): ${violation.help}`)
        .join('\n'),
    ).toEqual([]);
  });
});
