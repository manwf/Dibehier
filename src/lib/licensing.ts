import { registerPlugin } from '@capacitor/core';

export interface LicenseStatus {
  active: boolean;
  deviceId: string;
  customerName?: string;
  licenseType?: string;
  expiresAt?: number;
  message?: string;
}
interface LicensePlugin {
  getStatus(): Promise<LicenseStatus>;
  getDeviceId(): Promise<{ deviceId: string }>;
  activate(options: { licenseCode: string }): Promise<LicenseStatus>;
}
export const License = registerPlugin<LicensePlugin>('License');
export async function getLicenseStatus(): Promise<LicenseStatus> {
  try { return await License.getStatus(); }
  catch { return { active: false, deviceId: '', message: 'This application must be activated in the Android app.' }; }
}
