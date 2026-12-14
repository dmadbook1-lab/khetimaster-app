import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Camera } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { GroupAvatar } from '../../components/community/groups/GroupRow';
import { FIELD, rf } from '../../components/community/theme';
import { createCommunityApi, updateCommunityApi } from '../../api/communityApi';
import { pickCommunityPhoto, uploadCommunityAsset } from '../../utils/communityMedia';
import { COMMUNITY_ROUTES } from '../../constants/communityRoutes';

/*
 * Create a community, or edit one you own.
 *
 * params: community (when editing)
 */
export default function CommunityGroupFormScreen({ navigation, route }) {
  const { t } = useTranslation();
  const existing = route.params?.community;

  const [name, setName] = useState(existing?.name || '');
  const [description, setDescription] = useState(existing?.description || '');
  const [photo, setPhoto] = useState(null);
  const [saving, setSaving] = useState(false);

  const canSave = name.trim().length >= 3 && !saving;

  const choosePhoto = async () => {
    try {
      const picked = await pickCommunityPhoto();

      if (picked) setPhoto(picked);
    } catch (error) {
      Alert.alert(t('common.gallery'), error.message);
    }
  };

  const save = async () => {
    if (!canSave) return;

    setSaving(true);

    try {
      const body = { name: name.trim(), description: description.trim() };

      if (photo) body.avatar = (await uploadCommunityAsset(photo)).url;

      if (existing) {
        await updateCommunityApi(existing._id, body);
        navigation.goBack();
      } else {
        const data = await createCommunityApi(body);

        navigation.replace(COMMUNITY_ROUTES.GROUP, { communityId: data.community._id });
      }
    } catch (error) {
      setSaving(false);
      Alert.alert(
        t('communities.couldNotSave'),
        error.response?.data?.message || error.message,
      );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.bar}>
        <Pressable hitSlop={10} onPress={() => navigation.goBack()} style={styles.barButton}>
          <ArrowLeft size={22} color={FIELD.INK} />
        </Pressable>
        <Text style={styles.barTitle}>
          {existing ? t('communities.editCommunity') : t('communities.createCommunity')}
        </Text>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
          <Pressable style={styles.photo} onPress={choosePhoto} accessibilityRole="button">
            <GroupAvatar
              community={{ ...existing, name, avatar: photo?.uri || existing?.avatar }}
              size={96}
            />
            <View style={styles.photoRow}>
              <Camera size={16} color={FIELD.FOREST} />
              <Text style={styles.photoText}>{t('communities.addPhoto')}</Text>
            </View>
          </Pressable>

          <Text style={styles.label}>{t('communities.name')}</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            maxLength={60}
            placeholder={t('communities.namePlaceholder')}
            placeholderTextColor={FIELD.BARK}
            style={styles.input}
          />

          <Text style={styles.label}>{t('communities.description')}</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            maxLength={300}
            multiline
            placeholder={t('communities.descriptionPlaceholder')}
            placeholderTextColor={FIELD.BARK}
            style={[styles.input, styles.multiline]}
          />

          <Pressable
            style={[styles.save, !canSave && styles.saveDisabled]}
            onPress={save}
            disabled={!canSave}
            accessibilityRole="button"
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveText}>
                {existing ? t('communities.saveChanges') : t('communities.createCommunity')}
              </Text>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: FIELD.SOIL },
  flex: { flex: 1 },
  bar: { height: 54, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  barButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  barTitle: { marginLeft: 8, fontSize: rf(17), fontWeight: '800', color: FIELD.INK },
  form: { padding: 16, gap: 8 },
  photo: { alignItems: 'center', gap: 8, marginBottom: 8 },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  photoText: { fontSize: rf(13), fontWeight: '700', color: FIELD.FOREST },
  label: { marginTop: 6, fontSize: rf(13), fontWeight: '700', color: FIELD.INK },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: FIELD.LINE,
    backgroundColor: FIELD.CARD,
    fontSize: rf(14),
    color: FIELD.INK,
  },
  multiline: { minHeight: 110, textAlignVertical: 'top' },
  save: {
    marginTop: 16,
    height: 48,
    borderRadius: 24,
    backgroundColor: FIELD.DEEP,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveDisabled: { opacity: 0.4 },
  saveText: { fontSize: rf(14.5), fontWeight: '700', color: '#FFFFFF' },
});
