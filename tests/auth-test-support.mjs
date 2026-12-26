import { expect } from './chrome-cdp-fixtures.mjs';

// Authorize the selected synthetic owner through the active release mode.
// Enhanced-auth releases use identity-scoped PIN controls; the deferred mode
// uses the retained legacy approval prompt. Both paths still verify a PIN.
export async function authorizeAs(page, role = 'owner', pin = role === 'sysadmin' ? '098765' : '567890') {
  const enhancedApprover = page.locator('#laApprover');
  if (await enhancedApprover.isVisible().catch(() => false)) {
    const roleOption = enhancedApprover.locator(`option[value="${role}"]`);
    if (await roleOption.count()) await enhancedApprover.selectOption(role);
    await page.locator('#laPin').fill(pin);
    await page.locator('#laOK').click();
  } else {
    const approver = page.locator('#approvalUser');
    if (await approver.isVisible().catch(() => false)) {
      const roleOption = approver.locator(`option[value="${role}"]`);
      if (await roleOption.count()) await approver.selectOption(role);
      await expect(page.locator('#approvalPass')).toBeVisible();
      await page.locator('#approvalPass').fill(pin);
      await page.locator('#approvalOk').click();
    }
  }
  await expect(page.locator('#genericModal')).toBeHidden();
}

export async function authorizeCurrentOwner(page, pin = '567890') {
  return authorizeAs(page, 'owner', pin);
}
