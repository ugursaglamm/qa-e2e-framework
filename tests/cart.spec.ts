import { test, expect } from '@playwright/test';

test('standard_user ürünü sepete ekler', async ({ page }) => {
  await page.goto('/');
  await page.getByPlaceholder('Username').fill('standard_user');
  await page.getByPlaceholder('Password').fill('secret_sauce');
  await page.getByRole('button', { name: 'Login' }).click();
  await expect(page).toHaveURL(/inventory/);

  const firstItem = page.locator('.inventory_item').first();
  const name = await firstItem.locator('.inventory_item_name').innerText();
  await firstItem.getByRole('button', { name: 'Add to cart' }).click();

  await page.locator('[data-test="shopping-cart-link"]').click();
  await expect(page.locator('.cart_item')).toHaveCount(1);
  await expect(page.locator('.cart_item .inventory_item_name')).toHaveText(name);
});
