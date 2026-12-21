import { render, screen } from '@testing-library/react-native';

import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';

describe('ThemedText', () => {
  it('renders its children with the theme text color', async () => {
    await render(<ThemedText>Sillage</ThemedText>);

    expect(screen.getByText('Sillage')).toHaveStyle({ color: Colors.light.text });
  });

  it('uses the requested theme color', async () => {
    await render(<ThemedText themeColor="textSecondary">Speed</ThemedText>);

    expect(screen.getByText('Speed')).toHaveStyle({ color: Colors.light.textSecondary });
  });
});
