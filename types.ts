export enum UserRole {
  ADMIN = 'ADMIN',
  GUEST = 'GUEST',
  NONE = 'NONE'
}

export interface Template {
  id: string;
  title: string;
  description: string;
  fileData?: string; // Base64 string of the original xlsx file
  fileName?: string;
  createdAt: number;
}

export interface Submission {
  id: string;
  templateId: string;
  guestName: string;
  jsonData: any[]; // Parsed Excel data (Array of Objects/Arrays)
  submittedAt: number;
}

export interface MergedResult {
  templateId: string;
  content: string; // JSON string representing the merged dataset
  generatedAt: number;
}

export const ADMIN_PASS = "13579";
export const GUEST_PASS = "12345";