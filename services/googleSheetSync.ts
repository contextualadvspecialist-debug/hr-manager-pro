
import type { Contact, Task } from '../types';

const GOOGLE_SCRIPT_URL = import.meta.env.VITE_GOOGLE_SCRIPT_URL?.trim() || '';

/**
 * Posts a JSON action payload to the configured Google Apps Script web app endpoint.
 */
const postToGoogleScript = async (
  payload: Record<string, unknown>,
  errorContext: string
): Promise<{ success: boolean; error?: string }> => {
  if (!GOOGLE_SCRIPT_URL) {
    return {
      success: false,
      error: 'VITE_GOOGLE_SCRIPT_URL is not configured. Check .env.local',
    };
  }

  const body = JSON.stringify(payload);
  const headers = { 'Content-Type': 'text/plain;charset=utf-8' };

  try {
    const response = await fetch(GOOGLE_SCRIPT_URL, {
      method: 'POST',
      body,
      headers,
    });

    if (!response.ok) {
      throw new Error(`HTTP Error: ${response.status}`);
    }

    const result = await response.json();

    if (result.status === 'error') {
      throw new Error(result.message || 'Google Script returned an error');
    }

    return { success: true };
  } catch (error) {
    console.error(`${errorContext}:`, error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to connect.';
    return { success: false, error: errorMessage };
  }
};

/**
 * Uploads a single contact's data to a Google Sheet via a configured Apps Script web app.
 * Note: The Google Apps Script must return proper CORS headers for this to work.
 * @param contact The contact object to upload.
 * @returns An object indicating success or failure.
 */
export const uploadContactToGoogleSheet = (contact: Contact): Promise<{ success: boolean; error?: string }> =>
  postToGoogleScript({ action: 'saveContact', contact }, 'Upload failed');

/**
 * Sends a request to delete a contact from the Google Sheet based on phone number.
 * @param phoneNumber The unique phone number of the contact to delete.
 * @returns An object indicating success or failure.
 */
export const deleteContactFromGoogleSheet = (phoneNumber: string): Promise<{ success: boolean; error?: string }> =>
  postToGoogleScript({ action: 'deleteContact', phoneNumber }, 'Delete failed');

/**
 * Uploads a single task to Google Sheets.
 */
export const uploadTaskToGoogleSheet = (task: Task): Promise<{ success: boolean; error?: string }> =>
  postToGoogleScript({ action: 'saveTask', task }, 'Task upload failed');

/**
 * Deletes a task from Google Sheets.
 */
export const deleteTaskFromGoogleSheet = (taskId: number): Promise<{ success: boolean; error?: string }> =>
  postToGoogleScript({ action: 'deleteTask', taskId }, 'Task delete failed');

/**
 * Fetches CSV data from a Google Sheet using multiple CORS proxies with failover.
 * This is crucial for users in regions with restricted network access (e.g., Russia).
 * @param sheetUrl The direct URL to the Google Sheet CSV export.
 * @returns The CSV text content.
 */
export const fetchGoogleSheetCsv = async (sheetUrl: string): Promise<string> => {
    // List of proxies to try in order. 
    // `api.codetabs.com` is often reliable.
    // `api.allorigins.win` is a good backup.
    // `corsproxy.io` is another alternative.
    // `thingproxy.freeboard.io` is a fallback.
    const proxies = [
        (url: string) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`,
        (url: string) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
        (url: string) => `https://corsproxy.io/?${encodeURIComponent(url)}`,
        (url: string) => `https://thingproxy.freeboard.io/fetch/${url}`,
    ];

    let lastError: any;

    for (const createProxyUrl of proxies) {
        const proxyUrl = createProxyUrl(sheetUrl);
        try {
            console.log(`Attempting fetch via: ${proxyUrl}`);
            const response = await fetch(proxyUrl);
            
            if (!response.ok) {
                throw new Error(`Status: ${response.status}`);
            }
            
            const text = await response.text();
            if (!text) throw new Error('Empty response');
            
            return text; // Success!
        } catch (error) {
            console.warn(`Proxy failed (${proxyUrl}):`, error);
            lastError = error;
            // Continue to next proxy
        }
    }

    throw new Error(`All proxies failed. Last error: ${lastError?.message || 'Unknown error'}`);
};
