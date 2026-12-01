import { useState, type ReactNode } from 'react';
import type { FieldError } from '../api/api-error.ts';
import {
  findNodeType,
  type Catalogue,
  type CatalogueParameter,
  type NodeTypeChoice,
} from '../catalogue/catalogue.ts';
import { useTexts } from '../translations/use-texts.ts';
import { findMessages } from './field-errors.ts';
import { FieldMessages } from './FieldMessages.tsx';
import { KeyList } from './KeyList.tsx';
import {
  changeNodeType,
  insertPlaceholder,
  listPublishedKeys,
  type DraftNode,
} from './workflow-draft.ts';

interface NodeFieldsProps {
  legend: string;
  node: DraftNode;
  nodePath: string;
  choices: NodeTypeChoice[];
  catalogue: Catalogue;
  availableKeys: string[];
  isFirstStep?: boolean;
  fieldErrors: FieldError[];
  onChange: (node: DraftNode) => void;
  children?: ReactNode;
}

export function NodeFields({
  legend,
  node,
  nodePath,
  choices,
  catalogue,
  availableKeys,
  isFirstStep = false,
  fieldErrors,
  onChange,
  children,
}: NodeFieldsProps) {
  const texts = useTexts();
  const nodeType = findNodeType(catalogue, node.type);
  const typeFieldId = `${nodePath}.type`;
  const typeMessages = findMessages(fieldErrors, typeFieldId);

  const [lastFocusedParameter, setLastFocusedParameter] = useState<string>();
  const parameters = nodeType?.parameters ?? [];
  const targetParameter = lastFocusedParameter ?? parameters[0]?.name;

  function changeParameter(name: string, value: string) {
    onChange({ ...node, params: { ...node.params, [name]: value } });
  }

  function addValueToField(keyPath: string) {
    if (targetParameter === undefined) {
      return;
    }
    const currentText = node.params[targetParameter] ?? '';
    changeParameter(targetParameter, insertPlaceholder(currentText, keyPath));
    document.getElementById(`${nodePath}.params.${targetParameter}`)?.focus();
  }

  return (
    <fieldset className="card step-card">
      <legend>{legend}</legend>
      <div>
        <label htmlFor={typeFieldId}>{texts.builderPage.nodeType}</label>
        <select
          id={typeFieldId}
          value={node.type}
          aria-invalid={typeMessages.length > 0}
          aria-describedby={`${typeFieldId}-errors`}
          onChange={(event) =>
            onChange(changeNodeType(node, event.target.value, catalogue))
          }
        >
          <option value="">{texts.builderPage.chooseNodeType}</option>
          {choices.map((choice) => (
            <option key={choice.nodeType.id} value={choice.nodeType.id}>
              {`${choice.serviceName}: ${choice.nodeType.description}`}
            </option>
          ))}
        </select>
        <FieldMessages id={`${typeFieldId}-errors`} messages={typeMessages} />
      </div>
      {parameters.map((parameter) => (
        <ParameterField
          key={parameter.name}
          parameter={parameter}
          fieldId={`${nodePath}.params.${parameter.name}`}
          value={node.params[parameter.name] ?? ''}
          fieldErrors={fieldErrors}
          onFocus={() => setLastFocusedParameter(parameter.name)}
          onChange={(value) => changeParameter(parameter.name, value)}
        />
      ))}
      {!isFirstStep && (
        <KeyList
          title={texts.builderPage.valuesYouCanUse}
          keyPaths={availableKeys}
          emptyText={texts.builderPage.noValueYet}
          onPick={targetParameter === undefined ? undefined : addValueToField}
        />
      )}
      <KeyList
        title={texts.builderPage.laterStepsCanUse}
        keyPaths={listPublishedKeys([node], catalogue)}
      />
      {children}
    </fieldset>
  );
}

function ParameterField({
  parameter,
  fieldId,
  value,
  fieldErrors,
  onFocus,
  onChange,
}: {
  parameter: CatalogueParameter;
  fieldId: string;
  value: string;
  fieldErrors: FieldError[];
  onFocus: () => void;
  onChange: (value: string) => void;
}) {
  const messages = findMessages(fieldErrors, fieldId);
  const descriptionId = `${fieldId}-description`;
  const errorsId = `${fieldId}-errors`;
  return (
    <div className="parameter">
      <label htmlFor={fieldId}>{parameter.name}</label>
      <input
        id={fieldId}
        value={value}
        aria-required={parameter.required}
        aria-invalid={messages.length > 0}
        aria-describedby={`${descriptionId} ${errorsId}`}
        onFocus={onFocus}
        onChange={(event) => onChange(event.target.value)}
      />
      <p id={descriptionId} className="parameter__description">
        {parameter.description}
      </p>
      <FieldMessages id={errorsId} messages={messages} />
    </div>
  );
}
