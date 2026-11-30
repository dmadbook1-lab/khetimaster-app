import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Camera, Eye, ImagePlus, Trash2, X } from 'lucide-react-native';

import ProfilePhoto from './ProfilePhoto';
import { pickProfilePhoto } from '../../utils/profilePhoto';

const GREEN = '#16883E';
const RED = '#B42318';

// iOS cannot open the picker while a modal is still closing
const CLOSE_DELAY_MS = 400;

/*
 * Everything a user can do with their photo:
 *   view, take a new one, choose from the gallery, remove.
 *
 * uri       the current photo, or null for the default picture
 * onPicked  (asset) => void
 * onRemove  () => void   (called after the user confirms)
 */
export default function ProfilePhotoSheet({ visible, uri, onClose, onPicked, onRemove }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [viewing, setViewing] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const choose = source => {
    setViewing(false);
    onClose();
    timer.current = setTimeout(async () => {
      try {
        const asset = await pickProfilePhoto(source);
        if (asset) onPicked(asset);
      } catch (error) {
        Alert.alert(t('profilePhoto.title'), error.message);
      }
    }, CLOSE_DELAY_MS);
  };

  const confirmRemove = () =>
    Alert.alert(t('profilePhoto.removeTitle'), t('profilePhoto.removeText'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('profilePhoto.remove'),
        style: 'destructive',
        onPress: () => {
          setViewing(false);
          onClose();
          onRemove();
        },
      },
    ]);

  const options = [
    uri && { key: 'view', Icon: Eye, label: t('profilePhoto.view'), onPress: () => setViewing(true) },
    { key: 'camera', Icon: Camera, label: t('profilePhoto.camera'), onPress: () => choose('camera') },
    {
      key: 'library',
      Icon: ImagePlus,
      label: t(uri ? 'profilePhoto.change' : 'profilePhoto.library'),
      onPress: () => choose('library'),
    },
    uri && { key: 'remove', Icon: Trash2, label: t('profilePhoto.remove'), danger: true, onPress: confirmRemove },
  ].filter(Boolean);

  const showViewer = visible && viewing && !!uri;

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={() => (viewing ? setViewing(false) : onClose())}
      onShow={() => setViewing(false)}
    >
      {showViewer ? (
        <View style={[styles.viewer, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 20 }]}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t('profilePhoto.close')}
            style={styles.close}
            onPress={() => setViewing(false)}
          >
            <X size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <ProfilePhoto uri={uri} resizeMode="contain" style={styles.full} />
          <View style={styles.viewerActions}>
            <TouchableOpacity style={styles.viewerButton} onPress={() => choose('library')}>
              <ImagePlus size={18} color="#FFFFFF" />
              <Text style={styles.viewerText}>{t('profilePhoto.change')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.viewerButton, styles.viewerDanger]} onPress={confirmRemove}>
              <Trash2 size={18} color="#FFFFFF" />
              <Text style={styles.viewerText}>{t('profilePhoto.remove')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.overlay}>
          <Pressable accessibilityLabel={t('profilePhoto.close')} style={StyleSheet.absoluteFill} onPress={onClose} />
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 14) }]}>
            <View style={styles.handle} />
            <Text style={styles.title}>{t('profilePhoto.title')}</Text>
            {options.map(({ key, Icon, label, danger, onPress }) => (
              <TouchableOpacity key={key} accessibilityRole="button" style={styles.option} onPress={onPress}>
                <View style={[styles.optionIcon, danger && styles.optionIconDanger]}>
                  <Icon size={20} color={danger ? RED : GREEN} />
                </View>
                <Text style={[styles.optionText, danger && styles.danger]}>{label}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.cancel} onPress={onClose}>
              <Text style={styles.cancelText}>{t('common.cancel')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </Modal>
  );
}

/*
 * A photo with a camera badge; tapping it opens the options above.
 *
 * frameStyle / imageStyle keep each screen's own shape. badgeAtTop moves
 * the badge when something already sits at the bottom corner (children).
 */
export function EditableProfilePhoto({
  uri,
  busy = false,
  disabled = false,
  onPicked,
  onRemove,
  frameStyle,
  imageStyle,
  badgeAtTop = false,
  children,
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <View>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={t(uri ? 'profilePhoto.edit' : 'profilePhoto.add')}
        activeOpacity={0.85}
        disabled={busy || disabled}
        onPress={() => setOpen(true)}
      >
        <View style={frameStyle}>
          <ProfilePhoto uri={uri} style={imageStyle} />
          {busy && (
            <View style={[StyleSheet.absoluteFill, styles.busy]}>
              <ActivityIndicator color="#FFFFFF" />
            </View>
          )}
          {children}
        </View>
        <View style={[styles.badge, badgeAtTop ? styles.badgeTop : styles.badgeBottom]}>
          <Camera size={14} color="#FFFFFF" strokeWidth={2.4} />
        </View>
      </TouchableOpacity>

      <ProfilePhotoSheet
        visible={open}
        uri={uri}
        onClose={() => setOpen(false)}
        onPicked={onPicked}
        onRemove={onRemove}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(10,20,15,0.5)' },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 18,
  },
  handle: { alignSelf: 'center', width: 42, height: 5, borderRadius: 3, backgroundColor: '#D9DEDB', marginTop: 10 },
  title: { fontSize: 17, fontWeight: '900', color: '#151C2B', marginTop: 12, marginBottom: 6 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56 },
  optionIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#EAF7EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionIconDanger: { backgroundColor: '#FDECEA' },
  optionText: { flex: 1, fontSize: 14.5, fontWeight: '800', color: '#1F2937' },
  danger: { color: RED },
  cancel: { marginTop: 8, height: 48, borderRadius: 14, backgroundColor: '#F1F4F2', alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontSize: 14, fontWeight: '900', color: '#475467' },

  viewer: { flex: 1, backgroundColor: '#000000', paddingHorizontal: 16 },
  close: {
    alignSelf: 'flex-end',
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  full: { flex: 1, width: '100%' },
  viewerActions: { flexDirection: 'row', gap: 12 },
  viewerButton: {
    flex: 1,
    minHeight: 50,
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 8,
    borderRadius: 16,
    backgroundColor: GREEN,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewerDanger: { backgroundColor: RED },
  viewerText: { flexShrink: 1, color: '#FFFFFF', fontWeight: '900', fontSize: 13.5, textAlign: 'center' },

  busy: { backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    right: -7,
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: GREEN,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
  },
  badgeBottom: { bottom: -7 },
  badgeTop: { top: -7 },
});
