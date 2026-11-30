import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { CLOUDINARY_CLOUD_NAME, CLOUDINARY_UPLOAD_PRESET } from '@env';
import i18n from 'i18next';

// a profile photo is shown small, so 1024px is plenty
const PICK_OPTIONS = {
  mediaType: 'photo',
  maxWidth: 1024,
  maxHeight: 1024,
  quality: 0.85,
  includeBase64: false,
};

/*
 * source: 'camera' | 'library'. Returns the chosen asset, or null when
 * the user backed out.
 */
export const pickProfilePhoto = async source => {
  const result =
    source === 'camera'
      ? await launchCamera({ ...PICK_OPTIONS, cameraType: 'front', saveToPhotos: false })
      : await launchImageLibrary({ ...PICK_OPTIONS, selectionLimit: 1 });

  if (result.didCancel) return null;

  if (result.errorCode) {
    throw new Error(
      i18n.t(
        result.errorCode === 'camera_unavailable'
          ? 'profilePhoto.noCamera'
          : result.errorCode === 'permission'
          ? 'profilePhoto.noPermission'
          : 'profilePhoto.pickFailed',
      ),
    );
  }

  return result.assets?.[0] || null;
};

/*
 * Uploads to the user's own folder. The server only ever deletes files
 * from that folder (see the backend's profilePhotoStorage.js).
 */
export const uploadProfilePhoto = async (asset, userId) => {
  if (!asset?.uri || !userId || !CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
    throw new Error(i18n.t('profilePhoto.uploadFailed'));
  }

  const body = new FormData();
  body.append('file', {
    uri: asset.uri,
    type: asset.type || 'image/jpeg',
    name: asset.fileName || 'profile.jpg',
  });
  body.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  body.append('public_id', `profile-photos/${userId}/${Date.now()}`);

  let response;
  let data;

  try {
    response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
      { method: 'POST', body },
    );
    data = await response.json();
  } catch {
    throw new Error(i18n.t('profilePhoto.uploadFailed'));
  }

  if (!response.ok || !data?.secure_url) {
    throw new Error(i18n.t('profilePhoto.uploadFailed'));
  }

  return data.secure_url;
};
