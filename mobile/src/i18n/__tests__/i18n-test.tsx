import { render, screen } from '@testing-library/react-native';
import { Trans, useTranslation } from 'react-i18next';
import { Text } from 'react-native';

import i18n, { defaultLocale } from '@/i18n';

function Label() {
  const { t } = useTranslation();

  return <Text>{t('tabs.home')}</Text>;
}

describe('i18n', () => {
  it('uses French as the only language', () => {
    expect(defaultLocale).toBe('fr');
    expect(i18n.language).toBe('fr');
    expect(i18n.options.supportedLngs).toEqual(['fr', 'cimode']);
  });

  it('translates a key in a component', async () => {
    await render(<Label />);

    expect(screen.getByText('Accueil')).toBeOnTheScreen();
  });

  it('renders the components and the values of a rich text', async () => {
    await render(
      <Text>
        <Trans
          i18nKey="home.devMenu.simulator"
          values={{ shortcut: 'cmd+d' }}
          components={{ code: <Text testID="code" /> }}
        />
      </Text>,
    );

    expect(screen.getByTestId('code')).toHaveTextContent('cmd+d');
  });
});
