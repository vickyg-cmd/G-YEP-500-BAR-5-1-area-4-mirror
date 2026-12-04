import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { api, statusOf, type Workflow, type WorkflowDetails } from '../api/client';
import { ServiceIcon } from '../components/ServiceIcon';
import { Button, Card, Loading, Screen, StateView, type Tab, textStyles } from '../components/ui';
import { useT } from '../i18n';
import { colors } from '../theme';

type Props = {
  onOpen: (workflow: Workflow) => void;
  onTab: (tab: Tab) => void;
  onSessionEnded: () => void;
};

export function WorkflowsScreen({ onOpen, onTab, onSessionEnded }: Props) {
  const t = useT();
  const [workflows, setWorkflows] = useState<Workflow[]>();
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    setWorkflows(undefined);
    try {
      setWorkflows(await api.workflows());
    } catch (e) {
      if (statusOf(e) === 401) onSessionEnded();
      else setFailed(true);
    }
  }, [onSessionEnded]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Screen title={t.workflows.title} tab="workflows" onTab={onTab}>
      {failed && (
        <StateView title={t.states.errorTitle} text={t.error.network} danger>
          <Button label={t.states.retry} onPress={load} />
          <Button label={t.states.openSettings} onPress={() => onTab('settings')} kind="secondary" />
        </StateView>
      )}
      {!failed && !workflows && <Loading />}
      {workflows?.length === 0 && <StateView title={t.workflows.empty} text={t.states.emptyHint} />}
      {workflows?.map((workflow) => (
        <WorkflowRow
          key={workflow.id}
          workflow={workflow}
          onOpen={() => onOpen(workflow)}
          onSessionEnded={onSessionEnded}
          onChange={(saved) =>
            setWorkflows((all) => all?.map((w) => (w.id === saved.id ? saved : w)))
          }
        />
      ))}
    </Screen>
  );
}

function WorkflowRow({
  workflow,
  onOpen,
  onChange,
  onSessionEnded,
}: {
  workflow: Workflow;
  onOpen: () => void;
  onChange: (workflow: Workflow) => void;
  onSessionEnded: () => void;
}) {
  const t = useT();
  const [details, setDetails] = useState<WorkflowDetails>();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  // Only for the logos: a failure leaves the row without them.
  useEffect(() => {
    api.workflow(workflow.id).then(setDetails, () => undefined);
  }, [workflow.id]);

  const definition = details?.definition;
  const services = definition
    ? [
        ...new Set(
          [
            definition.trigger,
            ...definition.steps,
            ...(definition.condition?.then ?? []),
            ...(definition.condition?.else ?? []),
          ].map((node) => node.type.split('.')[0] ?? ''),
        ),
      ]
    : [];

  async function toggle(enabled: boolean) {
    setSaving(true);
    setFailed(false);
    try {
      onChange(await api.setEnabled(workflow.id, enabled));
    } catch (e) {
      if (statusOf(e) === 401) onSessionEnded();
      else setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <Pressable onPress={onOpen} accessibilityRole="button" accessibilityHint={t.runs.title} style={styles.open}>
        <Text style={textStyles.strong}>{workflow.name}</Text>
        {services.length > 0 && (
          <View style={styles.services}>
            {services.map((service) => (
              <ServiceIcon key={service} service={service} />
            ))}
          </View>
        )}
      </Pressable>
      <View style={textStyles.row}>
        <Text style={textStyles.body}>{workflow.enabled ? t.workflows.enabled : t.workflows.disabled}</Text>
        <Switch
          value={workflow.enabled}
          onValueChange={toggle}
          disabled={saving}
          accessibilityLabel={workflow.name}
          trackColor={{ false: colors.switchOff, true: colors.switchOn }}
          ios_backgroundColor={colors.switchOff}
          thumbColor={colors.surface}
        />
      </View>
      {failed && (
        <Text style={textStyles.error} accessibilityLiveRegion="assertive">
          {t.states.saveFailed}
        </Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  open: { minHeight: 44, gap: 10, justifyContent: 'center' },
  services: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
});
