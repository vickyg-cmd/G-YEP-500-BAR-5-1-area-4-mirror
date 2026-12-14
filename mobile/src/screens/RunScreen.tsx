import { Text, View } from 'react-native';
import type { Run } from '../api/client';
import { Badge, Card, Screen, textStyles } from '../components/ui';
import { useT } from '../i18n';
import { TONES, useDate } from './RunsScreen';

/** What each step of one run received and produced. */
export function RunScreen({ run, onBack }: { run: Run; onBack: () => void }) {
  const t = useT();
  const date = useDate();
  return (
    <Screen title={t.runs.detail} onBack={onBack}>
      <Text style={textStyles.body}>{date(run.startedAt)}</Text>
      <Badge text={t.runs.outcome[run.outcome]} tone={TONES[run.outcome]} />
      {run.nodes.map((node) => (
        <Card key={node.nodeId}>
          <Text style={textStyles.strong} accessibilityRole="header">
            {node.nodeId}
          </Text>
          <Values title={t.runs.received} values={node.input} />
          <Values title={t.runs.produced} values={node.output} />
          {node.error && <Text style={textStyles.error}>{node.error}</Text>}
        </Card>
      ))}
      {run.condition && (
        <Card>
          <Text style={textStyles.strong} accessibilityRole="header">
            {t.runs.condition}
          </Text>
          <Text style={textStyles.body}>
            {run.condition.error ?? (run.condition.result ? t.runs.conditionTrue : t.runs.conditionFalse)}
          </Text>
        </Card>
      )}
    </Screen>
  );
}

function Values({ title, values }: { title: string; values: Record<string, string> }) {
  const t = useT();
  const entries = Object.entries(values);
  return (
    <View>
      <Text style={textStyles.muted}>{title}</Text>
      {entries.length === 0 && <Text style={textStyles.body}>{t.runs.nothing}</Text>}
      {entries.map(([key, value]) => (
        <View key={key} style={textStyles.row} accessible>
          <Text style={textStyles.muted}>{key}</Text>
          <Text style={[textStyles.body, { flexShrink: 1 }]}>{value}</Text>
        </View>
      ))}
    </View>
  );
}
