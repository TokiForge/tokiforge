type Toast = (message: string, type: 'success' | 'error') => void;

export async function copyText(text: string, toast: Toast, successMessage: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    toast('Could not copy to the clipboard.', 'error');
    return;
  }
  toast(successMessage, 'success');
}
