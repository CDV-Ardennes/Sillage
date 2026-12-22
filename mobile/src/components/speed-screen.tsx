import { useKeepAwake } from 'expo-keep-awake';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BestSpeed } from '@/components/best-speed';
import { BlockButton } from '@/components/block-button';
import { BoatTypeChoice } from '@/components/boat-type-choice';
import { Figure } from '@/components/figure';
import { SessionResult } from '@/components/session-result';
import { SpeedField } from '@/components/speed-field';
import { Colors, Lexend, MaxFieldWidth, Spacing } from '@/constants/theme';
import { useSpeedSession } from '@/hooks/use-speed-session';
import type { BoatType } from '@/sessions/boat-types';
import { getLastBoatType } from '@/sessions/storage';
import { formatDuration } from '@/speed/format';
import type { SessionResult as SessionResultData, SessionStatus } from '@/speed/types';

/** Keeps the screen on while it is mounted: the live speed is read without touching the phone. */
function KeepAwake() {
  useKeepAwake('speed-session');

  return null;
}

/** iOS has no live regions: VoiceOver reads the state of the screen only when it is told to. */
function useAnnouncement(text: string | null): void {
  useEffect(() => {
    if (Platform.OS === 'ios' && text !== null) {
      AccessibilityInfo.announceForAccessibility(text);
    }
  }, [text]);
}

/** What the sailor is doing around the measurement. */
export type SpeedStep =
  | { name: 'none' }
  /** Before the start. `selected` is null only until the first choice on this phone. */
  | { name: 'choosing'; selected: BoatType | null }
  /** The measurement goes on. */
  | { name: 'confirmingStop' };

type SpeedViewProps = {
  status: SessionStatus;
  speedKn: number | null;
  /** Best average speed over 100 m, null until 100 m are covered. */
  best100Kn: number | null;
  elapsedMs: number;
  isSupported: boolean;
  step: SpeedStep;
  result: SessionResultData | null;
  onStep: (step: SpeedStep) => void;
  /** Démarrer: opens the choice of the boat type. */
  onChoose: () => void;
  onStart: (boatType: BoatType) => void;
  onStop: () => void;
  onCloseResult: () => void;
};

/** What the speed screen shows for a given state of the session. */
export function SpeedView({
  status,
  speedKn,
  best100Kn,
  elapsedMs,
  isSupported,
  step,
  result,
  onStep,
  onChoose,
  onStart,
  onStop,
  onCloseResult,
}: SpeedViewProps) {
  const { t } = useTranslation();
  const tracking = status === 'tracking';
  const confirming = tracking && step.name === 'confirmingStop';
  const cancel = () => onStep({ name: 'none' });

  if (!tracking && status !== 'starting' && step.name === 'choosing') {
    const { selected } = step;

    return (
      <SpeedLayout
        title={t('speed.boatChoice.title')}
        aside={<HeaderButton label={t('speed.boatChoice.cancel')} onPress={cancel} />}
        action={
          <BlockButton
            label={t('speed.boatChoice.confirm')}
            tone="white"
            disabled={selected === null}
            onPress={() => {
              if (selected !== null) {
                onStart(selected);
              }
            }}
          />
        }>
        <BoatTypeChoice
          selected={selected}
          onSelect={(boatType) => onStep({ name: 'choosing', selected: boatType })}
        />
      </SpeedLayout>
    );
  }

  if (tracking) {
    return (
      <SpeedLayout
        title={t(confirming ? 'speed.screen.confirming' : 'speed.screen.tracking')}
        aside={<Duration elapsedMs={elapsedMs} />}
        action={
          confirming ? (
            // « Continuer » takes the place of « Arrêter »: a double tap never stops the session.
            <>
              <BlockButton label={t('speed.screen.confirmStop')} tone="red" onPress={onStop} />
              <BlockButton label={t('speed.screen.continue')} tone="white" onPress={cancel} />
            </>
          ) : (
            <BlockButton
              label={t('speed.screen.stop')}
              tone="red"
              onPress={() => onStep({ name: 'confirmingStop' })}
            />
          )
        }>
        <SpeedField status={status} speedKn={speedKn} isSupported={isSupported} />
        <BestSpeed speedKn={best100Kn} />
      </SpeedLayout>
    );
  }

  return (
    <SpeedLayout
      title={result === null ? t('app.name') : t('speed.result.title')}
      action={
        isSupported && (
          <BlockButton
            label={t(status === 'starting' ? 'speed.screen.starting' : 'speed.screen.start')}
            tone="white"
            busy={status === 'starting'}
            onPress={onChoose}
          />
        )
      }>
      {result === null ? (
        <SpeedField status={status} speedKn={speedKn} isSupported={isSupported} />
      ) : (
        <SessionResult result={result} onClose={onCloseResult} />
      )}
    </SpeedLayout>
  );
}

function Duration({ elapsedMs }: { elapsedMs: number }) {
  const { t } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const duration = formatDuration(elapsedMs);

  return (
    <Figure
      text={duration}
      size={22 * fontScale}
      color={Colors.white}
      accessibilityLabel={t('speed.screen.durationLabel', { duration })}
    />
  );
}

function HeaderButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.headerButton, pressed && styles.headerButtonPressed]}>
      <Text style={styles.headerButtonLabel}>{label}</Text>
    </Pressable>
  );
}

type SpeedLayoutProps = {
  title: string;
  /** At the right of the title. */
  aside?: ReactNode;
  action: ReactNode;
  children: ReactNode;
};

function SpeedLayout({ title, aside, action, children }: SpeedLayoutProps) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <View style={styles.column}>
        {/* The action stays outside: whatever the text size, Arrêter is always in reach. */}
        <ScrollView
          alwaysBounceVertical={false}
          style={styles.scroll}
          contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <Text style={styles.title} role="heading" accessibilityLiveRegion="polite">
              {title}
            </Text>
            {aside}
          </View>
          {children}
        </ScrollView>
        {action}
      </View>
    </SafeAreaView>
  );
}

export function SpeedScreen({ isFocused = true }: { isFocused?: boolean }) {
  const { t } = useTranslation();
  const session = useSpeedSession();
  const { status, speedKn, result } = session;
  const [step, setStep] = useState<SpeedStep>({ name: 'none' });

  useAnnouncement(
    status === 'denied' || status === 'error'
      ? t(`speed.screen.${status}`)
      : status === 'tracking'
        ? step.name === 'confirmingStop'
          ? t('speed.screen.confirming')
          : t(speedKn === null ? 'speed.screen.searching' : 'speed.screen.tracking')
        : result !== null
          ? t(`speed.result.${result.outcome}`)
          : null,
  );

  return (
    <>
      {isFocused && <StatusBar style="light" />}
      {isFocused && status === 'tracking' && <KeepAwake />}
      <SpeedView
        status={status}
        speedKn={speedKn}
        best100Kn={session.bests[100]}
        elapsedMs={session.elapsedMs}
        isSupported={session.isSupported}
        step={step}
        result={result}
        onStep={setStep}
        onChoose={() => setStep({ name: 'choosing', selected: getLastBoatType() })}
        onStart={(boatType) => {
          setStep({ name: 'none' });
          void session.start(boatType);
        }}
        onStop={() => {
          setStep({ name: 'none' });
          void session.stop();
        }}
        onCloseResult={session.dismissResult}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.blue,
  },
  column: {
    flex: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxFieldWidth,
    gap: Spacing.four,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.four,
  },
  // Up to the edges of the screen, so that the scroll indicator doesn't cover the duration.
  scroll: {
    marginHorizontal: -Spacing.four,
  },
  content: {
    flexGrow: 1,
    gap: Spacing.four,
    paddingHorizontal: Spacing.four,
  },
  header: {
    minHeight: 32,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: Spacing.three,
  },
  title: {
    color: Colors.white,
    fontFamily: Lexend.semiBold,
    fontSize: 20,
    lineHeight: 28,
  },
  // Its target is 48 px high, but the header isn't.
  headerButton: {
    minHeight: 48,
    justifyContent: 'center',
    marginVertical: -Spacing.two,
    marginRight: -Spacing.two,
    paddingHorizontal: Spacing.two,
  },
  headerButtonPressed: {
    backgroundColor: Colors.ink,
  },
  headerButtonLabel: {
    color: Colors.white,
    fontFamily: Lexend.bold,
    fontSize: 20,
    lineHeight: 28,
    textDecorationLine: 'underline',
  },
});
