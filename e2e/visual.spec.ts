import { test, expect } from '@playwright/test';

test.describe('Visual Regression Tests', () => {
  test('playground theme switcher renders correctly', async ({ page }) => {
    await page.goto('/');
    
    // Wait for the page to load
    await page.waitForLoadState('networkidle');
    
    const root = page.locator('html');
    await expect(root).toHaveAttribute('data-theme', 'dark');
    await expect(page).toHaveScreenshot('playground-dark-theme.png');

    await page.getByRole('button', { name: 'Toggle theme' }).click();
    await expect(root).toHaveAttribute('data-theme', 'light');
    await expect(page).toHaveScreenshot('playground-light-theme.png');
  });

  test('playground loads without errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Verify no console errors
    expect(errors).toHaveLength(0);
    
    // Verify main content is visible
    await expect(page.locator('body')).toBeVisible();
  });
});
