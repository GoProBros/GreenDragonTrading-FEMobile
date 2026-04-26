/**
 * User Service
 * Avatar upload and profile update operations.
 */

import apiService from '@/services/api';
import type { ApiResponse } from '@/types/api';

export const userService = {
  /**
   * Upload a new avatar image.
   * The backend stores the file and updates user.AvatarUrl automatically.
   * category=3 → Avatar
   */
  async uploadAvatar(
    uri: string,
    mimeType: string,
    fileName: string,
  ): Promise<ApiResponse<unknown>> {
    const formData = new FormData();
    formData.append('file', { uri, type: mimeType, name: fileName } as unknown as Blob);
    formData.append('category', '3');
    return apiService.postFormData<unknown>('/files/upload', formData);
  },

  /**
   * Update current user's full name.
   * Only UserRole.User can call this endpoint.
   */
  async updateProfile(fullName: string): Promise<ApiResponse<void>> {
    return apiService.put<void>('/auth/me/profile', { fullName, avatarUrl: null });
  },
};
