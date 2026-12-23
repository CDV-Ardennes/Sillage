import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fetchClubs, searchClubs } from '@/clubs/clubs';
import { AccountError, AccountText } from '@/components/account-text';
import { FieldButton } from '@/components/field-button';
import { ScreenHeader } from '@/components/screen-header';
import { TextField } from '@/components/text-field';
import { Colors, Lexend, MaxFieldWidth, Spacing } from '@/constants/theme';
import { useCollection } from '@/hooks/use-collection';

type ClubsScreenProps = { onBack: () => void; onOpenClub: (id: string) => void };

/** The search of a club, in the list of all the clubs (ADR 0029). */
export function ClubsScreen({ onBack, onOpenClub }: ClubsScreenProps) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const clubs = useCollection(fetchClubs, true);

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.screen}>
      <StatusBar style="light" />
      <FlatList
        data={searchClubs(clubs.items, text)}
        keyExtractor={({ id }) => id}
        renderItem={({ item: { id, name, town } }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('clubs.search.club', { name, town })}
            onPress={() => onOpenClub(id)}
            style={({ pressed }) => [styles.club, pressed && styles.pressed]}>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.town}>{town}</Text>
          </Pressable>
        )}
        alwaysBounceVertical={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        ListHeaderComponentStyle={styles.header}
        ListHeaderComponent={
          <>
            <ScreenHeader
              title={t('clubs.search.title')}
              action={{ label: t('clubs.back'), onPress: onBack }}
            />
            <View style={styles.field}>
              <TextField
                label={t('clubs.search.label')}
                value={text}
                onChangeText={setText}
                returnKeyType="search"
              />
            </View>
          </>
        }
        ListEmptyComponent={
          <View style={[styles.field, styles.message]}>
            {clubs.status === 'error' ? (
              <>
                <AccountError>{t('clubs.search.error')}</AccountError>
                <FieldButton label={t('clubs.retry')} onPress={clubs.retry} />
              </>
            ) : (
              <AccountText>
                {t(
                  clubs.status === 'loading'
                    ? 'clubs.search.loading'
                    : clubs.items.length === 0
                      ? 'clubs.search.none'
                      : 'clubs.search.noResult',
                )}
              </AccountText>
            )}
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.blue,
  },
  content: {
    flexGrow: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxFieldWidth,
    gap: Spacing.one,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.four,
  },
  header: {
    gap: Spacing.four,
    paddingBottom: Spacing.three,
  },
  field: {
    padding: Spacing.four,
    backgroundColor: Colors.white,
  },
  message: {
    flexGrow: 1,
    gap: Spacing.four,
  },
  club: {
    minHeight: 56,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    backgroundColor: Colors.white,
  },
  pressed: {
    backgroundColor: Colors.whitePressed,
  },
  name: {
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 20,
    lineHeight: 28,
  },
  town: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 18,
    lineHeight: 26,
  },
});
