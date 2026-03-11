// File upload utilities using backend API with base64 encoding
import { apiUrl } from '@/lib/config';

// Upload functions using backend API
export const uploadFile = async (
  file: File,
  endpoint: string,
  fieldName: string = 'file',
  onProgress?: (progress: number) => void
): Promise<string> => {
  const formData = new FormData();
  formData.append(fieldName, file);

  const token = localStorage.getItem('token');
  if (!token) {
    throw new Error('No authentication token found');
  }

    const response = await fetch(apiUrl(`/api/uploads/${endpoint}`), {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ message: 'Upload failed' }));
    throw new Error(errorData.message || 'Upload failed');
  }

  const data = await response.json();
  return data.url || data.resumeUrl || data.avatarUrl;
};

export const uploadAvatar = async (
  file: File,
  onProgress?: (progress: number) => void
): Promise<string> => {
  return uploadFile(file, 'avatar', 'file', onProgress);
};

export const uploadResume = async (
  file: File,
  onProgress?: (progress: number) => void
): Promise<string> => {
  return uploadFile(file, 'resume', 'file', onProgress);
};

export const uploadGeneralFile = async (
  file: File,
  onProgress?: (progress: number) => void
): Promise<string> => {
  return uploadFile(file, 'file', 'file', onProgress);
};

// File validation
export const validateFile = (
  file: File,
  allowedTypes: string[],
  maxSizeMB: number = 5
): { valid: boolean; error?: string } => {
  // Check file type
  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: `File type not allowed. Allowed types: ${allowedTypes.join(', ')}`
    };
  }

  // Check file size
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    return {
      valid: false,
      error: `File size too large. Maximum size: ${maxSizeMB}MB`
    };
  }

  return { valid: true };
};

export const validateAvatar = (file: File): { valid: boolean; error?: string } => {
  return validateFile(file, ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'], 2);
};

export const validateResume = (file: File): { valid: boolean; error?: string } => {
  return validateFile(file, [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ], 5);
};

// Helper function to download base64 files
export const downloadBase64File = (base64Data: string, filename: string) => {
  const link = document.createElement('a');
  link.href = base64Data;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

// Helper function to extract filename from base64 data URL
export const getFilenameFromBase64 = (base64Data: string, defaultName: string = 'file'): string => {
  try {
    const mimeType = base64Data.split(';')[0].split(':')[1];
    const extension = mimeType.split('/')[1];
    return `${defaultName}.${extension}`;
  } catch {
    return defaultName;
  }
};

// Helper to open base64 content in a new tab reliably (avoids blank/untitled pages)
export const openBase64InNewTab = (base64Data: string, fileName?: string) => {
  try {
    // Parse data URL
    const parts = base64Data.split(',');
    const header = parts[0] || '';
    const data = parts[1] || '';
    const mimeMatch = header.match(/data:(.*?);base64/);
    const mimeType = mimeMatch?.[1] || 'application/octet-stream';

    // Decode base64 to Blob
    const byteCharacters = atob(data);
    const sliceSize = 1024;
    const byteArrays: Uint8Array[] = [];
    for (let offset = 0; offset < byteCharacters.length; offset += sliceSize) {
      const slice = byteCharacters.slice(offset, offset + sliceSize);
      const byteNumbers = new Array(slice.length);
      for (let i = 0; i < slice.length; i++) {
        byteNumbers[i] = slice.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      byteArrays.push(byteArray);
    }
  const blob = new Blob(byteArrays as unknown as BlobPart[], { type: mimeType });
    const url = URL.createObjectURL(blob);

    // Try opening in a new tab
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (!win) {
      // Fallback via anchor - view only (no download attribute)
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }

    // Revoke later to avoid memory leaks
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (e) {
    // Last resort: just navigate current tab
    try {
      window.location.href = base64Data;
    } catch {}
  }
};