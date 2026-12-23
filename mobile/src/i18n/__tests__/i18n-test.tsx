import { render, screen } from '@testing-library/react-native';
import { Trans, useTranslation } from 'react-i18next';
import { Text } from 'react-native';

import i18n, { defaultLocale } from '@/i18n';

function Label() {
  const { t } = useTranslation();

  return <Text>{t('tabs.speed')}</Text>;
}

describe('i18n', () => {
  it('uses French as the only language', () => {
    expect(defaultLocale).toBe('fr');
    expect(i18n.language).toBe('fr');
    expect(i18n.options.supportedLngs).toEqual(['fr', 'cimode']);
  });

  it('translates a key in a component', async () => {
    await render(<Label />);

    expect(screen.getByText('Vitesse')).toBeOnTheScreen();
  });

  it('renders the components of a rich text', async () => {
    await render(
      <Text>
        <Trans defaults="Dans <code>src/app</code>" components={{ code: <Text testID="code" /> }} />
      </Text>,
    );

    expect(screen.getAllByTestId('code')[0]).toHaveTextContent('src/app');
  });

  it('interpolates the values of a message', () => {
    expect(i18n.t('speed.screen.speedLabel', { speed: '6,4', unit: 'nœuds' })).toBe('6,4 nœuds');
  });
});
