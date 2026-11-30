import React, { useEffect, useState } from 'react';
import { Image } from 'react-native';

export const DEFAULT_PROFILE_PHOTO = require('../../assets/images/farmerr.jpg');

/*
 * The user's photo, or the default picture when there is none or it
 * cannot be loaded.
 */
export default function ProfilePhoto({ uri, style, resizeMode = 'cover' }) {
  const [failed, setFailed] = useState(false);

  // a new photo gets a new chance to load
  useEffect(() => setFailed(false), [uri]);

  return (
    <Image
      source={uri && !failed ? { uri } : DEFAULT_PROFILE_PHOTO}
      style={style}
      resizeMode={resizeMode}
      onError={() => setFailed(true)}
    />
  );
}
