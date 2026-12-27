import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AccountError, AccountText } from '@/components/account-text';
import { FieldButton } from '@/components/field-button';
import { Figure, figureWidth } from '@/components/figure';
import { Colors, Gutter, Lexend, MaxFieldWidth, Rounded, Spacing } from '@/constants/theme';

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
        renderItem={({ item, index }) => {
          const isOwn = item.rank === ownLine?.rank;

          return (
            <View
              style={[
                index === 0 && styles.first,
                index === lines.length - 1 && styles.last,
                styles.sheet,
              ]}>
              {/* The ground of the line of the sailor already separates it. */}
              {index > 0 && !isOwn && lines[index - 1].rank !== ownLine?.rank && (
                <View style={styles.separator} />
              )}
              <Line line={isOwn ? ownLine : item} isOwn={isOwn} />
            </View>
          );
        }}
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
              <AccountText isStrong>{message.text}</AccountText>
            )}
          </View>
        }
      />
      {ownLine !== null && ownLine.rank > lines.length && (
        <View style={styles.pinnedSpace}>
          <View style={styles.pinned}>
            <Line line={ownLine} isOwn />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const RANK_SIZE = 18;
const VALUE_SIZE = 26;
/** Width kept for the nickname: the value goes under it when the text is too large for one row. */
const SAILOR_WIDTH = 88;

/** One sailor. The sailor of this phone has a soft blue ground, and « Vous ». */
function Line({ line, isOwn }: { line: RankingLine; isOwn: boolean }) {
  const { t } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const rank = String(line.rank);

  return (
    <View accessible accessibilityLabel={line.label} style={[styles.line, isOwn && styles.lineOwn]}>
      <View style={{ minWidth: figureWidth('100', RANK_SIZE * fontScale) }}>
        <Figure
          text={rank}
          size={RANK_SIZE * fontScale}
          color={isOwn ? Colors.blue : Colors.slate}
          accessibilityLabel={rank}
        />
      </View>
      <View style={[styles.sailor, { flexBasis: SAILOR_WIDTH * fontScale }]}>
        <View style={styles.name}>
          <Text style={styles.nickname}>{line.nickname}</Text>
          {isOwn && (
            <View style={styles.tag}>
              <Text style={styles.tagText}>{t('records.screen.you')}</Text>
            </View>
          )}
        </View>
        {line.club !== null && <Text style={styles.detail}>{line.club}</Text>}
        <View style={styles.details}>
          {line.details.map((detail) => (
            <Text key={detail} style={styles.detail}>
              {detail}
            </Text>
          ))}
        </View>
      </View>
      <View style={styles.value}>
        <Figure
          text={line.value}
          size={VALUE_SIZE * fontScale}
          color={isOwn ? Colors.blue : Colors.ink}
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
    paddingHorizontal: Gutter,
    paddingTop: Spacing.two,
    paddingBottom: Gutter,
  },
  header: {
    gap: Spacing.three,
    paddingBottom: 12,
  },
  message: {
    ...Rounded.block,
    flexGrow: 1,
    gap: Spacing.four,
    padding: Spacing.four,
    backgroundColor: Colors.white,
  },
  // The lines are one white block.
  sheet: {
    overflow: 'hidden',
    borderCurve: 'continuous',
    backgroundColor: Colors.white,
  },
  first: {
    borderTopLeftRadius: Rounded.block.borderRadius,
    borderTopRightRadius: Rounded.block.borderRadius,
  },
  last: {
    borderBottomLeftRadius: Rounded.block.borderRadius,
    borderBottomRightRadius: Rounded.block.borderRadius,
  },
  separator: {
    height: 1,
    marginHorizontal: Spacing.three,
    backgroundColor: Colors.whiteLine,
  },
  line: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
  },
  lineOwn: {
    backgroundColor: Colors.blueSoft,
  },
  sailor: {
    flexGrow: 1,
    flexShrink: 1,
  },
  // At the right on its own row too.
  value: {
    marginLeft: 'auto',
  },
  name: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: Spacing.two,
  },
  nickname: {
    flexShrink: 1,
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 18,
    lineHeight: 26,
  },
  tag: {
    paddingHorizontal: 10,
    borderRadius: 11,
    backgroundColor: Colors.blue,
  },
  tagText: {
    color: Colors.white,
    fontFamily: Lexend.semiBold,
    fontSize: 13,
    lineHeight: 21,
  },
  detail: {
    color: Colors.slate,
    fontFamily: Lexend.medium,
    fontSize: 14,
    lineHeight: 20,
  },
  details: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: Spacing.three,
  },
  // Away from the list and from the tab bar: the line doesn't look like the next one.
  pinnedSpace: {
    paddingHorizontal: Gutter,
    paddingVertical: 12,
  },
  pinned: {
    ...Rounded.control,
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxFieldWidth - 2 * Gutter,
    overflow: 'hidden',
  },
});
