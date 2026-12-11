import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text } from 'react-native';
import { api, type Run, statusOf, type Workflow } from '../api/client';
import { Badge, Button, Card, Loading, Screen, StateView, textStyles } from '../components/ui';
import { useLanguage, useT } from '../i18n';

export const TONES = { running: 'neutral', succeeded: 'success', failed: 'danger' } as const;

export function useDate() {
  const { language } = useLanguage();
  return (date: string) =>
    new Date(date).toLocaleString(language === 'es' ? 'es-ES' : 'en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
}

type Props = {
  workflow: Workflow;
  onBack: () => void;
  onOpen: (run: Run) => void;
  onSessionEnded: () => void;
};

export function RunsScreen({ workflow, onBack, onOpen, onSessionEnded }: Props) {
  const t = useT();
  const date = useDate();
  const [runs, setRuns] = useState<Run[]>();
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    setRuns(undefined);
    try {
      setRuns(await api.runs(workflow.id));
    } catch (e) {
      if (statusOf(e) === 401) onSessionEnded();
      else setFailed(true);
    }
  }, [workflow.id, onSessionEnded]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Screen title={t.runs.title} onBack={onBack}>
      <Text style={textStyles.strong}>{workflow.name}</Text>
      {failed && (
        <StateView title={t.states.errorTitle} text={t.error.network} danger>
          <Button label={t.states.retry} onPress={load} />
        </StateView>
      )}
      {!failed && !runs && <Loading />}
      {runs?.length === 0 && <Text style={textStyles.body}>{t.runs.empty}</Text>}
      {runs?.map((run) => (
        <Pressable key={run.id} onPress={() => onOpen(run)} accessibilityRole="button">
          <Card>
            <Text style={textStyles.body}>{date(run.startedAt)}</Text>
            <Badge text={t.runs.outcome[run.outcome]} tone={TONES[run.outcome]} />
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}
