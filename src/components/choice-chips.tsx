import { StyleSheet, Text, View } from 'react-native';

import { PressableScale } from './pressable-scale';

import { useThemeColors } from './theme';

export interface Choice<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  choices: readonly Choice<T>[];
  selected: T;
  onSelect: (value: T) => void;
  accessibilityLabel: string;
}

/** A row of selectable chips (used for the translation switch and settings). */
export function ChoiceChips<T extends string>({
  choices,
  selected,
  onSelect,
  accessibilityLabel,
}: Props<T>) {
  const colors = useThemeColors();
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {choices.map((c) => {
        const isSelected = c.value === selected;
        return (
          <PressableScale
            key={c.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: isSelected }}
            onPress={() => onSelect(c.value)}
            style={[styles.chip, { backgroundColor: isSelected ? colors.accent : colors.chip }]}
          >
            <Text style={{ color: isSelected ? colors.accentText : colors.text, fontSize: 14 }}>
              {c.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
});
