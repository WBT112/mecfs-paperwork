import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import {
  buttonId,
  type ArrayFieldDescriptionProps,
  type ArrayFieldItemButtonsTemplateProps,
  type ArrayFieldItemTemplateProps,
  type ArrayFieldTemplateProps,
  type ArrayFieldTitleProps,
  type IconButtonProps,
  type Registry,
  type RJSFSchema,
  type UiSchema,
  type ValidatorType,
} from '@rjsf/utils';
import type { ComponentType } from 'react';
import { formpackTemplates } from '../../../src/lib/rjsfTemplates';

const getComponent = <TProps,>(
  component:
    ComponentType<TProps> | { [key: string]: ComponentType<any> } | undefined,
  name: string,
): ComponentType<TProps> => {
  if (typeof component === 'function') {
    return component;
  }
  if (component && typeof component === 'object' && name in component) {
    const nested = component[name];
    if (typeof nested === 'function') {
      return nested as ComponentType<TProps>;
    }
  }

  throw new Error(`Missing ${name} component`);
};

const ArrayFieldTemplate = getComponent<ArrayFieldTemplateProps>(
  formpackTemplates.ArrayFieldTemplate,
  'ArrayFieldTemplate',
);
const ArrayFieldItemTemplate = getComponent<ArrayFieldItemTemplateProps>(
  formpackTemplates.ArrayFieldItemTemplate,
  'ArrayFieldItemTemplate',
);
const AddButton = getComponent<IconButtonProps>(
  formpackTemplates.ButtonTemplates?.AddButton,
  'AddButton',
);
const RemoveButton = getComponent<IconButtonProps>(
  formpackTemplates.ButtonTemplates?.RemoveButton,
  'RemoveButton',
);
const MoveUpButton = getComponent<IconButtonProps>(
  formpackTemplates.ButtonTemplates?.MoveUpButton,
  'MoveUpButton',
);
const MoveDownButton = getComponent<IconButtonProps>(
  formpackTemplates.ButtonTemplates?.MoveDownButton,
  'MoveDownButton',
);
const CopyButton = getComponent<IconButtonProps>(
  formpackTemplates.ButtonTemplates?.CopyButton,
  'CopyButton',
);
const ARRAY_DESCRIPTION_TEST_ID = 'array-description';
const UI_DESCRIPTION_TEXT = 'Ui description';
const ARRAY_ITEM_SELECTOR = '.formpack-array-item';
const COMPACT_ITEM_CLASS = 'formpack-array-item--compact';
const ACTIONS_ONLY_HEADER_CLASS = 'formpack-array-item__header--actions-only';
const ARRAY_ITEM_TITLE_SELECTOR = '.formpack-array-item__title';
const ARRAY_ITEM_HEADER_SELECTOR = '.formpack-array-item__header';
const createItemTranslator = (includeRemove = false) =>
  vi.fn((key: string, options?: { item?: string; index?: number }) => {
    if (key === 'common.item') {
      return 'Item';
    }
    if (key === 'common.itemWithIndex') {
      return `${options?.item ?? 'Item'} ${options?.index ?? 0}`;
    }
    if (includeRemove && key === 'common.remove') {
      return 'Remove';
    }
    return key;
  });

const createTemplateButton = (
  label: string,
): ComponentType<IconButtonProps> => {
  return ({ children, className, id, onClick, disabled }: IconButtonProps) => (
    <button
      type="button"
      id={id}
      className={className}
      onClick={onClick}
      disabled={disabled}
    >
      {children ?? label}
    </button>
  );
};

const defaultTitleTemplate = ({
  title,
  optionalDataControl,
}: ArrayFieldTitleProps) => (
  <div data-testid="array-title">
    <span data-testid="array-title-text">{title}</span>
    {optionalDataControl}
  </div>
);

const defaultDescriptionTemplate = ({
  description,
}: ArrayFieldDescriptionProps) => (
  <div data-testid={ARRAY_DESCRIPTION_TEST_ID}>{description}</div>
);

const mockValidator: ValidatorType = {
  validateFormData: () => ({ errors: [], errorSchema: {} }),
  isValid: () => true,
  rawValidation: () => ({ errors: [] }),
};

type SchemaValue = RJSFSchema;

const toSchemaValue = (value: unknown): SchemaValue =>
  value && typeof value === 'object' ? value : {};

// The registry interface still requires the legacy schema method in test doubles.
const legacySchemaUtils = { toPathSchema: () => ({ $name: '' }) };

const mockSchemaUtils: Registry['schemaUtils'] = {
  getRootSchema: () => ({}),
  getValidator: () => mockValidator,
  doesSchemaUtilsDiffer: () => false,
  findFieldInSchema: () => ({}),
  findSelectedOptionInXxxOf: () => undefined,
  getDefaultFormState: () => undefined,
  getDisplayLabel: () => true,
  getClosestMatchingOption: () => 0,
  getFirstMatchingOption: () => 0,
  getFromSchema: (_schema, _path, defaultValue) => toSchemaValue(defaultValue),
  isFilesArray: () => false,
  isMultiSelect: () => false,
  isSelect: () => false,
  omitExtraData: (_schema, formData) => toSchemaValue(formData),
  retrieveSchema: (schema) => toSchemaValue(schema),
  sanitizeDataForNewSchema: (_newSchema, _oldSchema, data) =>
    toSchemaValue(data),
  ...legacySchemaUtils,
};

const createRegistry = ({
  formContext = {},
  titleTemplate = defaultTitleTemplate,
  descriptionTemplate = defaultDescriptionTemplate,
}: {
  formContext?: unknown;
  titleTemplate?: ComponentType<ArrayFieldTitleProps>;
  descriptionTemplate?: ComponentType<ArrayFieldDescriptionProps>;
} = {}): Registry =>
  ({
    fields: {},
    templates: {
      ArrayFieldTemplate,
      ArrayFieldItemButtonsTemplate: (() =>
        null) as ComponentType<ArrayFieldItemButtonsTemplateProps>,
      ArrayFieldItemTemplate,
      ArrayFieldTitleTemplate: titleTemplate,
      ArrayFieldDescriptionTemplate: descriptionTemplate,
      BaseInputTemplate: (() => null) as ComponentType<unknown>,
      DescriptionFieldTemplate: (() => null) as ComponentType<unknown>,
      ErrorListTemplate: (() => null) as ComponentType<unknown>,
      FallbackFieldTemplate: (() => null) as ComponentType<unknown>,
      FieldErrorTemplate: (() => null) as ComponentType<unknown>,
      FieldHelpTemplate: (() => null) as ComponentType<unknown>,
      FieldTemplate: (() => null) as ComponentType<unknown>,
      GridTemplate: (() => null) as ComponentType<unknown>,
      MultiSchemaFieldTemplate: (() => null) as ComponentType<unknown>,
      ObjectFieldTemplate: (() => null) as ComponentType<unknown>,
      OptionalDataControlsTemplate: (() => null) as ComponentType<unknown>,
      TitleFieldTemplate: (() => null) as ComponentType<unknown>,
      UnsupportedFieldTemplate: (() => null) as ComponentType<unknown>,
      WrapIfAdditionalTemplate: (() => null) as ComponentType<unknown>,
      ButtonTemplates: {
        AddButton: createTemplateButton('Add'),
        RemoveButton: createTemplateButton('Remove'),
        MoveUpButton,
        MoveDownButton,
        CopyButton,
        SubmitButton: () => null,
        ClearButton: () => null,
      },
    },
    widgets: {},
    formContext,
    rootSchema: {},
    schemaUtils: mockSchemaUtils,
    translateString: (key: string) => `translated:${key}`,
    globalFormOptions: { idPrefix: 'root', idSeparator: '_' },
  }) as unknown as Registry;

const createArrayFieldProps = (
  registry: Registry,
  overrides: Partial<ArrayFieldTemplateProps> = {},
): ArrayFieldTemplateProps => ({
  canAdd: true,
  className: 'array-class',
  disabled: false,
  fieldPathId: { $id: 'root_array', path: ['array'] },
  items: [<div key="item-0">Item</div>],
  onAddClick: vi.fn(),
  readonly: false,
  registry,
  required: false,
  schema: { type: 'array', description: 'Schema description' },
  title: 'Array title',
  uiSchema: {},
  ...overrides,
});

const createItemButtonsProps = (
  registry: Registry,
  overrides: Partial<ArrayFieldItemButtonsTemplateProps> = {},
): ArrayFieldItemButtonsTemplateProps => ({
  schema: {},
  uiSchema: {},
  registry,
  fieldPathId: { $id: 'root_array_0', path: ['array', 0] },
  canAdd: false,
  hasCopy: false,
  hasMoveDown: false,
  hasMoveUp: false,
  hasRemove: true,
  index: 0,
  totalItems: 1,
  onAddItem: vi.fn(),
  onCopyItem: vi.fn(),
  onMoveDownItem: vi.fn(),
  onMoveUpItem: vi.fn(),
  onRemoveItem: vi.fn(),
  ...overrides,
});

const createArrayItemProps = (
  registry: Registry,
  overrides: Partial<ArrayFieldItemTemplateProps> = {},
): ArrayFieldItemTemplateProps => ({
  schema: {},
  uiSchema: {},
  registry,
  children: <div data-testid="array-item-content">Content</div>,
  buttonsProps: createItemButtonsProps(registry),
  className: 'item-class',
  hasToolbar: true,
  index: 0,
  totalItems: 1,
  itemKey: 'item-0',
  ...overrides,
});

describe('rjsfTemplates', () => {
  const addTranslationKey = 'translated:common.add';
  const addMedicationLabel = 'add:Medication';
  const optionalControlTestId = 'optional-control';

  it('uses the fallback translator when no form context is provided', () => {
    const registry = createRegistry();
    render(<AddButton registry={registry} />);

    const button = screen.getByRole('button', { name: 'common.add' });
    expect(button).toHaveClass('app__button', 'formpack-array-button');
  });

  it('uses translated labels for add/remove buttons', () => {
    const removeTranslation = 'translated:common.remove';
    const t = vi.fn((key: string) => `translated:${key}`);
    const registry = createRegistry({ formContext: { t } });
    const { rerender } = render(<AddButton registry={registry} />);

    expect(
      screen.getByRole('button', { name: addTranslationKey }),
    ).toBeInTheDocument();

    rerender(<RemoveButton registry={registry} />);
    expect(
      screen.getByRole('button', { name: removeTranslation }),
    ).toBeInTheDocument();
  });

  it('prefers custom children for translated buttons and merges class names', () => {
    const t = vi.fn((key: string) => `translated:${key}`);
    const registry = createRegistry({ formContext: { t } });
    render(
      <AddButton registry={registry} className="custom-class">
        Custom label
      </AddButton>,
    );

    const button = screen.getByRole('button', { name: 'Custom label' });
    expect(button).toHaveClass(
      'app__button',
      'formpack-array-button',
      'custom-class',
    );
  });

  it('renders array template with translated add label and optional control in the title', () => {
    const arrayTitle = 'Medication';
    const t = vi.fn((key: string, options?: { item?: string }) => {
      if (key === 'common.addItemWithTitle') {
        return `add:${options?.item ?? 'unknown'}`;
      }
      return key;
    });
    const optionalControl = <span data-testid={optionalControlTestId} />;
    const registry = createRegistry({ formContext: { t } });
    const uiSchema: UiSchema = {
      'ui:title': arrayTitle,
      'ui:description': UI_DESCRIPTION_TEXT,
    };
    const props = createArrayFieldProps(registry, {
      uiSchema,
      optionalDataControl: optionalControl,
      items: [<div key="item-0">Item</div>],
    });

    render(<ArrayFieldTemplate {...props} />);

    expect(screen.getByTestId('array-title')).toHaveTextContent(arrayTitle);
    expect(
      screen.getByRole('button', { name: addMedicationLabel }),
    ).toBeInTheDocument();
    expect(screen.getByTestId(ARRAY_DESCRIPTION_TEST_ID)).toHaveTextContent(
      UI_DESCRIPTION_TEXT,
    );
    expect(screen.getByTestId(optionalControlTestId)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: addMedicationLabel }),
    ).toHaveAttribute('id', buttonId(props.fieldPathId, 'add'));
  });

  it('renders optional control outside the title when readonly and hides add button', () => {
    const t = vi.fn((key: string) => key);
    const optionalControl = <span data-testid={optionalControlTestId} />;
    const registry = createRegistry({ formContext: { t } });
    const props = createArrayFieldProps(registry, {
      readonly: true,
      canAdd: false,
      optionalDataControl: optionalControl,
    });

    render(<ArrayFieldTemplate {...props} />);

    const title = screen.getByTestId('array-title');
    expect(
      within(title).queryByTestId(optionalControlTestId),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId(optionalControlTestId)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'common.add' })).toBeNull();
  });

  it('falls back to base array class when className is undefined', () => {
    const registry = createRegistry({
      formContext: { t: (key: string) => key },
    });
    const props = createArrayFieldProps(registry, {
      className: undefined,
    });

    const { container } = render(<ArrayFieldTemplate {...props} />);

    expect(container.querySelector('fieldset')).toHaveClass('formpack-array');
  });

  it('renders array item title using parent ui:title and disables remove button', () => {
    const t = createItemTranslator(true);
    const registry = createRegistry({ formContext: { t } });
    const props = createArrayItemProps(registry, {
      index: 1,
      schema: { type: 'object' },
      buttonsProps: createItemButtonsProps(registry, {
        hasRemove: true,
        readonly: true,
      }),
      parentUiSchema: { 'ui:title': 'Medication' },
    });

    render(<ArrayFieldItemTemplate {...props} />);

    expect(
      screen.getByText('Medication 2', { selector: 'p' }),
    ).toBeInTheDocument();
    const removeButton = screen.getByRole('button', { name: 'Remove' });
    expect(removeButton).toBeDisabled();
  });

  it('uses the generic add label when no array title is provided', () => {
    const addTranslation = addTranslationKey;
    const t = vi.fn((key: string) => `translated:${key}`);
    const registry = createRegistry({ formContext: { t } });
    const props = createArrayFieldProps(registry, { title: '' });

    render(<ArrayFieldTemplate {...props} />);

    expect(
      screen.getByRole('button', { name: addTranslation }),
    ).toBeInTheDocument();
  });

  it('falls back to schema description when ui:description is not provided', () => {
    const t = vi.fn((key: string) => `translated:${key}`);
    const registry = createRegistry({ formContext: { t } });
    const props = createArrayFieldProps(registry, {
      uiSchema: {},
      schema: { type: 'array', description: 'Schema fallback description' },
    });

    render(<ArrayFieldTemplate {...props} />);

    expect(screen.getByTestId(ARRAY_DESCRIPTION_TEST_ID)).toHaveTextContent(
      'Schema fallback description',
    );
  });

  it('falls back to schema description when ui options description is empty', () => {
    const t = vi.fn((key: string) => `translated:${key}`);
    const registry = createRegistry({ formContext: { t } });
    const props = createArrayFieldProps(registry, {
      uiSchema: {
        'ui:options': {
          description: '',
        },
      } as UiSchema,
      schema: {
        type: 'array',
        description: 'Schema fallback from empty option',
      },
    });

    render(<ArrayFieldTemplate {...props} />);

    expect(screen.getByTestId(ARRAY_DESCRIPTION_TEST_ID)).toHaveTextContent(
      'Schema fallback from empty option',
    );
  });

  it('renders item title with default translation when no parent title exists', () => {
    const t = createItemTranslator();
    const registry = createRegistry({ formContext: { t } });
    const props = createArrayItemProps(registry, {
      index: 0,
      schema: { type: 'object' },
      parentUiSchema: undefined,
    });

    render(<ArrayFieldItemTemplate {...props} />);

    expect(screen.getByText('Item 1', { selector: 'p' })).toBeInTheDocument();
  });

  it('hides primitive array item titles and renders compact item chrome', () => {
    const t = vi.fn((key: string) => key);
    const registry = createRegistry({ formContext: { t } });
    const props = createArrayItemProps(registry, {
      schema: { type: 'string' },
      buttonsProps: createItemButtonsProps(registry, {
        hasRemove: true,
      }),
    });

    const { container } = render(<ArrayFieldItemTemplate {...props} />);

    expect(container.querySelector(ARRAY_ITEM_SELECTOR)).toHaveClass(
      COMPACT_ITEM_CLASS,
    );
    expect(
      container.querySelector(ARRAY_ITEM_TITLE_SELECTOR),
    ).not.toBeInTheDocument();
    expect(container.querySelector(ARRAY_ITEM_HEADER_SELECTOR)).toHaveClass(
      ACTIONS_ONLY_HEADER_CLASS,
    );
  });

  it('keeps object-union array item titles when the schema can render objects', () => {
    const t = createItemTranslator();
    const registry = createRegistry({ formContext: { t } });
    const props = createArrayItemProps(registry, {
      schema: { type: ['object', 'null'] },
      parentUiSchema: undefined,
    });

    const { container } = render(<ArrayFieldItemTemplate {...props} />);

    expect(screen.getByText('Item 1', { selector: 'p' })).toBeInTheDocument();
    expect(container.querySelector(ARRAY_ITEM_SELECTOR)).not.toHaveClass(
      COMPACT_ITEM_CLASS,
    );
  });

  it('treats array-union item schemas as non-primitive when the schema can render arrays', () => {
    const t = createItemTranslator();
    const registry = createRegistry({ formContext: { t } });
    const props = createArrayItemProps(registry, {
      schema: { type: ['array', 'null'] },
      parentUiSchema: undefined,
    });

    const { container } = render(<ArrayFieldItemTemplate {...props} />);

    expect(screen.getByText('Item 1', { selector: 'p' })).toBeInTheDocument();
    expect(container.querySelector(ARRAY_ITEM_SELECTOR)).not.toHaveClass(
      COMPACT_ITEM_CLASS,
    );
  });

  it('hides object item titles when ui options request compact array items', () => {
    const t = vi.fn((key: string) => key);
    const registry = createRegistry({ formContext: { t } });
    const props = createArrayItemProps(registry, {
      schema: { type: 'object' },
      parentUiSchema: {
        'ui:options': {
          hideItemTitles: true,
          compactItems: true,
        },
      } as UiSchema,
    });

    const { container } = render(<ArrayFieldItemTemplate {...props} />);

    expect(
      container.querySelector(ARRAY_ITEM_TITLE_SELECTOR),
    ).not.toBeInTheDocument();
    expect(container.querySelector(ARRAY_ITEM_SELECTOR)).toHaveClass(
      COMPACT_ITEM_CLASS,
    );
    expect(container.querySelector(ARRAY_ITEM_HEADER_SELECTOR)).toHaveClass(
      ACTIONS_ONLY_HEADER_CLASS,
    );
  });

  it('treats array-valued schemas as primitive array items for compact fallback rendering', () => {
    const t = vi.fn((key: string) => key);
    const registry = createRegistry({ formContext: { t } });
    const props = createArrayItemProps(registry, {
      schema: [] as unknown as RJSFSchema,
      buttonsProps: createItemButtonsProps(registry, {
        hasRemove: true,
      }),
    });

    const { container } = render(<ArrayFieldItemTemplate {...props} />);

    expect(container.querySelector(ARRAY_ITEM_SELECTOR)).toHaveClass(
      COMPACT_ITEM_CLASS,
    );
    expect(
      container.querySelector(ARRAY_ITEM_TITLE_SELECTOR),
    ).not.toBeInTheDocument();
  });

  it('omits the remove button when it is not available', () => {
    const t = vi.fn((key: string) => key);
    const registry = createRegistry({ formContext: { t } });
    const props = createArrayItemProps(registry, {
      buttonsProps: createItemButtonsProps(registry, {
        hasRemove: false,
      }),
    });

    render(<ArrayFieldItemTemplate {...props} />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('disables copy and move buttons in the template registry', () => {
    const registry = createRegistry();
    const props = { registry } as IconButtonProps;

    const { container: moveUpContainer } = render(<MoveUpButton {...props} />);
    expect(moveUpContainer).toBeEmptyDOMElement();
    const { container: moveDownContainer } = render(
      <MoveDownButton {...props} />,
    );
    expect(moveDownContainer).toBeEmptyDOMElement();
    const { container: copyContainer } = render(<CopyButton {...props} />);
    expect(copyContainer).toBeEmptyDOMElement();
  });
});
