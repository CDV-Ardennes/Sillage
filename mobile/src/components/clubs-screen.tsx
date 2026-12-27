import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fetchClubs, searchClubs } from '@/clubs/clubs';
import { AccountError, AccountText } from '@/components/account-text';
import { FieldButton } from '@/components/field-button';
import { Row } from '@/components/rows';
import { ScreenHeader } from '@/components/screen-header';
import { TextField } from '@/components/text-field';
import { Colors, Gutter, MaxFieldWidth, Rounded, Spacing } from '@/constants/theme';
import { useCollection } from '@/hooks/use-collection';

type ClubsScreenProps = { onBack: () => void; onOpenClub: (id: string) => void };

/** The search of a club, in the list of all the clubs (ADR 0029). */
export function ClubsScreen({ onBack, onOpenClub }: ClubsScreenProps) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const clubs = useCollection(fetchClubs, true);
  const found = searchClubs(clubs.items, text);

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.screen}>
      <StatusBar style="light" />
      <FlatList
        data={found}
        keyExtractor={({ id }) => id}
        renderItem={({ item: { id, name, town }, index }) => (
          <View
            style={[
              styles.club,
              index === 0 && styles.first,
              index === found.length - 1 && styles.last,
            ]}>
            {index > 0 && <View style={styles.separator} />}
            <Row
              ground="white"
              label={name}
              detail={town}
              accessibilityLabel={t('clubs.search.club', { name, town })}
              onPress={() => onOpenClub(id)}
            />
          </View>
        )}
        alwaysBounceVertical={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        ListHeaderComponentStyle={styles.header}
        ListHeaderComponent={
          <>
            <ScreenHeader size="large" action={{ label: t('clubs.back'), onPress: onBack }}>
              {t('clubs.search.title')}
            </ScreenHeader>
            <TextField
              ground="blue"
              label={t('clubs.search.label')}
              value={text}
              onChangeText={setText}
              returnKeyType="search"
            />
          </>
        }
        ListEmptyComponent={
          <View style={styles.message}>
            {clubs.status === 'error' ? (
              <>
                <AccountError>{t('clubs.search.error')}</AccountError>
                <FieldButton label={t('clubs.retry')} onPress={clubs.retry} />
              </>
            ) : (
              <AccountText isStrong>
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
    paddingHorizontal: Gutter,
    paddingTop: Spacing.two,
    paddingBottom: Gutter,
  },
  header: {
    gap: Spacing.three,
    paddingBottom: Spacing.three,
  },
  message: {
    ...Rounded.block,
    flexGrow: 1,
    gap: Spacing.four,
    padding: Spacing.four,
    backgroundColor: Colors.white,
  },
  // The clubs are one white block.
  club: {
    paddingHorizontal: 20,
    borderCurve: 'continuous',
    backgroundColor: Colors.white,
  },
  first: {
    paddingTop: Spacing.one,
    borderTopLeftRadius: Rounded.block.borderRadius,
    borderTopRightRadius: Rounded.block.borderRadius,
  },
  last: {
    paddingBottom: Spacing.one,
    borderBottomLeftRadius: Rounded.block.borderRadius,
    borderBottomRightRadius: Rounded.block.borderRadius,
  },
  separator: {
    height: 1,
    backgroundColor: Colors.whiteLine,
  },
});
