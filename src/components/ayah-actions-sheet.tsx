import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import type { AyahWithTranslation } from '@/content/types';
import { useUserData } from '@/db/user-db';

import { Icon } from './icon';
import { useBottomPad } from './safe-area';
import { useThemeColors } from './theme';

/** Bottom sheet for one ayah: bookmark toggle and a personal note. */
export function AyahActionsSheet({
  ayah,
  onClose,
}: {
  ayah: AyahWithTranslation | null;
  onClose: () => void;
}) {
  return (
    <Modal visible={ayah !== null} transparent animationType="slide" onRequestClose={onClose}>
      {ayah ? <SheetContent key={ayah.id} ayah={ayah} onClose={onClose} /> : null}
    </Modal>
  );
}

function SheetContent({ ayah, onClose }: { ayah: AyahWithTranslation; onClose: () => void }) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const bookmarked = useUserData((s) => s.bookmarks.has(ayah.id));
  const existingNote = useUserData((s) => s.notes.get(ayah.id)?.text ?? '');
  const toggleBookmark = useUserData((s) => s.toggleBookmark);
  const saveNote = useUserData((s) => s.saveNote);
  const [note, setNote] = useState(existingNote);
  const bottomPad = useBottomPad(32);
  const ref = { ayahId: ayah.id, surah: ayah.surah, ayah: ayah.ayah };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.backdrop}
    >
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessibilityLabel={t('close')}
      />
      <View style={[styles.sheet, { backgroundColor: colors.card, paddingBottom: bottomPad }]}>
        <Text style={[styles.title, { color: colors.text }]}>
          {t('ayahActions', { surah: ayah.surah, ayah: ayah.ayah })}
        </Text>

        <Pressable
          accessibilityRole="button"
          onPress={() => void toggleBookmark(ref)}
          style={[styles.action, { backgroundColor: colors.chip }]}
        >
          <Icon name={bookmarked ? 'bookmark' : 'bookmarkAdd'} color={colors.accent} />
          <Text style={{ color: colors.text, fontSize: 16 }}>
            {bookmarked ? t('removeBookmark') : t('addBookmark')}
          </Text>
        </Pressable>

        <Text style={[styles.label, { color: colors.textMuted }]}>
          {existingNote ? t('editNote') : t('addNote')}
        </Text>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder={t('notePlaceholder')}
          placeholderTextColor={colors.textMuted}
          multiline
          style={[
            styles.input,
            { color: colors.text, borderColor: colors.border, backgroundColor: colors.background },
          ]}
        />
        <View style={styles.buttons}>
          {existingNote ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                void saveNote(ref, '');
                onClose();
              }}
            >
              <Text style={{ color: colors.textMuted, fontWeight: '600' }}>{t('delete')}</Text>
            </Pressable>
          ) : null}
          <View style={{ flex: 1 }} />
          <Pressable accessibilityRole="button" onPress={onClose}>
            <Text style={{ color: colors.textMuted, fontWeight: '600' }}>{t('cancel')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              void saveNote(ref, note);
              onClose();
            }}
            style={[styles.save, { backgroundColor: colors.accent }]}
          >
            <Text style={{ color: colors.accentText, fontWeight: '600' }}>{t('save')}</Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: {
    padding: 20,
    paddingBottom: 32,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    gap: 12,
  },
  title: { fontSize: 18, fontWeight: '700' },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 12,
  },
  label: { fontSize: 13, fontWeight: '600', textTransform: 'uppercase' },
  input: {
    minHeight: 100,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    textAlignVertical: 'top',
  },
  buttons: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  save: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999 },
});
