import { useState } from 'react';
import { Alert } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

import { removeProfilePhoto, saveProfilePhoto, selectUser } from '../../redux/slices/authSlice';

/*
 * The signed in user's photo, saved the moment it is changed. Used where
 * there is no Save button (profile screen, sidebar).
 */
export default function useProfilePhoto() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const user = useSelector(selectUser);
  const [busy, setBusy] = useState(false);

  const run = async action => {
    setBusy(true);
    try {
      await dispatch(action).unwrap();
    } catch (message) {
      Alert.alert(t('profilePhoto.title'), String(message?.message || message));
    } finally {
      setBusy(false);
    }
  };

  return {
    uri: user?.avatar || null,
    busy,
    change: asset => run(saveProfilePhoto(asset)),
    remove: () => run(removeProfilePhoto()),
  };
}
