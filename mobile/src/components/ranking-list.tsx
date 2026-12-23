import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AccountError, AccountText } from '@/components/account-text';
import { FieldButton } from '@/components/field-button';
import { Figure, figureWidth } from '@/components/figure';
import { Colors, Lexend, MaxFieldWidth, Spacing } from '@/constants/theme';

export type RankingLine = {
  /** Two sailors never have the same rank. */
  rank: number;
  nickname: string;
  /** Under the nickname. Null without a club, or when every line has the same one. */
  club: string | null;
  /** A speed or a time. */
  value: string;
  /** The last row: the day, then the direction sailed on some courses. */
  details: readonly string[];
  /** The whole line, for the screen readers. */
  label: string;
};

type RankingListProps = {
  /** The title and the choices: they scroll with the list. */
  header: ReactNode;
  lines: readonly RankingLine[];
  /** The sailor of this phone, at any rank. */
  ownLine: RankingLine | null;
  /** In place of an empty list. `retry` is for a failure. */
  message: { text: string; retry?: () => void };
};

/** A ranking, with the line of the sailor under the list when they are further down. */
export function RankingList({ header, lines, ownLine, message }: RankingListProps) {
  const { t } = useTranslation();

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <FlatList
        data={lines}
        keyExtractor={({ rank }) => String(rank)}
        renderItem={({ item }) =>
          ownLine !== null && item.rank === ownLine.rank ? (
            <Line line={ownLine} isOwn />
          ) : (
            <Line line={item} />
          )
        }
        alwaysBounceVertical={false}
        contentContainerStyle={styles.content}
        ListHeaderComponentStyle={styles.header}
        ListHeaderComponent={<>{header}</>}
        ListEmptyComponent={
          <View style={styles.message}>
            {message.retry !== undefined ? (
              <>
                <AccountError>{message.text}</AccountError>
                <FieldButton label={t('records.screen.retry')} onPress={message.retry} />
              </>
            ) : (
              <AccountText>{message.text}</AccountText>
            )}
          </View>
        }
      />
      {ownLine !== null && ownLine.rank > lines.length && (
        <View style={styles.pinned}>
          <View style={styles.pinnedLine}>
            <Line line={ownLine} isOwn />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const RANK_SIZE = 20;
const VALUE_SIZE = 28;
/** Width kept for the nickname: the value goes under it when the text is too large for one row. */
const SAILOR_WIDTH = 88;

/** One sailor. The sailor of this phone has an ink block, and « Vous ». */
function Line({ line, isOwn = false }: { line: RankingLine; isOwn?: boolean }) {
  const { t } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const rank = String(line.rank);
  const color = isOwn ? Colors.white : Colors.ink;

  return (
    <View accessible accessibilityLabel={line.label} style={[styles.line, isOwn && styles.lineOwn]}>
      <View style={{ minWidth: figureWidth('100', RANK_SIZE * fontScale) }}>
        <Figure text={rank} size={RANK_SIZE * fontScale} color={color} accessibilityLabel={rank} />
      </View>
      <View style={[styles.sailor, { flexBasis: SAILOR_WIDTH * fontScale }]}>
        <Text style={[styles.nickname, isOwn && styles.onInk]}>{line.nickname}</Text>
        {line.club !== null && (
          <Text style={[styles.detail, isOwn && styles.onInk]}>{line.club}</Text>
        )}
        <View style={styles.details}>
          {[...line.details, ...(isOwn ? [t('records.screen.you')] : [])].map((detail) => (
            <Text key={detail} style={[styles.detail, isOwn && styles.onInk]}>
              {detail}
            </Text>
          ))}
        </View>
      </View>
      <View style={styles.value}>
        <Figure
          text={line.value}
          size={VALUE_SIZE * fontScale}
          color={color}
          accessibilityLabel={line.value}
        />
      </View>
    </View>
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
    gap: Spacing.two,
    paddingBottom: Spacing.one,
  },
  message: {
    flexGrow: 1,
    gap: Spacing.four,
    padding: Spacing.four,
    backgroundColor: Colors.white,
  },
  line: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    backgroundColor: Colors.white,
  },
  lineOwn: {
    backgroundColor: Colors.ink,
  },
  sailor: {
    flexGrow: 1,
    flexShrink: 1,
  },
  // At the right on its own row too.
  value: {
    marginLeft: 'auto',
  },
  nickname: {
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 18,
    lineHeight: 26,
  },
  detail: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 14,
    lineHeight: 20,
  },
  details: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: Spacing.three,
  },
  onInk: {
    color: Colors.white,
  },
  // The white edge of a block on the blue ground: the line doesn't look like one of the list.
  pinned: {
    paddingHorizontal: Spacing.four,
    borderTopWidth: 4,
    borderTopColor: Colors.white,
    backgroundColor: Colors.ink,
  },
  pinnedLine: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxFieldWidth - 2 * Spacing.four,
  },
});
